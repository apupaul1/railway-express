# 04. Database design — MongoDB (native driver)

Status: **Draft proposal.**

> **Stack change — recorded.** The approved stack is MongoDB with the official `mongodb` driver;
> there is no ORM, ODM or Prisma (**ADR-0013**, which supersedes ADR-0012 and re-adopts the
> replica-set requirement of ADR-0005). `AGENTS.md`, `01-requirements.md`, `03-architecture.md`,
> `conventions.md`, `README.md` and `roadmap.md` are updated to match.
>
> No collection, validator, index or migration is created by this document.

Scope: logical/physical database design — collections, embedding, indexes, validators, the
transaction model and the seat-conflict mechanism. Fare policy is decided (ADR-0024) and the
booking lifecycle is decided for the MVP (ADR-0025) and seat assignment is automatic (ADR-0026).
PII (D11) and idempotency retention (D16/A12) remain undecided; the design only reserves the places
they occupy.

---

## 1. Decisions this design makes

| # | Decision | Rationale |
| - | -------- | --------- |
| DB-1 | Seats are sold **per journey segment**; the same physical seat may be sold again on a non-overlapping journey | ADR-0002, option B |
| DB-2 | **Train** (catalogue) is separate from **TrainRun** (dated, sellable instance) | Inventory, route snapshot and status belong to the run (FR-022) |
| DB-3 | Data access is the **official `mongodb` driver**; repository adapters map documents to domain objects by hand | No ORM/ODM (ADR-0013) |
| DB-4 | Overlap is prevented by a **unique occupancy key** `_id = "<trainRunId>:<seatId>:<segmentSeq>"` | INV-1 stays a database guarantee under concurrency (ADR-0013) |
| DB-5 | A TrainRun **embeds an immutable snapshot** of its stops and inventory (coaches and seats) | Published runs cannot change under sold tickets; one read serves search and seat assignment |
| DB-6 | The **booking document is the state-machine guard**; a conditional `findOneAndUpdate` decides expiry vs confirmation | One atomic serialization point for the race in `02-domain-model.md` §6.3 |
| DB-7 | Money is an integer **minor-unit** number plus a 3-letter currency; identifiers are UUID strings | No floating point; no enumerable ids; ids match the OpenAPI `format: uuid` |
| DB-8 | A seat claim exists only while it is active; expiry and release **delete** the occupancy documents | The unique key is reusable the moment a hold ends; audit lives in booking history |
| DB-9 | MongoDB runs as a **replica set** in every environment; transactions are always available | Rule 6; ADR-0005/0013 |
| DB-10 | Collection-level `$jsonSchema` validators enforce required fields, types and enums; cross-collection rules stay in use cases | No foreign keys exist; validators catch the cheap mistakes |

**Consequence:** the database, not the application, is the last line of defence for the core
invariant. Application checks become UX and error-message quality, not correctness.

---

## 2. Collections and aggregates

Naming follows `conventions.md`: plural camelCase collections, camelCase fields, UUID string
`_id`. Reference data is normalised; bounded child data is embedded in its aggregate.

```mermaid
erDiagram
    AUTH_USER ||--o{ USER_ROLES : "has"
    TRAINS ||--o{ ROUTES : "operates"
    TRAINS ||--o{ TRAIN_RUNS : "runs as"
    TRAINS ||--o{ FARES : "prices"
    TRAIN_RUNS ||--o{ BOOKINGS : "booked on"
    BOOKINGS ||--o{ SEAT_OCCUPANCIES : "claims"
    TRAIN_RUNS ||--o{ SEAT_OCCUPANCIES : "on"
    BOOKINGS ||--o{ PAYMENTS : "paid by"
    PAYMENTS ||--o{ REFUNDS : "returned by"
    BOOKINGS ||--o{ BOOKING_STATUS_HISTORY : "audited by"
    PAYMENTS ||--o{ PAYMENT_STATUS_HISTORY : "audited by"

    TRAIN_RUNS {
        string _id PK
        date serviceDate
        string status
        array stops
        array coaches
    }
    BOOKINGS {
        string _id PK
        string status
        string pnr
        long totalAmountMinor
        date holdExpiresAt
        array passengers
    }
    SEAT_OCCUPANCIES {
        string _id PK
        string trainRunId
        string seatId
        int segmentSeq
        string status
    }
```

| Aggregate | Collections | Embedded children |
| --------- | ----------- | ----------------- |
| Identity | `userRoles` | — (the BetterAuth `user` collection stays auth-owned) |
| Catalog | `stations`, `travelClasses`, `trains` | — |
| Route | `routes` | `stops[]` (2–100) |
| Inventory | `trainRuns` | `stops[]` snapshot, `coaches[].seats[]` |
| Booking | `bookings` | `passengers[]` (1–6 provisional) |
| Contention | `seatOccupancies` | — |
| Money | `payments`, `refunds` | — |
| Audit | `bookingStatusHistory`, `paymentStatusHistory` | — |
| Idempotency | `idempotencyKeys` | — |
| Pricing | `fares` | — |

Embedding rules:

- Embed data that is bounded, written with its parent and read with it (stops, passengers,
  coaches and seats).
- Reference data that is queried independently, grows without bound, or is owned by another
  aggregate (runs, bookings, occupancies, payments).
- Never embed availability counters or money totals that must be authoritative; compute them or
  store them on the owning document with a single writer.

---

## 3. Collection designs

