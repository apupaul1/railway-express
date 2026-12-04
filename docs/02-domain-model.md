# 02. Domain model

Status: **Draft.** Conceptual model only - no code, no table schemas, no indexes.
Where a rule depends on an unmade business decision, it is written as
`(parameter: Dn)` and listed in §12. D1 and D2 are resolved (ADR-0002, ADR-0024); nothing here
decides D3–D18.

Terminology: requirements call a dated departure a **trip** (FR-022). This document calls it a
**TrainRun**; they are the same concept. "Journey" always means the passenger's
origin→destination portion of a run, never the whole train route.

---

## 1. Ubiquitous language

| Term            | Meaning                                                                                   |
| --------------- | ----------------------------------------------------------------------------------------- |
| Station         | A physical boarding/alighting point, identified by a stable code                          |
| Route           | The ordered list of stops a train serves                                                  |
| RouteStop       | One position on a route: station, sequence number, arrival/departure offset, distance     |
| Segment         | The track portion between two adjacent stops; identified by the index of its origin stop |
| Train           | A service identity (number, name, classes, coach/seat template)                            |
| TrainRun        | One dated, sellable departure of a Train, with its own inventory and route snapshot        |
| Journey         | A passenger's half-open stop interval `[fromSeq, toSeq)` on one TrainRun                   |
| Coach           | A run-level inventory container for one travel class                                       |
| Seat            | A physical seat/berth inside a Coach; the unit of contention                               |
| Fare            | The server-authoritative price for a class and journey                                     |
| Booking         | A passenger's order: run, journey, passengers, seat claims, total, lifecycle state         |
| Passenger       | A named traveller on a booking, holding at most one seat                                   |
| SeatReservation | The claim of one Seat for one Journey on one TrainRun                                      |
| PNR             | Human-usable unique reference for a confirmed booking                                      |
| Payment         | One attempt to pay a Booking through SSLCOMMERZ                                            |
| Refund          | A financial obligation to return captured money (deferred feature, D4)                     |

Money is always minor units (poisha) + currency `BDT`. Times are offsets from the run's
origin plus the run's service date. Service date is a calendar date in Asia/Dhaka.

---

## 2. Core entities and responsibilities

| Entity          | Responsibility                                                                 | Does not own                                  |
| --------------- | ------------------------------------------------------------------------------ | --------------------------------------------- |
| Station         | Stable identity of a boarding/alighting point                                   | Which trains stop there                       |
| Route           | Ordered stops; defines valid journeys and segment numbering                      | Dated inventory                               |
| Train           | Service identity, classes, coach/seat template                                   | Seat availability, dates                      |
| TrainRun        | The sellable unit: route snapshot, service date, inventory, selling state        | Passenger identity, money                     |
| Coach           | Class-scoped inventory container inside a run                                   | Seat claims                                   |
| Seat            | Physical position; unique within a coach, immutable identity                     | Whether it is free                            |
| Fare            | Price lookup for one train/class/stop pair, valid for a date; server authority for amounts | Payment status                                |
| Journey         | Value object: validates `fromSeq < toSeq`, both exist on the run's route          | Seats                                         |
| Booking         | Aggregate root for the purchase: ownership, passengers, total, lifecycle, PNR     | Gateway verification, seat contention         |
| Passenger       | Traveller details and the link to their one seat                                 | Payment                                       |
| SeatReservation | The claim record: run + seat + journey + status + owning booking/passenger        | Pricing, booking lifecycle                    |
| Payment         | One gateway attempt: amount, gateway reference, verification state                | Whether the booking is confirmed              |
| Refund          | Return of captured money, tied to a Payment (deferred)                            | Seat release (happens at cancellation)        |
| Account (User)  | Authentication identity + role (BetterAuth-owned credentials)                     | Booking data                                  |

**Aggregate boundaries.** Booking is the lifecycle aggregate; SeatReservation is a separate
consistency boundary because contention is per `(TrainRun, Seat)`, not per booking. A booking's
seat claims are therefore never "inside" the booking document; they are referenced and
coordinated in one transaction with it. Passenger and Payment belong to the Booking aggregate.

