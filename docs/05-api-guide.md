# 05. API guide

Status: **Draft for approval.** Design only; no endpoint is implemented.

Sources: `01-requirements.md` (FR/NFR), `02-domain-model.md` (lifecycles, invariants),
`03-architecture.md` (modules, auth, errors, idempotency), `04-database-design.md` (segment
model, statuses), ADR-0002/0007/0013. Validation and the OpenAPI document are hand-written
(ADR-0015/0016); ADR-0008 is withdrawn.

The machine-readable contract is `05-api-specification.yaml` (OpenAPI 3.1, validated). It is
hand-written and is the single source of truth (ADR-0016); the API serves it read-only and never
generates it. A CI route-parity check and contract tests are required once the API exists.

---

## 1. Scope

In scope: authentication surface, identity, public catalog, trip search, booking,
payment, admin catalog/inventory, health.

Out of scope for this contract: cancellation, refunds, tickets/QR, admin booking search, seat
blocking, fare administration. See §12.

Base URL: `https://api.example.com` with all business paths under `/api/v1`; health paths are
unversioned. Local default: `http://localhost:4000`.

---

## 2. Conventions

| Concern        | Rule                                                                  |
| -------------- | --------------------------------------------------------------------- |
| Format         | JSON only; UTF-8; `Content-Type: application/json` where a body exists |
| Casing         | camelCase fields, snake_case is never exposed                          |
| Identifiers    | UUID strings; path ids are opaque                                     |
| Money          | `{ "amountMinor": 125000, "currency": "BDT" }` — integer minor units   |
| Timestamps     | ISO-8601 with offset, UTC (`2026-12-03T09:30:00Z`)                      |
| Dates          | `YYYY-MM-DD` service date in Asia/Dhaka                                |
| Timezone       | Server is authoritative; clients render, never compute                 |
| Nulls          | Nullable fields are present and `null`, not omitted                    |
| Unknown fields | Rejected by strict validation (`400`)                                  |
| Enum values    | Lowercase snake_case (`pending_payment`, `seat_unavailable` is a code, not an enum) |

Responses are unwrapped: a booking is the booking object, a list is `{ items, nextCursor }`.
There is no generic `{ data, meta }` envelope, to keep one representation per resource.

---

## 3. Authentication and authorization

### 3.1 Session model

- BetterAuth owns credentials, OAuth and sessions; the API sets the session cookie.
- Cookie: `HttpOnly`, `Secure`, `SameSite=None`, host-only on the API host. Web and API use
  separate `*.vercel.app` hostnames, so the cookie is cross-site and CSRF protection is mandatory
  (ADR-0023). If custom subdomains are adopted, the cookie becomes `SameSite=Lax`.
- Browser calls the API directly with `credentials: "include"`.
- Next.js SSR forwards the incoming cookie; it holds no service credentials.
- No bearer tokens in `localStorage`.

### 3.2 CSRF

Unsafe methods (`POST`, `PUT`, `PATCH`, `DELETE`) on cookie-authenticated routes require:

1. `X-CSRF-Token` matching the CSRF cookie (double-submit), and
2. a valid `Origin` header checked server-side.

Sign-in and sign-up are exempt (no session yet). The IPN endpoint is not cookie-authenticated.

### 3.3 Sign-in flows

| Flow            | Requests                                                                 |
| --------------- | ------------------------------------------------------------------------ |
| Email + password| `POST /api/v1/auth/sign-up/email`, `POST /api/v1/auth/sign-in/email`       |
| Google          | `GET /api/v1/auth/sign-in/social?provider=google&callbackURL=…` → provider → `GET /api/v1/auth/callback/google` |
| Sign-out        | `POST /api/v1/auth/sign-out`                                              |
| Identity        | `GET /api/v1/me` (roles included)                                         |

These paths are BetterAuth-owned. Their payloads and error bodies are library-defined; our
contract documents the subset clients use. Normalizing BetterAuth errors into the standard
envelope is an open item (§13, A16). `GET /api/v1/me` is our own endpoint and is the reliable
source of roles.

### 3.4 Authorization matrix

