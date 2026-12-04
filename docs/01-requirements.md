# 01. Requirements — Railway Ticket Booking System

Status: **Draft for approval.** Nothing here overrides a decision the user has not made.
Requirements marked **(TBC — Qn)** reference `open-questions.md` and MUST NOT be implemented
until answered. Numeric targets marked *proposed* are starting points for sign-off, not
agreed values.

Keywords: **MUST** = MVP requirement, **SHOULD** = MVP unless explicitly deferred,
**MAY** = optional.

---

## 1. Problem statement

Intercity rail passengers must reserve seats through physical counters or agents: queues,
limited opening hours, and no reliable way to see real availability before travelling. The
operator, in turn, has no single system of record for reservations, which makes overbooking
and duplicate seat sales possible.

This product provides an online channel where a passenger can search a dated journey, see real
availability, reserve a seat, pay, and receive a confirmed booking — while the operator keeps
inventory correct.

**Evidence status:** the problems above are the standard motivation for this class of system;
they have not been validated with the operator. Validate before committing to success metrics.

## 2. Target users

| User                  | Description                                                        | Needs                                                     |
| --------------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| Occasional passenger  | Books a few trips per year, often on mobile                         | Fast search, clear fares, simple checkout, trusted confirmation |
| Regular commuter      | Books the same route frequently                                     | Quick repeat booking, saved details **(TBC — Q16)**        |
| Operator administrator| Maintains stations, trains, schedules, trips, inventory, fares      | Safe bulk inventory setup, visibility of bookings          |
| Support staff         | Handles passenger problems                                         | Look up a booking by PNR **(TBC — Q17/Q18)**               |

Assumption A1: a single railway operator and a single country/currency (BDT) are in scope.
The stack (SSLCOMMERZ, BDT, Asia/Dhaka) suggests Bangladesh; **confirm the operator and
branding (Q18)**.

## 3. User roles and permissions

| Role        | Definition                                        |
| ----------- | ------------------------------------------------- |
| Guest       | Unauthenticated visitor                           |
| Passenger   | Authenticated account (default role)              |
| Administrator | Operator staff; created server-side only        |

| Capability                                | Guest | Passenger | Administrator |
| ----------------------------------------- | :---: | :-------: | :-----------: |
| Search trips and view availability/fares  |  yes  |    yes    |      yes      |
| Register / sign in (password or Google)   |  yes  |     —     |      yes      |
| Create, pay for, and view **own** booking |  no   |    yes    |      yes      |
| View another user's booking               |  no   |    no     |   **TBC — Q11** |
| Manage stations, trains, schedules, trips, inventory, fares | no | no | yes |
| View all bookings / reports               |  no   |    no     |   **TBC — Q11** |
| Cancel or refund a booking                |  no   |    no     |    no     |

Cancellation and refunds are **not in the MVP** (ADR-0025); payment-anomaly handling is separate
(D13/Q19).

Requirements:

- **FR-001** Every permission above MUST be enforced by the server on every request. Client-side
  checks are presentation only.
- **FR-002** New accounts MUST receive the `passenger` role. Administrator rights MUST NOT be
  grantable through any client-facing request.
- **FR-003** Unauthenticated access to a protected operation MUST return `401`; an authenticated
  but unauthorized operation MUST return `403`. Another user's booking MUST NOT be disclosed
  (return `404` or `403`, consistently).

## 4. MVP scope

### In scope

1. Account registration and sign-in (email+password, Google) — FR-010…FR-016
2. Journey search and availability — FR-030…FR-034
3. Seat reservation with conflict prevention and hold expiry — FR-040…FR-049
4. SSLCOMMERZ payment and server-verified confirmation — FR-050…FR-058
5. Passenger booking history — FR-060…FR-062
6. Minimal administration of catalog and trip inventory — FR-020…FR-024

### Out of scope (proposed — confirm)

- Native mobile apps; the MVP is a responsive web app.
- Unreserved/local trains, season passes, freight.
- Multiple operators, multiple currencies, international journeys.
- Loyalty, coupons, corporate accounts, travel agents.
- Real-time train tracking, platform information, disruption alerts.
- Card data storage of any kind; the gateway hosts payment entry.
- Reporting/analytics dashboards **(confirm — Q11)**.
- Customer cancellation, refunds, waitlists/RAC and seat quotas (ADR-0025).

### Deferred pending decision (not "out of scope")

Still open: PDF/QR ticket artifact (Q17); auth email delivery (Q27).

## 5. Functional requirements