**Authority.** The server is the only authority for price, seat ownership, role and booking
state. Any client-provided value for those is evidence of input, never truth.

---

## 3. Entity relationships

```mermaid
erDiagram
    TRAIN ||--|| ROUTE : "operates over"
    ROUTE ||--|{ ROUTE_STOP : contains
    STATION ||--o{ ROUTE_STOP : "served at"
    TRAIN ||--o{ TRAIN_RUN : "runs as"
    TRAIN ||--o{ FARE : prices
    TRAIN_RUN ||--|{ COACH : has
    COACH ||--|{ SEAT : contains
    TRAIN_RUN ||--o{ BOOKING : "booked on"
    ACCOUNT ||--o{ BOOKING : places
    BOOKING ||--|{ PASSENGER : contains
    PASSENGER ||--|| SEAT_RESERVATION : holds
    SEAT ||--o{ SEAT_RESERVATION : "claimed as"
    BOOKING ||--o{ PAYMENT : "paid by"
    PAYMENT ||--o{ REFUND : "returned by"

    TRAIN_RUN {
        string serviceDate
        string status
    }
    SEAT_RESERVATION {
        int fromSeq
        int toSeq
        string status
    }
    BOOKING {
        string status
        string pnr
        int totalMinor
    }
```

Cardinality notes:

- A Train has one active Route version; a TrainRun references an immutable snapshot of it.
- Inventory belongs to a TrainRun, never to a Train. Seat `A1` on two dates is two different
  sellable units.
- A Passenger has exactly one SeatReservation; a Booking has 1..N of them.
- A Booking may have many Payment attempts; at most one `succeeded`.
- PNR is unique across all bookings, not per run.

---

## 4. Train, route, station, train run

### 4.1 Route and segment numbering

Stops are indexed `0..n-1` in travel order. Segment `k` is the portion from stop `k` to stop
`k+1`, so a route with `n` stops has `n-1` segments. A journey `[i, j)` occupies segments
`i..j-1`.

```mermaid
flowchart LR
    S0["S0 Dhaka"] -->|seg 0| S1["S1 Biman"] -->|seg 1| S2["S2 Tangail"]
    S2 -->|seg 2| S3["S3 Jamalpur"] -->|seg 3| S4["S4 Bogura"]
```

Journey examples on this route:

| Journey        | Occupies segments | Interval |
| -------------- | ----------------- | -------- |
| Dhaka→Bogura   | 0,1,2,3           | `[0,4)`  |
| Dhaka→Tangail  | 0,1               | `[0,2)`  |
| Tangail→Bogura | 2,3               | `[2,4)`  |
| Jamalpur→Bogura| 3                 | `[3,4)`  |

Consequences:

- A journey is **not** identified by station pair alone; it is identified by
  `(TrainRun, fromSeq, toSeq)`. Station codes map to sequence numbers per run.
- `fromSeq < toSeq` is mandatory; equal or reversed is invalid (FR-034).
- A station MAY appear more than once on a route (loop/zig-zag); sequence number is the
  identity of a stop, not the station code. Handling of repeated stations is D14.
- Segment 0 always begins at the run's origin; `[0, n-1)` is the full trip.

### 4.2 Train vs TrainRun

| Aspect        | Train                              | TrainRun                                    |
| ------------- | ---------------------------------- | ------------------------------------------- |
| Nature        | Catalogue / template               | Sellable instance                            |
| Route         | Editable while no run depends on it| **Snapshot, immutable once published**       |
| Inventory     | Coach/seat template                | Concrete coaches and seats                   |
| Prices        | Fare table                         | Fare resolution for that date/class          |
| Lifecycle     | Active / retired                   | Scheduled → selling → departed → completed / cancelled |
| Editable      | Yes, by admin                      | Only while no reservation exists (D15)       |

Rule: publishing a run snapshots the route and inventory. Later template edits MUST NOT alter
an existing run's stop sequence, seat layout or sold seats — otherwise a confirmed ticket can
silently point at a different journey.

### 4.3 Run lifecycle