| Endpoint group                         | Anonymous | Passenger | Admin | Gateway |
| -------------------------------------- | :-------: | :-------: | :---: | :-----: |
| `GET /health/*`                        | yes       | yes       | yes   | —       |
| Auth sign-up / sign-in / social        | yes       | —         | —     | —       |
| `GET /stations`, `/travel-classes`     | yes       | yes       | yes   | —       |
| `GET /trips*`                          | yes       | yes       | yes   | —       |
| `GET /me`                              | no        | yes       | yes   | —       |
| `POST /bookings`, `/bookings/{id}/payments` | no   | yes (own) | yes (own) | —   |
| `GET /bookings*`, `GET /payments/{id}` | no        | yes (own) | yes (own) | —       |
| `POST /payments/ipn`                   | no        | no        | no    | yes (validated) |
| `/admin/*`                             | no        | no        | yes   | —       |

Rules:

- Ownership is checked in the service method, not in the route.
- Another user's booking or payment returns **404**, not 403, to avoid disclosing existence.
- `403` means the caller is authenticated but lacks the role.
- Admin read access to other users' bookings is **not** in the MVP (Q11); `GET /bookings/{id}`
  as an admin still only returns the admin's own booking.
- Client-supplied roles or owners are ignored.

---

## 4. Endpoint catalogue

| Module   | Method | Path                                    | Auth      | Purpose |
| -------- | ------ | --------------------------------------- | --------- | ------- |
| Auth     | POST   | `/api/v1/auth/sign-up/email`            | public    | Register with email/password |
| Auth     | POST   | `/api/v1/auth/sign-in/email`            | public    | Sign in |
| Auth     | GET    | `/api/v1/auth/sign-in/social`           | public    | Start Google sign-in |
| Auth     | GET    | `/api/v1/auth/callback/google`          | public    | OAuth callback (provider-facing) |
| Auth     | POST   | `/api/v1/auth/sign-out`                 | passenger | End session |
| Users    | GET    | `/api/v1/me`                            | passenger | Identity and roles |
| Users    | PATCH  | `/api/v1/me`                            | passenger | Update display name only (ADR-0030) |
| Catalog  | GET    | `/api/v1/stations`                      | public    | Search stations |
| Catalog  | GET    | `/api/v1/travel-classes`                | public    | List classes (unpaginated) |
| Trips    | GET    | `/api/v1/trips`                         | public    | Search trips for a journey/date |
| Trips    | GET    | `/api/v1/trips/{tripId}`                | public    | Trip detail for a journey |
| Bookings | POST   | `/api/v1/bookings`                      | passenger | Create a hold |
| Bookings | GET    | `/api/v1/bookings`                      | passenger | List own bookings |
| Bookings | GET    | `/api/v1/bookings/{bookingId}`          | passenger | Own booking detail |
| Payments | POST   | `/api/v1/bookings/{bookingId}/payments` | passenger | Start a gateway session |
| Payments | GET    | `/api/v1/payments/{paymentId}`          | passenger | Payment status |
| Payments | POST   | `/api/v1/payments/ipn`                  | gateway   | Server-to-server notification |
| Admin    | POST   | `/api/v1/admin/stations`                | admin     | Create station |
| Admin    | PATCH  | `/api/v1/admin/stations/{stationId}`    | admin     | Update station |
| Admin    | POST   | `/api/v1/admin/trains`                  | admin     | Create train |
| Admin    | PATCH  | `/api/v1/admin/trains/{trainId}`        | admin     | Update train |
| Admin    | PUT    | `/api/v1/admin/trains/{trainId}/route`  | admin     | Replace active route |
| Admin    | POST   | `/api/v1/admin/travel-classes`          | admin     | Create travel class |
| Admin    | POST   | `/api/v1/admin/train-runs`              | admin     | Publish run + inventory |
| Admin    | GET    | `/api/v1/admin/train-runs`              | admin     | List runs |
| Ops      | GET    | `/health/live`                          | public    | Liveness |
| Ops      | GET    | `/health/ready`                         | public    | Readiness (DB check) |

Intentional absences: no duplicate search endpoint per class, no separate availability endpoint
(trip detail carries class counts and fares), no seat-map endpoint (seats are assigned
automatically, ADR-0026), no `GET /users/{id}`, no payment list endpoint (the booking carries
`latestPayment`), no account-deletion or email-change endpoint (ADR-0030).

---

## 5. Requests, responses, pagination

### 5.1 Validation