### 5.1 Accounts and access

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-010 | A visitor MUST be able to register with email and password.                 | MUST |
| FR-011 | Email verification is required before creating a booking or holding seats; unverified users may sign in to verify. **(ADR-0017)** | MUST |
| FR-012 | A registered user MUST be able to sign in with email and password.          | MUST |
| FR-013 | A visitor MUST be able to sign in with a Google account.                    | MUST |
| FR-014 | A signed-in user MUST be able to sign out, ending the session.              | MUST |
| FR-015 | Sessions MUST expire after 7 days of inactivity and refresh after 1 day; a password change revokes them. **(ADR-0017)** | MUST |
| FR-016 | A passenger MUST be able to view their own profile. Editable fields are TBD. **(TBC — Q16)** | SHOULD |
| FR-017 | Duplicate registration for the same sign-in method MUST fail with a non-enumerating error. The same email under a different method creates a separate account. **(ADR-0017)** | MUST |
| FR-018 | Sign-in and registration MUST be rate limited.                              | MUST |

### 5.2 Catalog and inventory administration

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-020 | An administrator MUST be able to create and edit stations and trains.       | MUST |
| FR-021 | An administrator MUST be able to define a train's ordered route stops.      | MUST |
| FR-022 | An administrator MUST be able to create a dated trip with coaches and seats; sellable prices for it come from the train's fare matrix (ADR-0024). | MUST |
| FR-023 | Repeated trips MUST be creatable without re-entering the same inventory; the recurrence model is TBD. **(TBC — Q8)** | SHOULD |
| FR-024 | Fare policy: stop-pair matrix per train and class, one through fare per journey, child 3–11 at 50% rounded to the nearest whole taka, no taxes or fees (ADR-0024). | MUST |
| FR-025 | Administration MAY be an API/seed process instead of a UI in the MVP. **(TBC — Q11)** | MAY |

### 5.3 Search and availability

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-030 | A visitor MUST search trips by origin station, destination station and travel date. | MUST |
| FR-031 | Results MUST show train, departure/arrival times, duration, classes and fare where defined. | MUST |
| FR-032 | Availability MUST be computed server-side from active reservations for the requested journey, and MUST reflect current holds. | MUST |
| FR-033 | Availability granularity (whole trip vs journey segment) MUST follow the accepted seat model. **(TBC — Q1)** | MUST |
| FR-034 | Invalid dates, unknown stations, and origin = destination MUST be rejected with `VALIDATION_FAILED`. | MUST |

### 5.4 Booking and reservation integrity

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-040 | Creating a booking MUST require an authenticated passenger.                 | MUST |
| FR-041 | A booking MUST record the journey (from/to), the passenger count and, per passenger, full name and age (3–120) only (ADR-0027). | MUST |
| FR-042 | The server MUST assign seats automatically; passengers choose class and traveller count, not seat numbers (ADR-0026). | MUST |
| FR-043 | A booking MUST reject more than six passengers/seats (ADR-0025). | MUST |
| FR-044 | The same seat MUST NOT appear twice in one booking.                         | MUST |
| FR-045 | A seat MUST NOT be reserved while another active reservation holds it for the same trip and any overlapping part of the journey. | MUST |
| FR-046 | Under concurrent attempts for one seat, exactly one attempt MUST succeed; all others MUST receive `SEAT_UNAVAILABLE`. | MUST |
| FR-047 | The price of a booking MUST be computed server-side; client-supplied prices MUST be ignored. | MUST |
| FR-048 | A new booking MUST start as `pendingPayment` and hold its seats for 15 minutes or until paid (ADR-0025). | MUST |
| FR-049 | When a hold expires, its seats MUST become available again and the booking MUST become `expired`, automatically and reliably. | MUST |
| FR-050 | A confirmed booking MUST have a unique PNR: six characters from an unambiguous uppercase alphabet, issued at confirmation and never reused (ADR-0027). | MUST |
| FR-051 | Customer cancellation, partial cancellation and refunds MUST NOT be implemented in the MVP (ADR-0025). Payment-anomaly refunds remain governed by D13/Q19. | — |