| State       | Sellable | Notes                                                        |
| ----------- | :------: | ------------------------------------------------------------ |
| `scheduled` | yes      | Published, before the sales cutoff                           |
| `departed`  | no       | Departure time passed; existing bookings remain valid        |
| `completed` | no       | Arrived; no new sales, no cancellation of travel             |
| `cancelled` | no       | Operator cancelled; cascades to bookings and refunds (D4)    |

Sales close 30 minutes before scheduled departure (`salesCloseAt = departureAt − 30 min`,
ADR-0025). For selling purposes the run becomes `departed` at the cutoff; the physical departure
time is recorded separately. Existing confirmed bookings remain valid.

---

## 5. Journey-segment seat availability

### 5.1 The interval rule

A SeatReservation occupies a half-open interval `[fromSeq, toSeq)` on one
`(TrainRun, Seat)` pair. Two reservations on the same pair **conflict** exactly when their
intervals intersect:

```
conflict(A, B)  ⇔  A.fromSeq < B.toSeq  ∧  B.fromSeq < A.toSeq
```

Touch-but-not-overlap (`A.toSeq == B.fromSeq`) is **not** a conflict: the arriving passenger
frees the seat at the stop where the next passenger boards.

| Reservation A | Reservation B | Conflict? | Reason                                  |
| ------------- | ------------- | :-------: | --------------------------------------- |
| `[0,2)`       | `[2,4)`       |    no     | Adjacent; B boards where A alights       |
| `[0,3)`       | `[2,4)`       |    yes    | Share segment 2                          |
| `[0,4)`       | `[1,2)`       |    yes    | B is fully contained in A                |
| `[1,2)`       | `[1,2)`       |    yes    | Identical journey                        |
| `[3,4)`       | `[0,1)`       |    no     | Disjoint                                 |
| `[2,2)`       | any           |  invalid  | Zero-length journey is rejected          |

```mermaid
gantt
    title Seat 12 across stops S0..S5 (0 = S0, 5 = S5)
    dateFormat X
    axisFormat %s
    section Seat 12
    Booking A [S0,S2)   :a1, 0, 2
    Booking B [S2,S5)   :a2, 2, 3
    Request X [S1,S4)   :crit, x1, 1, 3
```

Booking A and B coexist. Request X overlaps both and must be rejected with
`SEAT_UNAVAILABLE`.

### 5.2 Availability rules

| ID   | Rule                                                                                             |
| ---- | ------------------------------------------------------------------------------------------------ |
| AV-1 | Availability is always scoped to `(TrainRun, class, journey)`; a single number without a journey is meaningless. |
| AV-2 | A seat is sellable for journey `J` iff it has **no active reservation** intersecting `J`.         |
| AV-3 | Active means `held` (unexpired) or `confirmed`. `released`, `expired` and `cancelled` are inactive. |
| AV-4 | A seat may be simultaneously available for `[0,2)` and `[2,4)` and unavailable for `[0,4)`.        |
| AV-5 | Availability counts are **derived** from reservations, not from a mutable counter. Any cache is non-authoritative. |
| AV-6 | Displayed availability is advisory; the claim operation revalidates (FR-046).                     |
| AV-7 | "Seats left" for a class is the number of seats satisfying AV-2 for that journey — not capacity minus total reservations on the run. |
| AV-8 | Whole-trip mode (D1 option A) is the degenerate case where every journey is `[0, n-1)`; the same rules apply. |
| AV-9 | Availability must include unexpired holds (FR-032), so an abandoned checkout still blocks a seat until expiry. |
| AV-10| A seat under maintenance/blocking is unavailable for every journey while blocked (D15).           |

### 5.3 Seat allocation rules