Notation: `PK` = `_id`, `UQ` = unique index, `IX` = index, `TTL` = time-to-live index. All
timestamps are BSON `Date` (UTC). Money is `{ amountMinor: number, currency: "BDT" }` inside the
document (or `totalAmountMinor` + `currency` where a single amount is stored).

### 3.1 Identity and authorization

`userRoles` — application-owned role assignment, keyed by the auth user id.

| Field       | Type     | Null | Notes                          |
| ----------- | -------- | ---- | ------------------------------ |
| `_id`       | string   | no   | UUIDv7                          |
| `userId`    | string   | no   | BetterAuth user id (no FK)      |
| `role`      | string   | no   | `passenger` \| `admin`          |
| `createdAt` | Date     | no   |                                 |

`UQ { userId, role }`. `IX { role }` for admin lookups. Roles are written only by a manual
operator insert (ADR-0019), never by a client sign-up request.

Identity uniqueness is owned by BetterAuth. ADR-0017 requires per-provider identity: the same
email may exist as an email+password account and a Google account, so there is no global unique
index on email; uniqueness is `(email, sign-in method)`. Password reset applies only to
email+password accounts.

The passenger display name is the BetterAuth user's `name` field, updated through `PATCH /me`
(ADR-0030). The application stores no separate profile document, no avatar, phone number or saved
traveller. Email is read-only in the MVP.

Optional `passengerProfiles` is not part of the MVP (ADR-0027); no cross-booking passenger identity
is stored.

### 3.2 Catalog

`stations`

| Field       | Type    | Null | Notes                          |
| ----------- | ------- | ---- | ------------------------------ |
| `_id`       | string  | no   | UUIDv7                          |
| `code`      | string  | no   | uppercase; `UQ`                 |
| `name`      | string  | no   |                                 |
| `active`    | boolean | no   | default `true`                  |
| `createdAt` | Date    | no   |                                 |

`UQ { code }`. Search uses a case-insensitive collation or an uppercase-normalised `code`.

`travelClasses` — a collection, not an enum, so operators can add classes without a migration.

| Field    | Type    | Null | Notes         |
| -------- | ------- | ---- | ------------- |
| `_id`    | string  | no   | UUIDv7         |
| `code`   | string  | no   | `UQ`           |
| `name`   | string  | no   |                |
| `active` | boolean | no   | default `true` |

`UQ { code }`.

`trains`

| Field       | Type    | Null | Notes         |
| ----------- | ------- | ---- | ------------- |
| `_id`       | string  | no   | UUIDv7         |
| `number`    | string  | no   | `UQ`           |
| `name`      | string  | no   |                |
| `active`    | boolean | no   | default `true` |
| `createdAt` | Date    | no   |                |

`UQ { number }`.

### 3.3 Routes (embedded stops)

`routes` — a template route; one active route per train. Stops are embedded so a route
replacement is a single atomic document write (no partially replaced route).

| Field       | Type    | Null | Notes                          |
| ----------- | ------- | ---- | ------------------------------ |
| `_id`       | string  | no   | UUIDv7                          |
| `trainId`   | string  | no   | reference to `trains._id`       |
| `name`      | string  | no   |                                 |
| `active`    | boolean | no   | default `true`                  |
| `createdAt` | Date    | no   |                                 |
| `stops`     | array   | no   | ordered; 2–100 items            |

Each `stops[]` element:

| Field                | Type    | Null | Notes                              |
| -------------------- | ------- | ---- | ---------------------------------- |
| `seq`                | int     | no   | 0-based; equals array position      |
| `stationId`          | string  | no   | reference to `stations._id`         |
| `arrivalOffsetMin`   | int     | yes  | `null` at origin                    |
| `departureOffsetMin` | int     | no   | minutes from run origin; `>= 0`     |
| `distanceKm`         | number  | yes  | optional; display only, not used for pricing (ADR-0024) |

`UQ { trainId }` as a partial unique index where `active: true` — one active route per train:
`createIndex({ trainId: 1 }, { unique: true, partialFilterExpression: { active: true } })`.
Historical routes stay with `active: false`.

Repeated stations are allowed (D14) because `seq` identifies the stop.

### 3.4 Runs and inventory (embedded snapshot)

`trainRuns` — the sellable instance. It embeds its route snapshot and its coaches/seats so a
published run cannot change under a sold ticket, and so the availability and seat-assignment read
is served from one document.

| Field          | Type    | Null | Notes                                    |
| -------------- | ------- | ---- | ---------------------------------------- |
| `_id`          | string  | no   | UUIDv7                                    |
| `trainId`      | string  | no   | reference to `trains._id`                 |
| `routeId`      | string  | no   | snapshot source                           |
| `serviceDate`  | string  | no   | `YYYY-MM-DD`, Asia/Dhaka                  |
| `status`       | string  | no   | `scheduled` \| `departed` \| `completed` \| `cancelled` |
| `departureAt`  | Date    | no   |                                           |
| `arrivalAt`    | Date    | no   | must be after `departureAt`               |
| `salesCloseAt` | Date    | no   | `departureAt − 30 min` by default (ADR-0025) |
| `stops`        | array   | no   | immutable snapshot, same shape as route stops |
| `coaches`      | array   | no   | 1–30                                      |
| `createdAt`    | Date    | no   |                                           |

Each `coaches[]` element:

| Field           | Type    | Null | Notes                          |
| --------------- | ------- | ---- | ------------------------------ |
| `id`            | string  | no   | UUIDv7                          |
| `code`          | string  | no   | 1–10 characters                 |
| `travelClassId` | string  | no   | reference to `travelClasses._id`|
| `position`      | int     | no   | display order; `>= 0`           |
| `seats`         | array   | no   | 1–200                           |