- Validate at the boundary with hand-written validators (ADR-0015); whitelist known keys and reject unknown fields.
- Path/query ids are UUIDs; malformed ids are `400`, not `404`.
- `from = to`, `toStopSeq <= fromStopSeq`, unknown class or station → `400 VALIDATION_FAILED`.
- Body size limit applies to all routes; admin run creation with many seats is still bounded.
- Passenger count is 1..N; the upper bound is **not fixed in the contract** because D8 is open.
  The server enforces it and returns `VALIDATION_FAILED` when exceeded.

### 5.2 Pagination

- Forward-only **cursor** pagination on all collections: `?limit=20&cursor=…`.
- Response: `{ "items": [...], "nextCursor": "…" | null }`.
- `limit` default 20, max 100; invalid values → `400`.
- The cursor is opaque; clients must not parse or construct it.
- Stable ordering per endpoint:

| Endpoint              | Order                              |
| --------------------- | ---------------------------------- |
| `GET /stations`       | name ascending                     |
| `GET /trips`          | departure time ascending            |
| `GET /bookings`       | created time descending             |
| `GET /admin/train-runs` | service date descending, departure ascending |

- No total counts: avoids expensive counting and unstable offsets. If a UI needs a count, it is
  a product decision, not inferred from this contract.
- `GET /travel-classes` is the one unpaginated list (small, bounded reference data).

### 5.3 Filtering

Explicit query parameters only; no generic query language.

| Endpoint               | Filters                                |
| ---------------------- | -------------------------------------- |
| `GET /stations`        | `q`, `active`                          |
| `GET /trips`           | `from`, `to`, `date` (required), `class` |
| `GET /bookings`        | `status`                               |
| `GET /admin/train-runs`| `serviceDate`, `trainId`, `status`     |

Sorting is fixed per endpoint. There is no client-controlled sort field.

---

## 6. Error model

Every error uses the envelope from `conventions.md`:

```json
{
  "error": {
    "code": "SEAT_UNAVAILABLE",
    "message": "Seats could not be allocated on this trip; try again",
    "requestId": "01J0REQ0000000000000000000"
  }
}
```

| Code                | HTTP | When                                                    |
| ------------------- | ---- | ------------------------------------------------------- |
| `VALIDATION_FAILED` | 400  | Boundary validation rejection, malformed id, unknown field |
| `UNAUTHENTICATED`   | 401  | Missing/expired session or bad credentials              |
| `FORBIDDEN`         | 403  | Authenticated, wrong role                               |
| `EMAIL_NOT_VERIFIED`| 403  | Signed in, email not verified (ADR-0017)                |
| `NOT_FOUND`         | 404  | Absent resource, or not visible to this caller           |
| `CONFLICT`          | 409  | State conflict, duplicate unique value, idempotency reuse |
| `SEAT_UNAVAILABLE`  | 409  | Overlapping/duplicate seat claim                         |
| `FARE_UNAVAILABLE`  | 409  | No single applicable fare row for the journey (ADR-0024) |
| `PAYMENT_FAILED`    | 402  | Definitive gateway decline or verification failure       |
| `RATE_LIMITED`      | 429  | Throttled (includes `Retry-After`)                       |
| `INTERNAL`          | 500  | Unexpected; details logged only                          |

Rules:

- `503` uses `INTERNAL` with `Retry-After` when a dependency is down; it is not a new code.
- Validation `details[].path` uses `field`, `array[index]` and `.` for nesting
  (`passengers[0].fullName`).
- `PAYMENT_FAILED` is only for a *definitive* failure. An unknown gateway outcome stays
  `initiated` and is resolved by reconciliation (never reported as failed).
- `409 CONFLICT` details may include `{ "reason": "idempotency_key_reused" }` or
  `"booking_not_payable"`; the `code` stays stable.
- Error messages are safe to display; they never contain stack traces, database queries, gateway
  payloads or PII.

---

## 7. Idempotency

Critical operations require an `Idempotency-Key` header:

| Operation                        | Required |
| -------------------------------- | :------: |
| `POST /api/v1/bookings`          | yes      |
| `POST /api/v1/bookings/{id}/payments` | yes |
| `POST /api/v1/payments/ipn`      | no (gateway transaction id is the key) |
| Admin creates                    | no (uniqueness constraints apply) |

Semantics:

1. Key is client-generated, 16–128 characters; UUID recommended.
2. Scope is `userId + method + path`; it cannot be used across users or routes.
3. Same key + same request body within 24 h → replay of the stored response, same status code
   and body (including `requestId` of the original).