| ID   | Rule                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------- |
| SA-1 | A booking claims seats **all-or-nothing**; partial confirmation is forbidden (FR-046).              |
| SA-2 | The same seat may not appear twice in one booking (FR-044).                                        |
| SA-3 | Every claimed seat must be free over the booking's whole journey, not just its first segment.       |
| SA-4 | Manual selection is not in the MVP (ADR-0026). If it returns, every requested seat is validated and one conflict fails the booking. |
| SA-5 | Automatic assignment (MVP): candidates are filtered by class and journey-freedom, then chosen in stored coach order and seat order; togetherness is a preference, not an invariant (ADR-0026). |
| SA-6 | A passenger is never assigned a seat outside their booked class; class upgrades are a pricing concern, not allocation. |
| SA-7 | Group allocation SHOULD keep a booking in one coach when possible; failing that, any valid seats are acceptable. |
| SA-8 | Allocation must not depend on seat ids or on label collation; it uses the run's stored coach and seat order. |

### 5.4 Concurrency

The dangerous sequence is check-then-insert: two requests both observe a free seat and both
insert. Availability reads cannot be the basis of a guarantee.

Domain requirement: **claims on the same `(TrainRun, Seat)` serialize**, and a transaction
that commits a claim re-evaluates conflicts against all committed claims. Two claims with
non-overlapping intervals may both succeed, but they must still serialize, because "no
intersection with any existing interval" is not expressible as a single-value uniqueness rule.
The mechanism (per-seat claim document, transactional re-read with write conflicts, or an
equivalent) is an infrastructure decision recorded in ADR-0002/ADR-0012.

```mermaid
sequenceDiagram
    autonumber
    participant PA as Passenger A
    participant PB as Passenger B
    participant UC as Booking use case
    participant SC as Seat claim (transaction)
    participant DB as MongoDB

    PA->>UC: book seat 12, journey [1,4)
    PB->>UC: book seat 12, journey [2,5)
    UC->>SC: claim seat 12 [1,4)
    UC->>SC: claim seat 12 [2,5)
    SC->>DB: begin + read committed claims for seat 12
    Note over SC,DB: claims on one seat are serialized here
    SC->>DB: commit A (no conflict)
    SC->>DB: commit B → conflict with [1,4)
    DB-->>SC: commit rejected / conflict re-detected
    SC-->>PB: SEAT_UNAVAILABLE
    UC-->>PA: booking pendingPayment
```

Concurrency rules:

| ID   | Rule                                                                                          |
| ---- | --------------------------------------------------------------------------------------------- |
| CR-1 | Availability is read-only and never reserves anything.                                         |
| CR-2 | A claim is atomic per `(TrainRun, Seat)` and rechecks conflicts inside its transaction.        |
| CR-3 | Multi-seat claims acquire seats in a deterministic order to avoid mutual deadlock; failed attempts retry a bounded number of times. |
| CR-4 | Retries re-evaluate the whole booking, never reuse a stale availability snapshot.              |
| CR-5 | Holds and confirmations use identical claim semantics; confirmation does not re-allocate seats.  |
| CR-6 | A booking's expiry and its payment confirmation are mutually exclusive outcomes of one atomic transition (see §6.3). |

---

## 6. Booking lifecycle

### 6.1 States

| State            | Meaning                                                        | Seats                      | Terminal |
| ---------------- | -------------------------------------------------------------- | -------------------------- | :------: |
| `pendingPayment` | Seats held, awaiting verified payment                          | held, expiring             |    no    |
| `confirmed`      | Paid and verified; PNR issued                                  | confirmed                  |    no    |
| `expired`        | Hold deadline passed without verified payment                  | released                   |   yes    |
| `cancelled`      | Cancelled by owner/admin (D4) or by operator run cancellation  | released                   |   yes    |
| `completed`      | Travel finished                                                | confirmed (historical)     |   yes    |
| `paymentReview`  | Money captured but confirmation is unresolved (late/duplicate) | held/released per §6.3     |    no    |

`paymentReview` exists because a verified late payment must never be silently discarded.

### 6.2 Transitions

| From            | To              | Guard                                                       | Side effects                                    |
| --------------- | --------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| —               | `pendingPayment`| Claims committed atomically; total computed server-side      | Hold reservations, set `expiresAt`              |
| `pendingPayment`| `confirmed`     | Verified payment ≥ total, before expiry, status still pending| Reservations → confirmed, issue unique PNR      |
| `pendingPayment`| `expired`       | `now >= expiresAt`, no verified payment                      | Reservations → released, idempotent             |
| `pendingPayment`| `cancelled`     | Not in MVP (D4)                                              | —                                               |
| `confirmed`     | `cancelled`     | Policy window allows (D4)                                    | Reservations → released, refund obligation if paid |
| `confirmed`     | `completed`     | Run arrived (may be derived from time)                       | None                                            |
| `confirmed`     | `paymentReview` | Late/duplicate payment detected (D13)                        | Keep booking; create refund obligation          |