Each `coaches[].seats[]` element:

| Field      | Type   | Null | Notes                          |
| ---------- | ------ | ---- | ------------------------------ |
| `id`       | string | no   | UUIDv7                          |
| `label`    | string | no   | 1–20 characters, unique per coach |
| `seatType` | string | yes  | optional, operator-defined      |

Indexes:

- `UQ { trainId, serviceDate, departureAt }` — a train may run more than once per day.
- `IX { serviceDate, status, "stops.stationId" }` — trip search by station and date.
- `IX { status, departureAt }` — expiry/operations scans.
- Embedded ids (`coaches[].id`, `coaches[].seats[].id`) are generated by the application and
  referenced by `seatOccupancies`; duplicates would be a programming error caught by inventory
  tests, not by a database constraint.

Why embedded inventory:

- Publish is one insert; a retry cannot leave half the coaches behind.
- Seat definitions are one document read; availability is one indexed query against
  `seatOccupancies`. No join across seats and coaches.
- Size bound: 30 coaches × 200 seats × ~60 bytes ≈ 360 KB, plus ≤100 stops. Far below the
  16 MB document limit (§9).

### 3.5 Fares (policy: ADR-0024)

`fares` — one row per `(train, class, from-stop, to-stop)`, valid from a date. A booking's
journey is priced by one exact stop-pair row (through fare, not a sum of segments). A passenger
aged 3–11 pays 50% of the adult fare, rounded to the nearest whole taka with a minimum of ৳1; age
12+ pays the adult fare. Under-3 passengers are not booked. A missing or ambiguous applicable row
fails the booking with `FARE_UNAVAILABLE` rather than guessing.

| Field           | Type   | Null | Notes                          |
| --------------- | ------ | ---- | ------------------------------ |
| `_id`           | string | no   | UUIDv7                          |
| `trainId`       | string | no   | reference to `trains._id`       |
| `travelClassId` | string | no   | reference to `travelClasses._id`|
| `fromStopSeq`   | int    | no   | `>= 0`                          |
| `toStopSeq`     | int    | no   | `> fromStopSeq`                 |
| `amountMinor`   | number | no   | integer `> 0`                   |
| `currency`      | string | no   | `BDT`                           |
| `validFrom`     | string | no   | `YYYY-MM-DD`                    |
| `validTo`       | string | yes  | `null` = open-ended             |

`UQ { trainId, travelClassId, fromStopSeq, toStopSeq, validFrom }`.

Lookup uses the same key prefix; the service selects the row valid on the service date
(`validFrom <= date`, `validTo` null or `>= date`) and rejects zero or multiple matches.

Stop sequences reference the train's route; there is no cross-collection foreign key. Integrity
is checked by the fare use case.

**Regardless of fare policy, the resolved price is snapshotted onto the booking and each
passenger.** Historical tickets must not change when fares do.

### 3.6 Bookings (embedded passengers)

`bookings` — the commercial aggregate and the booking state machine.

| Field             | Type    | Null | Notes                                      |
| ----------------- | ------- | ---- | ------------------------------------------ |
| `_id`             | string  | no   | UUIDv7                                      |
| `userId`          | string  | no   | BetterAuth user id                          |
| `trainRunId`      | string  | no   | reference to `trainRuns._id`                |
| `travelClassId`   | string  | no   | reference to `travelClasses._id`            |
| `fromStopSeq`     | int     | no   | `>= 0`                                      |
| `toStopSeq`       | int     | no   | `> fromStopSeq`                             |
| `status`          | string  | no   | see §6                                      |
| `pnr`             | string  | yes  | required when confirmed; `UQ` partial       |
| `totalAmountMinor`| number  | no   | integer `>= 0`; server-computed             |
| `currency`        | string  | no   | `BDT`                                       |
| `holdExpiresAt`   | Date    | yes  | required while `pending_payment`; `createdAt + 15 min` (ADR-0025) |
| `confirmedAt`     | Date    | yes  |                                             |
| `cancelledAt`     | Date    | yes  | future use; no customer cancellation in MVP |
| `createdAt`       | Date    | no   |                                             |
| `updatedAt`       | Date    | no   |                                             |
| `passengers`      | array   | no   | 1–6 (ADR-0025); see below             |

Each `passengers[]` element:

| Field            | Type   | Null | Notes                                  |
| ---------------- | ------ | ---- | -------------------------------------- |
| `id`             | string | no   | UUIDv7                                  |
| `fullName`       | string | no   | PII — the only name field stored (ADR-0027) |
| `age`            | int    | no   | required; 3–120 (ADR-0024)              |
| `fareAmountMinor`| number | no   | snapshot of the resolved fare; `>= 0`; child 50% rule (ADR-0024) |

No `gender`, `idNumber` or other passenger PII is stored in the MVP (ADR-0027).

Indexes:

- `UQ { pnr }` partial where `pnr` is a string — unique when issued; format
  `^[2-9A-HJ-NP-Z]{6}$` (ADR-0027).
- `IX { userId, createdAt: -1 }` — own bookings, newest first.
- `IX { trainRunId, status }` — operations and reconciliation.
- `IX { status, holdExpiresAt }` — expiry sweep; only pending bookings are scanned.

Rules:

- `passengers` is embedded because it is bounded, written with the booking and always read with
  it. One transaction inserts one booking document.
- The seat assignment is **not** stored here. It is read from `seatOccupancies` by `bookingId`, so
  there is exactly one source of truth for who holds which seat.