### 5.5 Payment

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-055 | A passenger MUST be able to initiate SSLCOMMERZ payment for their own `pendingPayment` booking. | MUST |
| FR-056 | Only the booking owner MUST be able to initiate or retry payment.            | MUST |
| FR-057 | The amount sent to the gateway MUST equal the server-computed booking total; a mismatch MUST block confirmation. | MUST |
| FR-058 | A booking MUST be confirmed only after the API verifies the payment with SSLCOMMERZ server-side. A browser redirect alone MUST NOT confirm a booking. | MUST |
| FR-059 | The gateway notification (IPN) MUST be authenticated and idempotent: replaying the same event MUST NOT create a second payment or confirmation. | MUST |
| FR-060 | At most one successful payment MUST be recorded per booking; failed attempts MAY be retried. | MUST |
| FR-061 | Card/bank credentials MUST NOT be stored by the system.                      | MUST |
| FR-062 | Payment failure MUST leave the booking unpaid and retryable until the 15-minute hold expires; seats are not released early (ADR-0025). | MUST |
| FR-063 | Customer refunds MUST NOT be implemented in the MVP (ADR-0025); payment-anomaly refund handling remains open under Q5/Q19. | — |

### 5.6 Post-booking

| ID     | Requirement                                                                 | Pri |
| ------ | --------------------------------------------------------------------------- | --- |
| FR-070 | A passenger MUST be able to list and open their own bookings with status, journey, seats and PNR. | MUST |
| FR-071 | A passenger MUST NOT be able to read or modify another passenger's booking by guessing an id or PNR. | MUST |
| FR-072 | A ticket artifact (PDF/QR) MAY be provided; scope is TBD. **(TBC — Q17)**     | MAY |
| FR-073 | No booking or payment notification (email/SMS) is sent in the MVP; confirmation is in-app only (ADR-0028). | — |
| FR-074 | A signed-in passenger MUST be able to update a display name; email is read-only and no account deletion exists in the MVP (ADR-0030). | SHOULD |
| FR-075 | Passenger PII MUST be anonymised 3 years after the travel date; unpaid expired holds MUST be purged after 90 days (ADR-0030). | MUST |

## 6. Non-functional requirements

| ID      | Requirement                                                                                   |
| ------- | --------------------------------------------------------------------------------------------- |
| NFR-001 | **Inventory correctness:** zero overbookings and zero duplicate/overlapping reservations, proven by a concurrency test with parallel attempts. |
| NFR-002 | **Authorization:** every protected operation is checked server-side; no endpoint trusts a client-supplied role, price or ownership. |
| NFR-003 | **Input validation:** 100% of external inputs (HTTP, webhooks, env config) validated at the boundary with hand-written validators (ADR-0015); unknown fields rejected. |
| NFR-004 | **Type safety:** strict TypeScript, no `any`, typecheck enforced in CI.                         |
| NFR-005 | **Atomicity:** multi-document invariants (booking, payment confirmation) execute in a database transaction; no network calls inside a transaction. |
| NFR-006 | **Search latency:** p95 ≤ 800 ms for trip search and ≤ 400 ms for availability at the MVP load baseline (~100 concurrent users, ~10 searches/sec; ADR-0020). |
| NFR-007 | **Booking latency:** p95 ≤ 1.5 s for booking creation, excluding gateway round-trip, at the MVP load baseline (ADR-0020). |
| NFR-008 | **Availability:** 99.5% monthly for search and booking endpoints *(proposed — confirm)*.         |
| NFR-009 | **Observability:** structured logs with request id; no secrets, tokens or full PII in logs; errors traceable end-to-end. |
| NFR-010 | **Auditability:** payment events and booking state changes are recorded with timestamps sufficient to reconcile a dispute. |
| NFR-011 | **Privacy:** collect only passenger data required to issue a ticket (name + age, ADR-0027); anonymise 3 years after travel and purge expired holds after 90 days (ADR-0030); no card data stored. |
| NFR-012 | **Accessibility:** booking flow meets WCAG 2.1 AA *(proposed — confirm)*.                       |
| NFR-013 | **Responsiveness:** usable on a 360 px-wide mobile viewport.                                   |
| NFR-014 | **Documentation:** OpenAPI describes every public endpoint and is checked in CI; validation and docs cannot diverge *(hand-written spec + CI route parity — ADR-0016)*. |
| NFR-015 | **Test coverage of invariants:** automated tests exist for seat conflict, hold expiry, payment idempotency and cross-user access; database tests run against a real replica set. |
| NFR-016 | **Maintainability:** module boundaries respected; no cross-module collection access; no `any`; no business logic in controllers. |
| NFR-017 | **Configuration:** environment-based, validated at startup, fails fast; no secrets in the repository. |

## 7. User stories and acceptance criteria

ACs are testable and reference requirement IDs. All error codes follow
`docs/conventions.md`.

**US-01 — Search a journey (guest)** · FR-030…FR-034
- AC-01.1 Given valid origin, destination and date, when the guest searches, then matching
  trips are returned with times, classes and available seats.