Illegal: `expired → confirmed`, `cancelled → confirmed`, `completed → cancelled`. State
changes are monotonic and each transition is conditional on the previous state.

```mermaid
stateDiagram-v2
    [*] --> pendingPayment : claims + hold
    pendingPayment --> confirmed : payment verified before expiry
    pendingPayment --> expired : deadline passed
    confirmed --> cancelled : owner/admin cancel (D4)
    confirmed --> completed : arrival
    confirmed --> paymentReview : late/duplicate capture
    paymentReview --> confirmed : verified as the single valid payment
    paymentReview --> cancelled : refund required
    expired --> [*]
    cancelled --> [*]
    completed --> [*]
```

### 6.3 Expiry vs payment race

The only safe ordering is: **the booking's state transition decides the outcome, and the
payment is applied inside it.**

- If confirmation commits first, a later expiry sweep must observe `confirmed` and do nothing.
- If expiry commits first, a late verified payment must not confirm; it becomes
  `paymentReview` → refund obligation (D13).
- Both paths must be idempotent; running the sweeper twice or delivering the IPN twice must
  not change the outcome.

### 6.4 Hold expiry

- `expiresAt = createdAt + 15 minutes` (ADR-0025).
- Expiry is enforced both lazily (any read/claim treats an overdue hold as inactive) and by a
  sweeper, so a failed job cannot permanently block inventory.
- Lazy expiry never changes stored state by itself; the actual release is a conditional write.
- A payment started before expiry but verified after it follows §6.3.

---

## 7. Payment lifecycle

### 7.1 States

| State       | Meaning                                                             | Booking effect              |
| ----------- | ------------------------------------------------------------------- | --------------------------- |
| `initiated` | Gateway session created; user may be paying                         | none (seats still held)     |
| `succeeded` | Server-side verification passed and amount matched                   | triggers confirmation       |
| `failed`    | Gateway or verification reported a definitive failure                | booking stays pending       |
| `abandoned` | No outcome within the payment window; reconciled later               | booking expires normally    |
| `refunded`  | Captured money returned (possibly across several Refund records)     | none                        |

`failed` must mean *definitively* failed. An unknown outcome is `initiated`/`abandoned`, never
`failed` — the passenger must not be told "payment failed" when money may have moved.

### 7.2 Rules

| ID   | Rule                                                                                                  |
| ---- | ----------------------------------------------------------------------------------------------------- |
| PAY-1| Only the booking owner may initiate or retry payment (FR-056).                                         |
| PAY-2| Amount is the server-computed total for that booking; gateway amount is compared, mismatch blocks (FR-057). |
| PAY-3| Confirmation requires server-side verification. A redirect, query string or client claim is not proof (FR-058). |
| PAY-4| Verification is idempotent by gateway transaction id; replays change nothing (FR-059, I7).             |
| PAY-5| At most one `succeeded` payment per booking (FR-060). A second capture becomes a refund obligation.    |
| PAY-6| A payment never confirms a booking by itself; the booking transition owns that decision.               |
| PAY-7| Retries reuse the same booking; a retry never creates new seat claims or a new price.                  |
| PAY-8| Captured money always maps to an outcome: confirmed booking, refund obligation, or manual review.      |
| PAY-9| No card/bank credentials are stored (FR-061).                                                          |

```mermaid
stateDiagram-v2
    [*] --> initiated : payment session created
    initiated --> succeeded : server verification OK + amount match
    initiated --> failed : definitive gateway/verification failure
    initiated --> abandoned : no outcome before window
    succeeded --> refunded : refund completed (D4)
    failed --> [*]
    abandoned --> [*]
    refunded --> [*]
```