- `totalAmountMinor` must equal the sum of passenger fares. There is no cross-field database
  check; it is written once by the use case and verified by reconciliation.
- Booking documents are never hard-deleted in normal operation; cancellation is a status.

### 3.7 Seat occupancies (core contention collection)

One document = one seat claimed on one journey segment. The document exists **only while the
claim is active**; expiry and release delete it. This is the replacement for the PostgreSQL
exclusion constraint.

| Field            | Type   | Null | Notes                                        |
| ---------------- | ------ | ---- | -------------------------------------------- |
| `_id`            | string | no   | `"<trainRunId>:<seatId>:<segmentSeq>"`       |
| `trainRunId`     | string | no   | reference to `trainRuns._id`                 |
| `seatId`         | string | no   | embedded seat id                             |
| `segmentSeq`     | int    | no   | `k` for the segment `[k, k+1)`; `>= 0`       |
| `bookingId`      | string | yes  | `null` only for maintenance blocks           |
| `passengerId`    | string | yes  | `null` for maintenance blocks                |
| `status`         | string | no   | `held` \| `confirmed` \| `blocked`           |
| `holdExpiresAt`  | Date   | yes  | required while `held`                        |
| `blockReason`    | string | yes  | operator text; only for `blocked`            |
| `createdAt`      | Date   | no   |                                              |

**The guarantee.** `_id` is unique by definition. A journey `[fromStopSeq, toStopSeq)` claims one
segment document per seat:

```
trainRunId:seatId:fromStopSeq
trainRunId:seatId:fromStopSeq+1
...
trainRunId:seatId:toStopSeq-1
```

A second claim on any of those keys fails with a duplicate-key error (`11000`). Because the
whole seat set is inserted in one transaction, the booking aborts and no partial claim exists.
No read-then-write check is required to be correct; the key itself is the arbiter.

Indexes:

- `PK { _id }` — the uniqueness guarantee.
- `IX { trainRunId, segmentSeq, seatId }` — occupied-seat lookup for availability.
- `IX { bookingId }` — release/expiry by booking.
- `IX { status, holdExpiresAt }` — hold sweep.