- AC-01.2 Given origin = destination or an unknown station, when the guest searches, then
  `400 VALIDATION_FAILED` is returned and no results are shown.
- AC-01.3 Given a sold-out class, then it is shown as unavailable rather than omitted.

**US-02 — Register and sign in** · FR-010…FR-018
- AC-02.1 Given a new email, when the user registers with a valid password, then an account
  with role `passenger` is created and the user can sign in.
- AC-02.2 Given an existing email, when someone registers again, then the request fails
  without revealing that the email exists.
- AC-02.3 Given a valid Google account, when the user signs in with Google, then a session is
  established with role `passenger`.

**US-03 — Book seats for a journey (passenger)** · FR-040…FR-048
- AC-03.1 Given an authenticated passenger and an available seat, when they create a booking,
  then the booking is `pendingPayment` and the seat is no longer available to others.
- AC-03.2 Given a booking request with a client-supplied total, then the stored total equals
  the server-computed fare and the client value is ignored.
- AC-03.3 Given an unauthenticated request, then `401 UNAUTHENTICATED` is returned and no
  reservation is created.

**US-04 — Prevent a double booking** · FR-045, FR-046, NFR-001
- AC-04.1 Given one available seat, when two passengers submit bookings at the same time,
  then exactly one succeeds and the other receives `409 SEAT_UNAVAILABLE`.
- AC-04.2 Given a seat already held on an overlapping journey portion, when another passenger
  requests it, then the request fails with `SEAT_UNAVAILABLE`.
- AC-04.3 Given a completed booking, when the same seat is requested for a non-overlapping
  portion, then the outcome follows the accepted seat model (ADR-0002).

**US-05 — Hold expiry releases seats** · FR-048, FR-049
- AC-05.1 Given an unpaid booking past its hold deadline, then the booking becomes `expired`,
  its seats become available, and the passenger cannot pay for it.
- AC-05.2 Given a payment that completes just before expiry, then the booking is either
  confirmed or expired — never both, and never confirmed without payment.

**US-06 — Pay and receive confirmation** · FR-055…FR-060
- AC-06.1 Given a `pendingPayment` booking owned by the passenger, when payment is verified by
  the server, then the booking becomes `confirmed`, a unique PNR exists, and seats are `confirmed`.
- AC-06.2 Given a tampered amount, when the payment is verified, then the booking is not
  confirmed and `PAYMENT_FAILED` is recorded.
- AC-06.3 Given a booking owned by another user, when payment is initiated, then `403 FORBIDDEN`
  is returned.

**US-07 — Untrusted browser callback** · FR-058
- AC-07.1 Given a crafted success redirect without a valid gateway verification, then the
  booking remains `pendingPayment` and no confirmation is visible.

**US-08 — Replayed payment notification** · FR-059, NFR-010
- AC-08.1 Given an already-processed IPN event, when it is delivered again, then the response
  succeeds idempotently, no second payment is created, and logs show one confirmation.

**US-09 — View my bookings** · FR-070, FR-071
- AC-09.1 Given a signed-in passenger, then only their own bookings and PNRs are listed.
- AC-09.2 Given another passenger's booking id or PNR, when requested, then no booking data is
  disclosed (`403`/`404`).

**US-10 — Admin sets up inventory** · FR-020…FR-024, FR-025
- AC-10.1 Given an administrator, when they create a trip with coaches and seats and the train
  has fare rows for the sellable stop pairs, then the trip appears in search with the correct
  availability and prices.
- AC-10.2 Given a passenger account, when it calls any admin operation, then `403 FORBIDDEN`
  is returned and nothing changes.

**US-11 — Operator visibility** · *(TBC — Q11)*
- Blocked: whether administrators can list all bookings and by what identifier is undecided.

## 8. Business goals and success measures

Goals are **proposed** and require owner confirmation.

| ID    | Goal                                                        | Measure (proposed)                                   |
| ----- | ----------------------------------------------------------- | ---------------------------------------------------- |
| BG-01 | Move ticket sales from counters to a self-service channel.  | ≥ 60% of MVP bookings completed without staff help.  |
| BG-02 | Eliminate overbooking and duplicate seat sales.             | 0 confirmed duplicate-seat incidents per release.    |
| BG-03 | Reduce time to book.                                        | Median search→confirmed ≤ 5 minutes.                 |
| BG-04 | Create a reliable system of record for reservations.        | 100% of online bookings reconcilable with payments.  |
| BG-05 | Establish a base for later capabilities (refunds, reports). | Architecture and docs support the deferred items.    |