### 7.3 Duplicate / late / out-of-order events

- IPN before redirect, redirect before IPN, and repeated IPN must all converge to the same state.
- A second successful capture on an already-confirmed booking is refunded, not applied.
- A success after hold expiry goes to `paymentReview`; seats may already be resold, so the
  remedy is a refund, not a new seat.
- Out-of-order `failed` arriving after `succeeded` is ignored.

---

## 8. Reservation, cancellation and refund rules

### 8.1 Reservation status

| Status     | Meaning                                   | Counts as active |
| ---------- | ----------------------------------------- | :--------------: |
| `held`     | Belongs to a `pendingPayment` booking      | yes, until expiry|
| `confirmed`| Belongs to a `confirmed` booking           | yes              |
| `released` | Freed by cancellation or expiry            | no               |
| `expired`  | Hold lapsed without payment                | no               |

A reservation never changes seat or journey. Re-seating means release + new claim.

### 8.2 Cancellation (mechanics; not in MVP — ADR-0025)

**MVP:** customer cancellation is not implemented and no cancel endpoint exists. The rules below
are the retained mechanics for a later ADR; they must not be built in this release.

| ID   | Rule                                                                                          |
| ---- | --------------------------------------------------------------------------------------------- |
| CAN-1| Only a `confirmed` booking can be cancelled. `pendingPayment` ends by expiry.                    |
| CAN-2| Owner or administrator may cancel when the feature exists; eligibility window and fee remain future policy. |
| CAN-3| Cancellation releases all reservations of the booking atomically, in one transition.            |
| CAN-4| Released seats become sellable for future journeys; already-sold later segments are unaffected. |
| CAN-5| Cancellation is idempotent: cancelling twice yields the same state and at most one refund.      |
| CAN-6| A booking cannot be cancelled after its run has arrived (`completed`).                          |
| CAN-7| In the MVP a run may be cancelled only while it has no confirmed bookings; once refunds exist, operator cancellation cascades to active bookings (D4/D13). |
| CAN-8| Partial cancellation (some passengers) is out of scope unless D4 says otherwise.                |

### 8.3 Refund (mechanics; not in MVP for customer cancellation — D13/Q19)

**MVP:** no customer-initiated refund exists. Payment-anomaly refunds (duplicate/late capture)
remain an obligation under D13/Q19 and may be handled manually outside the customer flow until a
refund implementation exists.

| ID   | Rule                                                                                          |
| ---- | --------------------------------------------------------------------------------------------- |
| REF-1| A refund is an obligation created by: customer cancellation (future), duplicate/late capture, or operator run cancellation (future). |
| REF-2| Refundable amount = captured − fee; never negative, never greater than captured (D4).            |
| REF-3| Refund state is tracked separately from booking state: `required → processing → completed` or `failed → manualReview`. |
| REF-4| Refunds are idempotent per payment + reason; a replay does not pay twice.                        |
| REF-5| Seats are released at cancellation regardless of refund progress; refund delay never blocks inventory. |
| REF-6| A refund failure never resurrects the booking; it raises a manual-review task.                   |
| REF-7| No refund is issued for travel already taken, absent an explicit policy (D4).                    |

### 8.4 Cancellation/refund interaction (future feature)

```mermaid
flowchart LR
    A[confirmed booking] -->|cancel request| B{future policy allows?}
    B -- no --> A
    B -- yes --> C[release all reservations]
    C --> D{paid?}
    D -- no --> E[cancelled]
    D -- yes --> F[refund obligation<br/>captured - fee]
    F --> G[refund processing]
    G --> E
    G -. failure .-> H[manualReview]
```

Cancellation succeeds independently of refund success: ticket ownership ends first, money
follows.

---

## 9. Business invariants

Enforcement column: **D** = domain rule, **A** = service/use case, **X** = cross-document
transaction, **DB** = database constraint, **R** = reconciliation/monitoring.