There is deliberately **no** unique index on `passengerId`: one passenger legitimately owns one
segment document per segment of their journey. "One seat per passenger" is guaranteed by
construction (the use case inserts the same seat for all of that passenger's segments) and
covered by tests.

### 3.8 Payments and refunds

`payments`

| Field                   | Type   | Null | Notes                                 |
| ----------------------- | ------ | ---- | ------------------------------------- |
| `_id`                   | string | no   | UUIDv7; correlation key with gateway   |
| `bookingId`             | string | no   | reference to `bookings._id`            |
| `provider`              | string | no   | `sslcommerz`                           |
| `status`                | string | no   | see §6                                 |
| `amountMinor`           | number | no   | integer `> 0`; equals booking total    |
| `currency`              | string | no   | `BDT`                                  |
| `gatewaySessionId`      | string | yes  |                                        |
| `gatewayTransactionId`  | string | yes  |                                        |
| `failureCode`           | string | yes  |                                        |
| `gatewayMetadata`       | object | yes  | **sanitised subset only**; no card/bank data |
| `initiatedAt`           | Date   | no   |                                        |
| `verifiedAt`            | Date   | yes  |                                        |
| `createdAt`             | Date   | no   |                                        |

Indexes:

- `UQ { provider, gatewayTransactionId }` partial where the id is a string — IPN/payment
  idempotency.
- `UQ { bookingId }` partial where `status: "succeeded"` — at most one successful payment per
  booking (INV-10).
- `IX { bookingId, createdAt: -1 }` — latest payment for a booking.
- `IX { status, initiatedAt }` — reconciliation.

There is no database check that `amountMinor` equals the booking total; it is cross-document and
is enforced by the confirmation use case and reconciliation.

`refunds` — structure retained for payment anomalies and future cancellation; no customer
cancellation/refund in the MVP (ADR-0025).

| Field             | Type   | Null | Notes                                    |
| ----------------- | ------ | ---- | ---------------------------------------- |
| `_id`             | string | no   | UUIDv7                                    |
| `paymentId`       | string | no   | reference to `payments._id`               |
| `status`          | string | no   | see §6                                    |
| `reason`          | string | no   | `cancellation` \| `duplicate_capture` \| `late_capture` \| `operator_cancellation` |
| `amountMinor`     | number | no   | integer `> 0`                             |
| `currency`        | string | no   | `BDT`                                     |
| `gatewayRefundId` | string | yes  | `UQ` partial where not null               |
| `requestedAt`     | Date   | no   |                                           |
| `processedAt`     | Date   | yes  |                                           |
| `failureReason`   | string | yes  |                                           |

`UQ { paymentId, reason }` — one obligation per payment and reason (REF-4); retries reuse the
document. `amountMinor <= payment.amountMinor` is cross-document; enforced in the application and
checked by reconciliation.

### 3.9 History and audit

`bookingStatusHistory` — append-only.

| Field         | Type   | Null | Notes                       |
| ------------- | ------ | ---- | --------------------------- |
| `_id`         | string | no   | UUIDv7                       |
| `bookingId`   | string | no   | reference                    |
| `fromStatus`  | string | yes  | `null` on creation           |
| `toStatus`    | string | no   |                              |
| `actorUserId` | string | yes  | `null` for system/expiry     |
| `reason`      | string | yes  |                              |
| `createdAt`   | Date   | no   |                              |

`IX { bookingId, createdAt }`. Never updated.

`paymentStatusHistory` — same shape with `paymentId`, `providerEventId` (nullable) and
`paymentStatus` values. `UQ { providerEventId }` partial where present detects replayed IPNs;
`IX { paymentId, createdAt }`.

History documents are inserted in the same transaction as the state change they describe.

### 3.10 Idempotency keys

The API requires `Idempotency-Key` on booking creation and payment initiation
(`05-api-guide.md` §8, A12/D16), so the key has to be stored.

| Field         | Type   | Null | Notes                                  |
| ------------- | ------ | ---- | -------------------------------------- |
| `_id`         | string | no   | UUIDv7                                  |
| `scope`       | string | no   | `create_booking` \| `create_payment`    |
| `key`         | string | no   | client-supplied header value            |
| `requestHash` | string | no   | hash of the canonical request body      |
| `userId`      | string | no   |                                        |
| `resourceId`  | string | yes  | booking or payment id created           |
| `expiresAt`   | Date   | no   | retention (24 h proposed until A12)     |
| `createdAt`   | Date   | no   |                                        |

`UQ { scope, key }`; `TTL { expiresAt }` with `expireAfterSeconds: 0`. A retry with the same key
and body returns the stored resource; a different body under the same key is a `409 CONFLICT`.

---

## 4. References and cardinality

There are no foreign keys. A reference is a string id validated by the use case inside the
transaction that writes it. The table states the intended relationship and what protects it.

| Parent             | Child                     | Cardinality | Protection                                         |
| ------------------ | ------------------------- | ----------- | -------------------------------------------------- |
| `auth user`        | `userRoles`               | 1 : 0..N    | `UQ {userId, role}`; manual operator insert only (ADR-0019) |
| `trains`           | `routes`                  | 1 : 0..N    | Unique active route; snapshots keep history        |
| `trains`           | `trainRuns`               | 1 : 0..N    | Run creation checks the train exists and is active |
| `stations`         | `routes.stops[]`          | 1 : 0..N    | Stop validation checks station ids                 |
| `trains`           | `fares`                   | 1 : 0..N    | Fare service checks train, class and stop pair (ADR-0024) |
| `trainRuns`        | `bookings`                | 1 : 0..N    | Booking checks the run is sellable                 |
| `bookings`         | `seatOccupancies`         | 1 : 0..N    | Occupancy carries `bookingId`; release by id       |
| `trainRuns`        | `seatOccupancies`         | 1 : 0..N    | Seat id is validated against the embedded inventory|
| `bookings`         | `payments`                | 1 : 0..N    | At most one `succeeded` (unique partial index)     |
| `payments`         | `refunds`                 | 1 : 0..N    | `UQ {paymentId, reason}`                            |
| `bookings`         | `bookingStatusHistory`    | 1 : 0..N    | Same-transaction insert                            |

Delete rules are application-level: inventory is replaced only before it is sold; bookings,
payments and history are never hard-deleted in normal operation. Anonymisation for D11 will
rewrite passenger fields, not remove the booking.

---

## 5. Index and validator inventory

**Primary keys:** every collection, UUIDv7 strings generated by the application.

**Unique indexes**

| Constraint | Collection | Definition |
| ---------- | ---------- | ---------- |
| station code | `stations` | `{code: 1}` |
| travel class code | `travelClasses` | `{code: 1}` |
| train number | `trains` | `{number: 1}` |
| active route per train | `routes` | `{trainId: 1}` partial `{active: true}` |
| run identity | `trainRuns` | `{trainId: 1, serviceDate: 1, departureAt: 1}` |
| fare entry | `fares` | `{trainId, travelClassId, fromStopSeq, toStopSeq, validFrom}` |
| booking PNR | `bookings` | `{pnr: 1}` partial `{pnr: {$type: "string"}}` |
| gateway transaction | `payments` | `{provider: 1, gatewayTransactionId: 1}` partial string |
| one success per booking | `payments` | `{bookingId: 1}` partial `{status: "succeeded"}` |
| refund per reason | `refunds` | `{paymentId: 1, reason: 1}` |
| role | `userRoles` | `{userId: 1, role: 1}` |
| idempotency key | `idempotencyKeys` | `{scope: 1, key: 1}` |

**Seat guarantee:** the `seatOccupancies` primary key (§3.7). It is the only constraint that
prevents overlapping journeys.

**TTL indexes**

| Collection | Field | Behaviour |
| ---------- | ----- | --------- |
| `idempotencyKeys` | `expiresAt` | expire after the retention window (A12) |

**Query indexes**

| Path | Index |
| ---- | ----- |
| Station lookup/search | `stations {code: 1}`, `stations {name: 1}` |
| Trip search by date/station | `trainRuns {serviceDate: 1, status: 1, "stops.stationId": 1}` |
| Availability for a journey | `seatOccupancies {trainRunId: 1, segmentSeq: 1, seatId: 1}` |
| Own bookings | `bookings {userId: 1, createdAt: -1}` |
| Hold sweep | `bookings {status: 1, holdExpiresAt: 1}`, `seatOccupancies {status: 1, holdExpiresAt: 1}` |
| Release by booking | `seatOccupancies {bookingId: 1}` |
| Payment reconciliation | `payments {status: 1, initiatedAt: 1}` |
| Latest payment | `payments {bookingId: 1, createdAt: -1}` |

Not indexed on purpose: `status` alone (low cardinality), `createdAt` alone (always paired).

**Validators.** Every collection is created (or `collMod`-ed) with a `$jsonSchema` validator:
required fields, `bsonType`, `enum` for statuses and roles, and `additionalProperties: false`
where forward compatibility is not needed. Validation level `strict`, action `error`. Examples
of fields that cannot be database-validated: "confirmed implies PNR", "total equals the sum of
fares", "seat belongs to the booking's class" — those are cross-document or conditional rules
enforced in use cases and tests.

---

## 6. Booking and payment status

### 6.1 Enums

```
bookingStatus     : pending_payment | confirmed | expired | cancelled | completed | payment_review
occupancyStatus   : held | confirmed | blocked
paymentStatus     : initiated | succeeded | failed | abandoned | refunded
refundStatus      : required | processing | completed | failed | manual_review
refundReason      : cancellation | duplicate_capture | late_capture | operator_cancellation
trainRunStatus    : scheduled | departed | completed | cancelled
```

Statuses live in validators, not free text. Adding a value is a reviewed migration and a
documented decision.

### 6.2 Where each status is enforced

| Invariant | Database enforcement | Application enforcement |
| --------- | -------------------- | ----------------------- |
| Booking transition legality | Validator only checks field presence (`pnr`, `holdExpiresAt`) | Conditional `findOneAndUpdate … {status: expected}`; `null` result = illegal transition |
| Confirmed ⇒ paid | Not expressible | Confirmation transaction writes payment `succeeded`, booking `confirmed`, occupancies `confirmed` together |
| Expired ⇒ no active seats | Not expressible across documents | Expiry transaction sets booking `expired` and deletes its occupancies |
| One success per booking | Partial unique index | Map duplicate key to "already paid" path |
| Payment idempotency | Unique `{provider, gatewayTransactionId}` | Replay returns the current payment |
| Refund ≤ captured | Not expressible | Application + reconciliation; never increase `amountMinor` |

### 6.3 Transitions (reference)

`bookings`: `pending_payment → confirmed | expired`, `confirmed → cancelled | completed | payment_review`,
`payment_review → confirmed | cancelled`. Terminal: `expired`, `cancelled`, `completed`.

`payments`: `initiated → succeeded | failed | abandoned`, `succeeded → refunded`.
`failed`, `abandoned`, `refunded` are terminal.

`refunds`: `required → processing → completed | failed`, `failed → manual_review | processing`.

The application sets `updatedAt`; history documents are inserted in the same transaction as the
state change.

---

## 7. Seat allocation and the journey-segment model

### 7.1 Coordinate system

Stops are indexed `0..n-1` per run; segment `k` spans stops `k → k+1`. A journey is the
**half-open** interval `[fromStopSeq, toStopSeq)`, matching `02-domain-model.md` §5.

| Journey | from | to | Segments claimed |
| ------- | ---- | -- | ---------------- |
| Dhaka → Bogura | 0 | 4 | 0, 1, 2, 3 |
| Dhaka → Tangail | 0 | 2 | 0, 1 |
| Tangail → Bogura | 2 | 4 | 2, 3 |
| Jamalpur → Bogura | 3 | 4 | 3 |

### 7.2 Same seat, multiple journeys

| | Booking A | Booking B | Request X |
| - | --- | --- | --- |
| Seat | 12 | 12 | 12 |
| Segments | `0,1` | `2,3` | `1,2,3` |
| Status | confirmed | held | attempt |
| Result | committed | committed | **rejected** (`11000`) |

Request X collides on segments 1, 2 and 3, so the transaction aborts. A → B adjacency is
allowed because they share no segment key: the same physical seat is sold twice on one run with
no double occupancy. This is the exact requirement of this stage.

### 7.3 Claim algorithm (booking creation)

1. Open a transaction on a session (`withTransaction`).
2. Load the run; verify it exists, is `scheduled`, is not past `salesCloseAt`, and the journey
   bounds are valid against the embedded stops.
3. Resolve every requested seat id against `run.coaches[].seats[]`; verify the seat's coach class
   equals the booking class and the count equals the traveller count.
4. Compute the server-side total from resolved fares.
5. Insert the `bookings` document (`pending_payment`, `holdExpiresAt`, embedded passengers).
6. Insert one `seatOccupancies` document per seat and segment, seats ordered by id and segments
   ascending, so concurrent transactions acquire keys in a deterministic order.
7. Any duplicate key (`11000`) or write conflict aborts the whole transaction → `409
   SEAT_UNAVAILABLE`. No partial seat set is ever committed.
8. Commit with majority write concern.

There is no `SELECT … FOR UPDATE` equivalent and no need for one: the unique `_id` is the
arbiter. A concurrent insert either commits first (the second gets `11000`) or the second
commits first (the first gets `11000`).

### 7.4 Availability query

```js
// seats occupied for this journey — includes holds, sales and blocks
const occupied = await db.collection("seatOccupancies").distinct("seatId", {
  trainRunId,
  segmentSeq: { $gte: fromStopSeq, $lt: toStopSeq },
});
```

Seats in the requested class that are **not** in `occupied` are available. Counts are always
scoped to the journey: a seat sold for `[0,2)` is available for `[2,4)` and unavailable for
`[0,4)`.

Trip-list availability is computed per run and class with an aggregation over
`seatOccupancies`; it is advisory (AV-6) and is never used to decide a claim.

### 7.5 Whole-trip mode

If D1 were ever reversed, every booking would claim `[0, n-1)` — every segment — and the same
key degenerates to "one active claim per seat per run". No schema change or migration.

### 7.6 Seat assignment

The MVP assigns seats automatically (ADR-0026); the request carries no seat ids.

- Candidate seats are selected from the run's embedded inventory in stored coach order, then seat
  order, filtered to the booking's class and to seats with no overlapping active occupancy.
- The use case inserts the occupancy documents for the chosen seats inside the booking
  transaction. The unique key remains the arbiter under contention; a duplicate key or write
  conflict aborts and retries the whole transaction a bounded number of times, then fails with
  `409 SEAT_UNAVAILABLE`.
- The count invariant is enforced by the transaction: the insert either claims exactly one seat
  per passenger or none.
- Manual seat selection is not supported in the MVP; if it returns, occupancy documents are simply
  inserted for the requested seat ids and the same unique key still decides conflicts.

Class and journey integrity are checked in the use case because the embedded inventory makes
them local to the run document.

---

## 8. Transactions and concurrency

### 8.1 Transaction shape

| Operation | Transaction scope | Notes |
| --------- | ----------------- | ----- |
| Create booking + claims | booking insert + all occupancy inserts | All-or-nothing; duplicate key aborts |
| Confirm payment | payment insert/update + booking update + occupancy update + history | Gateway verified **before** the transaction |
| Expire hold | booking update + occupancy deletes + history | Conditional update decides winner |
| Cancel/refund obligation | booking update + occupancy deletes + refund insert + history | Future feature; no customer cancellation in MVP (ADR-0025) |

`withTransaction` supplies a snapshot read concern and retries `TransientTransactionError`. The
adapter retries `UnknownTransactionCommitResult` with a bounded policy. Business rejections are
never retried.

### 8.2 The race that matters: expiry vs payment

```mermaid
sequenceDiagram
    autonumber
    participant S as Expiry job
    participant C as Payment confirmation
    participant DB as MongoDB

    S->>DB: findOneAndUpdate bookings<br/>{status:"pending_payment", holdExpiresAt:{$lte:now}}<br/>→ status "expired"
    C->>DB: findOneAndUpdate bookings<br/>{status:"pending_payment", holdExpiresAt:{$gt:now}}<br/>→ status "confirmed"
    Note over DB: single-document updates are atomic; one returns a document, the other null
    alt confirmation won
        C->>DB: insert payment succeeded + occupancies confirmed + history, commit
        S->>DB: null → no-op
    else expiry won
        S->>DB: delete occupancies + history, commit
        C->>DB: null → payment_review + refund obligation
    end
```

Rules:

1. The conditional `findOneAndUpdate` is the **only** legal way to move a booking out of
   `pending_payment`. It is atomic on the booking document, so exactly one writer wins.
2. A verified payment that loses this race is not discarded: the same transaction records the
   payment as `succeeded` (the unique partial index allows it because no other success exists)
   and moves the booking to `payment_review` with a refund obligation.
3. Occupancies are deleted by `{ bookingId }` in the same transaction as the booking status.
4. No gateway or HTTP call occurs inside a transaction. Verification happens first; the
   transaction is state-only.
5. Use primary reads for transactional reads; secondary reads can be stale and are never used to
   decide a claim.

### 8.3 Hold sweep

```
loop:
  booking = findOneAndUpdate(
    { status: "pending_payment", holdExpiresAt: { $lte: now } },
    { $set: { status: "expired", updatedAt: now } },
    { sort: { holdExpiresAt: 1 } }
  )
  if booking == null: break
  transaction: deleteMany(seatOccupancies, { bookingId: booking._id })
               insert bookingStatusHistory
```

Batches are bounded (for example 100 bookings per run). Two API instances can run the sweep at
the same time: the conditional update guarantees only one wins per booking, and the loser sees
`null`. Delete/insert are idempotent.

On Vercel serverless the sweep is a Vercel Cron job calling an authenticated internal endpoint
(ADR-0021). Because the unique occupancy key remains until the sweep deletes it, an
expired-but-unswept hold still blocks a claim: the sweep must run within the hold TTL, or lazy
reclaim must be added to the claim path. Lazy expiry governs reads and state transitions; the
sweep performs the stored-state cleanup.

### 8.4 Ordering and retries

- Insert occupancies ordered by seat id, then segment; this reduces write conflicts between
  concurrent bookings that share seats.
- Map `WriteConflict` (code `112`) and `TransientTransactionError` to a bounded retry of the
  **whole** transaction, re-reading the run and re-validating.
- Map duplicate key (`11000`) to `SEAT_UNAVAILABLE`; do not retry it as a transient error.
- Never retry a business rejection (`duplicate key`, `DocumentValidationFailure`).
- Keep transactions short: no logging of large payloads, no external calls, bounded document
  counts.

### 8.5 Error mapping

| Database outcome | Code | Application result |
| ---------------- | ---- | ------------------ |
| Duplicate occupancy key | `11000` | `409 SEAT_UNAVAILABLE` (transaction aborts) |
| Duplicate PNR | `11000` on `bookings.pnr` | Retry PNR generation, bounded |
| Duplicate succeeded payment | `11000` on the partial index | Treat as already paid / review path |
| Document validation | `121` | `VALIDATION_FAILED` (bug if reachable via valid input) |
| Write conflict / transient | `112` / `TransientTransactionError` | Retry whole transaction, bounded |
| Unknown commit result | `UnknownTransactionCommitResult` | Retry commit; idempotency key protects the retry |
| Connection exhausted | driver timeout | `503`, shed load |

---

## 9. Capacity and trade-offs

1. **Per-segment occupancy documents vs a range constraint.** MongoDB cannot express the
   PostgreSQL exclusion constraint. Decomposing a journey into segment keys turns overlap into
   equality and keeps the guarantee declarative. Cost: `seats × segments` documents per booking.
   A 6-seat booking over 10 segments writes 60 documents; a fully sold 100-stop, 6,000-seat run
   would hold ~594,000 occupancy documents. Typical routes are far shorter, and occupancy
   documents are deleted on release. Revisit if the ADR-0020 baseline is exceeded.
2. **Embedded run inventory.** One insert publishes a run atomically and one read serves the seat
   map. Cost: a large document (≈360 KB at the maximum 30 × 200 inventory) and projections for
   list endpoints. The 16 MB document limit is not close.
3. **Embedded passengers.** One document per booking, one transaction to create it. Cost: PII
   lives in a larger document; anonymisation rewrites an array. Acceptable for the 1–6 bound.
4. **No cross-collection foreign keys.** Integrity is use-case discipline plus validators plus
   immutable snapshots. This is the main correctness cost of dropping the relational database;
   tests must cover every reference written at booking time.
5. **No ORM.** Hand-written document mappers and query builders. Benefit: no schema drift or
   hidden queries; cost: more code and a strict review habit. Repositories are the only place
   that knows document shapes.
6. **Occupancy documents are deleted, not tombstoned.** The unique key is immediately reusable
   and the collection stays small, but there is no seat-level history. Booking status history and
   the booking's passenger/seat assignment are the audit source.
7. **Availability is a set difference, not a counter.** Correct under concurrency by
   construction; a `soldCount` field would be a second source of truth and is deliberately not
   stored.
8. **Money is a Number.** Integer minor units stay within JavaScript's safe-integer range for
   fares; the validator requires a non-negative integer. Currency is fixed to BDT until Q18.
9. **History grows without bound.** Append-only collections; retention/archival is an operational
   decision, not a schema one.
10. **No soft delete.** Bookings and payments are never deleted; D11 deletion becomes
    anonymisation.

---

## 10. Migrations and operations

- **Migrations are versioned scripts** (`backend/migrations/…`) run through the driver, recorded
  in a `schemaMigrations` collection (`{_id, appliedAt, checksum}`). Each script creates indexes,
  creates/updates validators with `collMod`, or backfills. No auto-sync, no `createCollection` on
  boot.
- **Index creation** is part of the migration. New indexes on large collections are built with
  the driver's rolling index build; the pipeline runs migrations before the new API version.
- **Replica set required** (ADR-0005/0013): Atlas M0 Mumbai initially (ADR-0022), paid tier before
  payments go live; `--replSet rs0` + `rs.initiate()` locally; CI starts a single-node replica set.
  Connection string uses `retryWrites=true` and majority write concern.
- **Backups/PITR** are mandatory before payments go live (ADR-0022 upgrade trigger); refunds and
  reconciliation depend on history collections.
- **Time**: store BSON `Date` (UTC); derive `serviceDate` in Asia/Dhaka at run creation. Never
  store local naive times.
- **Monitoring queries**: stuck `pending_payment` older than TTL, `payment_review` count,
  `manual_review` refunds, duplicate-key rate (a proxy for real seat contention), slow
  availability aggregations.
- **Security**: the API is the only client with database credentials; the database network is
  restricted to the API; no ad-hoc shell access in production without break-glass.
- **Retention and anonymisation** (ADR-0030): a Cron job anonymises passenger `fullName`/`age` on
  bookings whose `trainRun.serviceDate` is more than 3 years old, keeping ids, PNR, journey,
  amounts, status and timestamps. Unpaid `expired` bookings with no payment are purged 90 days
  after `updatedAt`. The job is bounded, idempotent and logs counts only. It uses
  `IX { status, updatedAt }` for the purge and resolves each booking's travel date from its
  `trainRunId` (the run is immutable and retained), so no new booking field is required.

---

## 11. Open decisions that shape the schema

| ID  | Decision | Effect if unanswered |
| --- | -------- | -------------------- |
| D2  | ~~Fare rules~~ Resolved: stop-pair matrix, through fare, 50% child fare (ADR-0024) | Resolved amounts are snapshotted; matrix size needs monitoring |
| D3  | ~~Hold TTL, sales cutoff~~ Resolved: 15-minute hold, sales close 30 minutes before departure (ADR-0025) | `holdExpiresAt` and `salesCloseAt` now have policy values |
| D4  | ~~Cancellation/refund policy~~ Resolved for MVP: no customer cancellation/refund (ADR-0025) | Refund collection retained for payment anomalies and a later feature |
| D5  | ~~Seat selection~~ Resolved: automatic assignment only (ADR-0026) | No seat ids in the request; assignment order uses stored coach/seat order |
| D9  | ~~PNR format~~ Resolved: six unambiguous characters, issued at confirmation (ADR-0027) | Format is now enforced; uniqueness was already enforced |
| D11 | ~~PII retention and anonymisation~~ Resolved: 3 years then anonymise; expired holds purged at 90 days (ADR-0030) | Job needs `IX { status, updatedAt }` and a travel-date lookup |
| D15 | Seat blocking, turnaround buffer | `blocked` occupancy status exists; no admin endpoint and no buffer |
| D16/A12 | Idempotency retention | `idempotencyKeys` has a TTL but no agreed window |
| Q23 | ~~Load and data volume~~ Resolved: small launch baseline (ADR-0020) | Occupancy growth still to validate under that baseline |
| Q25 | Mixed-class bookings | Current model: one `travelClassId` per booking |