4. Same key + different body → `409 CONFLICT` with `details[].reason = "idempotency_key_reused"`.
5. A key is stored only after the request commits; a crashed request may be safely retried with
   the same key.
6. Keys are not reused for different intents (one booking attempt = one key).

Payment notifications are idempotent by `provider + gateway_transaction_id`; replaying an IPN
returns `200` without a second confirmation or payment.

---

## 8. Concurrency and conflict handling

| Situation                                  | Response | Client action |
| ------------------------------------------ | -------- | ------------- |
| Seats cannot be allocated (contention)      | `409 SEAT_UNAVAILABLE` | Re-read availability; start a new booking attempt |
| No fare row for the journey/date           | `409 FARE_UNAVAILABLE` | Treat the journey as not sellable; do not retry |
| Booking already confirmed or expired        | `409 CONFLICT` | Re-read the booking; start a new one if needed |
| A second payment is started after success   | `409 CONFLICT` | Show the confirmed booking; no retry |
| Gateway session creation fails transiently  | `503 INTERNAL` | Retry with the **same** idempotency key |
| Rate limit                                  | `429` + `Retry-After` | Back off; no parallel retry storm |
| Duplicate PNR generation (server-side)      | none visible | Server retries internally |

Guarantees:

- Seat claims are all-or-nothing; there is no partial booking.
- `holdExpiresAt` is authoritative. Payment after expiry must not be treated as success by the
  client; the server resolves it as `payment_review` + refund obligation.
- `SEAT_UNAVAILABLE` is a business outcome, not a validation error; the server has already retried
  allocation internally and stopped after its bounded attempts.
- Mutations are safe to retry only with the documented idempotency key.

### 8.1 Booking → payment flow

```mermaid
sequenceDiagram
    autonumber
    participant W as Web
    participant A as API
    participant G as SSLCOMMERZ

    W->>A: POST /bookings (Idempotency-Key)
    A-->>W: 201 pending_payment + holdExpiresAt
    W->>A: POST /bookings/{id}/payments (Idempotency-Key)
    A-->>W: 201 initiated + redirectUrl
    W->>G: browser redirect
    G->>A: POST /payments/ipn
    A->>G: server-side verification
    A-->>A: confirm booking in one transaction
    A-->>G: 200 accepted
    W->>A: GET /payments/{id} (poll)
    A-->>W: succeeded
    W->>A: GET /bookings/{id}
    A-->>W: confirmed + pnr + seats
```

The redirect result page is UI only; it never confirms a booking.

---

## 9. Status model exposed to clients

### 9.1 Booking

| Status           | Meaning to the client                                      | Terminal |
| ---------------- | ---------------------------------------------------------- | :------: |
| `pending_payment`| Seats held; pay before `holdExpiresAt`                     | no       |
| `confirmed`      | Paid, seats confirmed, `pnr` present                       | no       |
| `expired`        | Hold lapsed; create a new booking                          | yes      |
| `cancelled`      | Released; not reachable in the MVP (ADR-0025)             | yes      |
| `completed`      | Travel finished                                            | yes      |
| `payment_review` | Money captured but confirmation unresolved; support needed  | no       |

### 9.2 Payment

`initiated` → `succeeded` | `failed` | `abandoned`; `succeeded` → `refunded`.
Only `succeeded` confirms the booking. `failed` is definitive; `abandoned` means no outcome
was received.

### 9.3 Reservation

`held` and `confirmed` block the seat interval. `released` and `expired` do not. `blocked`
exists in storage but is **not exposed** in API responses; the seat is simply unavailable to
auto-assignment.

---

## 10. Rate limiting and versioning

- Limits apply per IP and per account: auth, booking creation, payment initiation, IPN.
- `429` includes `Retry-After`; clients must not retry in parallel.
- Per-endpoint limits are still open (A14); the load baseline is ADR-0020. Limits must be
  documented before launch.
- Path versioning: `/api/v1`. Additive changes (new optional fields, new endpoints) do not bump
  the version; breaking changes do, with an overlap period and `Deprecation`/`Sunset` headers.

---

## 11. Security-relevant contract rules

- No endpoint accepts a price, total, role, owner or seat status from the client.
- No endpoint accepts a return/redirect URL for payments; these are server-configured and
  allow-listed (Q5).