| ID    | Invariant                                                                                   | Enforced by |
| ----- | ------------------------------------------------------------------------------------------- | ----------- |
| INV-1 | No two active reservations on the same `(TrainRun, Seat)` intersect in journey interval.      | D, X, DB    |
| INV-2 | Every reservation satisfies `0 ≤ fromSeq < toSeq ≤ n-1` on its run's snapshot route.          | D           |
| INV-3 | A reservation belongs to exactly one booking and one passenger; a passenger has ≤ 1 seat.     | D, DB       |
| INV-4 | No seat appears twice in one booking.                                                         | D           |
| INV-5 | A booking is `confirmed` only with a server-verified payment ≥ server total, before expiry.    | D, A, X     |
| INV-6 | A confirmed booking holds a unique PNR; no two bookings share a PNR.                          | DB          |
| INV-7 | Booking total equals the sum of resolved fares for its passengers; client amounts are ignored (ADR-0024). | D, A        |
| INV-8 | Non-active reservations (`released`, `expired`) never block a seat.                            | D           |
| INV-9 | Expiry releases all seats of the booking and makes further confirmation impossible.            | A, X        |
| INV-10| At most one `succeeded` payment per booking; a second capture produces a refund obligation.    | DB, A, R    |
| INV-11| Refunds never exceed captured money; every captured payment has a resolution.                 | D, A, R     |
| INV-12| A confirmed booking's seats cannot be reallocated to another passenger.                        | D           |
| INV-13| A published TrainRun's route, seat layout and service date are immutable once sold.            | A           |
| INV-14| Cancelled, expired and completed bookings have no active reservations.                         | A, X        |
| INV-15| Every state transition is legal per §6/§7 and conditional on the current state.                | D           |
| INV-16| Payment/refund notification handling is idempotent.                                            | A, DB       |
| INV-17| A passenger can read/modify only their own bookings; admin scope per D10.                      | A           |
| INV-18| Availability never counts a seat twice for the same journey, and never reports a conflicted seat as free. | D, X |

---

## 10. Edge cases

| #   | Case                                                                 | Expected behavior                                                        | Decision |
| --- | -------------------------------------------------------------------- | ------------------------------------------------------------------------ | -------- |
| E1  | Two passengers claim the same seat, same segment, simultaneously      | Exactly one commits; other gets `SEAT_UNAVAILABLE`                       | —        |
| E2  | Same seat, adjacent journeys (`[0,2)` then `[2,4)`)                   | Both allowed                                                             | —        |
| E3  | Passenger A alights at S2; B boards at S2; turnaround/cleaning needed | Policy-defined buffer may forbid adjacency                               | D15      |
| E4  | One seat free, booking requests three seats                            | Whole booking fails; no partial hold                                     | FR-046   |
| E5  | Payment verified after hold expiry                                    | `paymentReview`, refund obligation; seat may already be resold           | D13      |
| E6  | IPN arrives twice, or before the redirect                             | Idempotent; same final state                                             | PAY-4    |
| E7  | Two successful captures for one booking                               | First confirms; second refunded                                          | INV-10   |
| E8  | Payment fails, user retries, retry succeeds                           | Same booking and seats; one `succeeded`                                  | PAY-7    |
| E9  | Admin edits a route after runs are published                          | Future runs only; published runs unchanged                               | INV-13   |
| E10 | Seat placed under maintenance after being sold                        | Existing booking unaffected; no new claims; manual re-seat if needed (D15) | D15    |
| E11 | Cancellation while a payment is in flight                              | Not in MVP (no customer cancellation)                                    | ADR-0025 |
| E12 | Duplicate booking submission (double click)                            | At most one booking; requires request idempotency key                     | D16      |
| E13 | Run cancelled by operator with sold tickets                            | MVP: not allowed once a booking is confirmed; only unsold runs cancellable | ADR-0025 |
| E14 | Same station appears twice on a route                                  | Allowed only if sequence disambiguates; search must show both stops      | D14      |
| E15 | Journey across the service-date boundary (overnight)                    | Same run, offsets > 24h allowed; no date splitting                       | D14      |
| E16 | User updates/deletes account with active bookings                       | No deletion in MVP; bookings retained, PII anonymised 3 years after travel | ADR-0030 |
| E17 | Seat sold whole-trip under option A, then business wants segments       | Not possible without migration; decision must precede launch (D1)         | D1       |
| E18 | Availability cached and a reservation is released                       | Cache is non-authoritative; claim revalidates                             | AV-5     |