## 9. Project constraints

| ID    | Constraint                                                                                     |
| ----- | ---------------------------------------------------------------------------------------------- |
| C-01  | Fixed stack: Next.js/TS, shadcn/Tailwind, Express/TS, MongoDB, BetterAuth, SSLCOMMERZ, OpenAPI. No ORM. |
| C-02  | Single payment gateway (SSLCOMMERZ); currency BDT; no alternative gateway in MVP.              |
| C-03  | Core inventory invariants are enforced by MongoDB unique keys and multi-document transactions; there is no ORM, so repositories map documents explicitly and versioned scripts create indexes and validators. |
| C-04  | MongoDB runs as a replica set, required for transactions (ADR-0013, re-adopting ADR-0005).       |
| C-05  | MVP excludes customer cancellation/refund, waitlists/RAC and quotas (ADR-0025); adding them later must not require a redesign of the booking model. |
| C-06  | Team size and delivery deadline are not yet stated — required for scope negotiation.            |
| C-07  | Legal/regulatory constraints (passenger data, receipts, taxes) are not yet identified.          |

## 10. Assumptions

- A1. One railway operator, one country, currency BDT, display timezone Asia/Dhaka. **(Q18)**
- A2. Journeys are reserved-seat, intercity-style services with fixed departures.
- A3. Passengers book for themselves and a small number of companions.
- A4. Online payment is the only confirmation path in the MVP (no pay-at-counter).
- A5. Administrators are trusted operator staff, provisioned outside the public sign-up flow.
- A6. The MVP targets web browsers only.

## 11. Ambiguities requiring a decision

| ID  | Ambiguity                                             | Affects                     | Blocks              |
| --- | ----------------------------------------------------- | --------------------------- | ------------------- |
| Q1  | ~~Whole-trip vs segment-based seat sales~~ **Resolved: segment-based (ADR-0002)** | FR-033, FR-045 | Implemented in `04-database-design.md` |
| Q4  | ~~Fare rules~~ **Resolved: stop-pair matrix, through fare, 50% child fare (ADR-0024)** | FR-022, FR-024, FR-047 | Booking, payment |
| Q5  | SSLCOMMERZ integration specifics (IPN, refunds, URLs) | FR-055…FR-063               | Stage 6             |
| Q6  | ~~Auth details~~ **Resolved: verification, sessions, separate identities (ADR-0017); cross-site cookie + CSRF (ADR-0023)** | FR-011, FR-015, FR-002 | Stages 1–2, 7 |
| Q7  | ~~Booking lifecycle~~ **Resolved: 15-min hold, max 6 seats, 30-min sales cutoff, no cancellation/refund/waitlist/RAC/quotas in MVP (ADR-0025)** | FR-043, FR-048, FR-051, FR-062 | Booking, payment |
| Q8  | Recurring schedule vs materialized trips              | FR-023                     | Admin, search       |
| Q9  | ~~PNR format and generation~~ **Resolved: 6-char unambiguous alphabet; name + age only (ADR-0027)** | FR-041, FR-050                     | Booking             |
| Q11 | Admin scope and visibility                            | FR-025, US-11, role matrix  | Stage 3             |
| Q13 | ~~Passenger seat selection vs auto-assignment~~ **Resolved: automatic assignment only (ADR-0026)** | FR-042                     | Booking UX/API      |
| Q14 | ~~Notifications~~ **Resolved: none in the MVP (ADR-0028)**; auth email delivery is Q27 | FR-073                     | Stage 6–7           |
| Q15 | ~~Language/localization~~ **Resolved: English only, i18n-ready (ADR-0029)** | All UI text                 | Stage 7             |
| Q16 | ~~PII, retention, profile, deletion~~ **Resolved: 3-year retention then anonymise; display name editable; no deletion (ADR-0030)** | FR-016, FR-041, FR-074, FR-075, NFR-011 | Booking, privacy    |
| Q17 | Ticket artifact (PDF/QR) and lookup by PNR            | FR-072, US-11               | Post-booking        |
| Q18 | Operator identity/branding, single-tenant confirmation | A1, UI copy                 | Stage 7             |

## 12. Change control

- A requirement is changed by editing this document; a decision that changes scope or shape is
  recorded as an ADR in `docs/adr/` and linked here.
- Requirements without an owner decision stay **(TBC)** and are not implemented.
- Traceability: FR → user story → test. Every MUST requirement needs at least one automated
  test by the end of its stage.