- The IPN is not authenticated by cookie; validation is by the payment adapter and a
  server-side verification call.
- Public endpoints never expose passenger data or other users' identifiers.
- Seat maps expose seat ids and availability only.
- CSRF applies to every unsafe cookie-authenticated request, including sign-out.

---

## 12. Deferred endpoints (deliberately absent)

| Capability                         | Blocked by | Note |
| ---------------------------------- | ---------- | ---- |
| `POST /bookings/{id}/cancel`       | ADR-0025   | Out of MVP; state exists for a future feature |
| `POST /payments/{id}/refunds`      | ADR-0025   | Out of MVP; tables retained for payment anomalies |
| `GET /tickets/{pnr}` / QR/PDF      | D12        | D12 also decides unauthenticated lookup |
| `GET /admin/bookings`              | Q11        | Admin visibility not approved |
| `POST /admin/train-runs/{id}/seats/{seatId}/block` | D15 | Seat blocking exists in the schema only |
| Fare administration endpoints      | Q11        | Policy decided (ADR-0024); admin surface still Q11 |
| Notification preferences           | ADR-0028   | No notifications in the MVP |
| Booking idempotency key management | D16        | Current design requires a key (proposed) |

---

## 13. Unresolved API decisions

| #   | Decision                                                              | Blocks / affects            | Maps to |
| --- | --------------------------------------------------------------------- | --------------------------- | ------- |
| A1  | Auth endpoints: native BetterAuth paths vs thin wrapper routes         | Auth paths and payloads     | Open (not covered by ADR-0017) |
| A2  | Session cookie name and domain                                        | Cookie config, CORS          | Lifetime decided (ADR-0017); host-only, `SameSite=None` (ADR-0023) |
| A3  | ~~Email verification before booking?~~ Resolved: required             | Sign-up → booking flow       | ADR-0017 |
| A4  | ~~Required passenger fields~~ Resolved: full name + age only; retention still Q16 | `PassengerInput`, `Passenger` | ADR-0027 |
| A5  | ~~Is seat selection optional or required?~~ Resolved: automatic assignment only | `CreateBookingRequest`      | ADR-0026 |
| A6  | Maximum seats per booking                                             | Validation bound             | 6 seats (ADR-0025) |
| A7  | Mixed-class bookings allowed?                                          | Booking/class model          | Q25 |
| A8  | Fare administration and fare representation                           | Admin surface, amounts       | Policy ADR-0024; admin surface Q11 |
| A9  | Cancellation/refund endpoints and semantics                           | Deferred endpoints           | Out of MVP (ADR-0025) |
| A10 | Admin visibility of all bookings and by which identifier               | Admin API surface            | Q11 |
| A11 | Ticket artifact (PDF/QR) and PNR-only lookup                           | Post-booking routes          | D12 |
| A12 | Idempotency keys required and 24 h retention (proposed here)           | Booking/payment contracts    | D16 |
| A13 | Cursor pagination and no-total policy (proposed here)                  | Every list endpoint          | — |
| A14 | Rate-limit numbers per endpoint                                       | Launch readiness             | ADR-0020 baseline; numbers open |
| A15 | IPN validation method, source allow-list, retry expectations           | `POST /payments/ipn`         | Q5 |
| A16 | Normalizing BetterAuth error bodies into the standard envelope         | All `/auth/*` responses      | Open |
| A17 | Service-date/timezone semantics for overnight runs                     | Trip search and bookings     | Q20 |

---

## 14. Traceability

| Requirements                          | Endpoints |
| ------------------------------------- | --------- |
| FR-010…FR-018 (auth)                  | `/auth/*`, `/me` |
| FR-020…FR-025 (catalog/admin)         | `/stations`, `/travel-classes`, `/admin/*` |
| FR-030…FR-034 (search/availability)   | `/trips`, `/trips/{id}` |
| FR-040…FR-050 (booking/hold)          | `/bookings` |
| FR-055…FR-063 (payment)               | `/bookings/{id}/payments`, `/payments/{id}`, `/payments/ipn` |
| FR-070…FR-073 (post-booking)          | `/bookings`, `/bookings/{id}` (tickets deferred) |
| NFR-002, NFR-003 (authz/validation)   | All endpoints; §3, §5 |
| NFR-014 (OpenAPI)                     | `05-api-specification.yaml` |