---

## 11. Traceability

| Requirements            | Model sections |
| ----------------------- | -------------- |
| FR-020…FR-025 (catalog) | §2, §4         |
| FR-030…FR-034 (search)  | §5.1, §5.2     |
| FR-040…FR-050 (booking) | §5.3, §5.4, §6 |
| FR-055…FR-063 (payment) | §7             |
| FR-070…FR-073 (post-booking) | §8, §6.1  |
| NFR-001, NFR-005, NFR-015 | §5.4, §9     |

This document supersedes the Stage 0 notes in `docs/domain-model.md`.

---

## 12. Unresolved business decisions

None of these may be inferred from this document. Each maps to a question in
`docs/open-questions.md`.

| ID   | Decision                                                                                                  | Blocks                     | Question |
| ---- | --------------------------------------------------------------------------------------------------------- | -------------------------- | -------- |
| D1   | ~~Are seats sold whole-trip or per journey segment?~~ **Resolved: per journey segment (ADR-0002)** | §4, §5, all booking rules  | Q1 (resolved) |
| D2   | ~~Fare rules~~ **Resolved: stop-pair matrix, through fare, child 3–11 at 50% (ADR-0024)** | §2 Fare, INV-7             | Q4 (resolved) |
| D3   | ~~Hold TTL, sales cutoff, payment window~~ **Resolved: 15-min hold, sales close 30 min before departure (ADR-0025)** | §6.4, §4.3                 | Q7 (resolved) |
| D4   | ~~Cancellation and refund policy~~ **Resolved for MVP: no customer cancellation/refund (ADR-0025)**; mechanics retained for a later ADR | §8, E11, E13 | Q5, Q7 (resolved) |
| D5   | ~~Passenger seat selection~~ **Resolved: automatic assignment only (ADR-0026)** | SA-4, SA-5                 | Q13 (resolved) |
| D6   | Schedule model: recurring templates vs pre-materialized runs, publishing horizon                            | §4.2                       | Q8       |
| D7   | ~~PNR format, uniqueness scope, reuse~~ **Resolved: 6-char unambiguous, global, never reused (ADR-0027)** | INV-6                      | Q9 (resolved) |
| D8   | ~~Maximum seats per booking~~ **Resolved: 6 seats/passengers (ADR-0025)** | FR-043                     | Q7 (resolved) |
| D9   | ~~Meaning of "departed"/cutoff~~ **Resolved: selling stops 30 min before departure (ADR-0025)** | §4.3, §6.2                 | Q7 (resolved) |
| D10  | Admin visibility: can an admin read/cancel any booking? What is logged?                                     | INV-17, CAN-2              | Q11      |
| D11  | ~~Passenger PII retention~~ **Resolved: 3-year retention then anonymise; no account deletion (ADR-0030)**; fields are name + age (ADR-0027) | §2, E16                    | Q16 (resolved) |
| D12  | Ticket artifact (PDF/QR) and PNR-only lookup without sign-in                                                 | §2, FR-072                 | Q17      |
| D13  | Handling of late/duplicate captures: auto-refund, manual review, who acts, SLA                              | §6.3, §7.3, E5, E7         | Q5, Q19  |
| D14  | Repeated stations, overnight runs, service-date semantics                                                    | §4.1, E14, E15             | Q20      |
| D15  | Seat blocking/maintenance, turnaround buffer, re-seating policy on equipment change                          | AV-10, SA, E3, E10         | Q21      |
| D16  | Request idempotency for booking creation (client-supplied key?)                                              | E12                        | Q22      |
| D17  | ~~Waitlist/RAC and quotas~~ **Resolved: out of MVP (ADR-0025)** | §5                         | Q7 (resolved) |
| D18  | ~~Notification of confirmation/cancellation~~ **Resolved: no notifications in MVP (ADR-0028)**; auth email delivery is Q27 | §6, §7                     | Q14 (resolved) |
