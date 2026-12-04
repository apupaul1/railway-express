# 03. Architecture

Status: **Proposed design.** It assumes ADR-0007 (direct browser→API), ADR-0010 (no shared
package), ADR-0011 (module boundaries) and ADR-0021 (Vercel serverless). ADR-0007/0010/0011/0021
are accepted, and MongoDB is Atlas M0 Mumbai for now (ADR-0022). ADR-0008 (OpenAPI from Zod) is
withdrawn; the OpenAPI document is hand-written
(ADR-0016) and validation is hand-written (ADR-0015).

Scope: design plus the stage 1 backend skeleton. No database collections or migrations yet.
Requirements are in `01-requirements.md`; domain rules in `02-domain-model.md`.

---

## 1. Architectural drivers

| Driver                        | Consequence in this design                                              |
| ----------------------------- | ----------------------------------------------------------------------- |
| No duplicate/overlapping seat sale (NFR-001) | Every claim writes unique `(TrainRun, Seat, segment)` keys in one transaction; availability is never authoritative |
| Business logic independent of HTTP (rule 2) | Four-layer modules; controllers only validate, call, present            |
| Server-side authorization (rule 5) | Every service method receives a `Principal` and checks ownership/role |
| Database transactions (rule 6, ADR-0005/0013) | Short transactions; overlap enforced by a unique key; no gateway calls inside a transaction |
| Modular monolith (ADR-0001)   | One API deployment, seven modules, one-way dependencies                 |
| Two deployables, minimal infra | Next.js + Express + MongoDB only; no queue, cache, or worker             |
| Separate deployments          | Independent npm projects and deployment projects; no root workspace (ADR-0014) |
| OpenAPI required (FR, NFR-014) | Hand-written spec; CI route parity and contract tests catch drift (ADR-0016) |

---

## 2. System context (C4 level 1)

```mermaid
C4Context
    title System context - Railway Ticket Booking

    Person(passenger, "Passenger", "Searches journeys, reserves seats, pays, views bookings")
    Person(admin, "Administrator", "Maintains stations, trains, runs, inventory and fares")

    System(web, "Web App", "Next.js single-page experience for passengers and administrators")
    System(api, "Booking API", "Express modular monolith: auth, catalog, inventory, booking, payment")
    SystemDb(db, "MongoDB", "System of record: inventory, reservations, bookings, payments")
    System_Ext(gw, "SSLCOMMERZ", "Payment gateway and server-to-server notification (IPN)")
    System_Ext(google, "Google Identity", "OAuth 2.0 / OIDC sign-in")

    Rel(passenger, web, "Uses", "HTTPS")
    Rel(admin, web, "Uses", "HTTPS")
    Rel(web, api, "Reads and writes business data", "JSON/HTTPS")
    Rel(api, db, "Reads and writes", "MongoDB wire protocol over TLS")
    Rel(api, gw, "Creates sessions, verifies, refunds", "HTTPS")
    Rel(gw, api, "Sends IPN", "HTTPS callback")
    Rel(api, google, "Authenticates users", "OIDC")
```

Container labels: `web` is the `frontend/` app and `api` is the `backend/` API. These are C4
container names, not directory paths.

External actors not shown: the railway operator's staff who approve fares and cancellations
out of band, and whoever operates deployment. Neither is a system dependency in the MVP.

---

## 3. Containers (C4 level 2)

```mermaid
C4Container
    title Container diagram - Railway Ticket Booking

    Person(passenger, "Passenger", "")
    Person(admin, "Administrator", "")

    Container_Boundary(sys, "Railway Booking System") {
        Container(web, "Web App", "Next.js, TypeScript, shadcn/ui, Tailwind", "Rendering, forms, client state, generated API types")
        Container(api, "API", "Node.js, Express, TypeScript", "Modular monolith: auth, catalog, inventory, booking, payment, admin")
    }

    ContainerDb(db, "MongoDB", "Replica set", "Module-owned collections; transactions and unique occupancy keys for seat claims")
    System_Ext(gw, "SSLCOMMERZ", "Payment gateway")
    System_Ext(google, "Google Identity", "OAuth / OIDC")

    Rel(passenger, web, "Uses", "HTTPS")
    Rel(passenger, api, "Calls directly with session cookie", "JSON/HTTPS")
    Rel(web, api, "SSR/RSC fetch, forwards user cookie", "JSON/HTTPS")
    Rel(admin, web, "Uses admin screens", "HTTPS")
    Rel(api, db, "Reads/writes; transactions", "TLS")
    Rel(api, gw, "Initiate / verify / refund", "HTTPS")
    Rel(gw, api, "IPN callback", "HTTPS")
    Rel(api, google, "OAuth code exchange", "HTTPS")
```

| Container | Technology | Owns                                                    |
| --------- | ---------- | ------------------------------------------------------- |
| Web       | Next.js, TS, shadcn/Tailwind | Presentation, navigation, form state, accessibility |
| API       | Express, TS  | All business rules, validation, authorization, data, integrations |
| MongoDB | Replica set | Persistence, unique occupancy keys and transactional invariants |

Deployment is two services plus a managed database. No API gateway, no message broker, no
cache tier, no separate auth service (ADR-0009, §16).

---

## 4. Frontend / backend responsibilities

| Concern                          | Web (Next.js)                          | API (Express)                                  |
| -------------------------------- | -------------------------------------- | ---------------------------------------------- |
| Rendering, routing, UX           | Owns                                   | None                                           |
| Session cookie transport         | Sends it; forwards it during SSR       | Sets/clears it (BetterAuth)                    |
| Credential handling              | Never sees passwords or tokens         | Owns (BetterAuth)                              |
| Input shape validation           | Client-side feedback only              | **Authoritative** boundary validation (ADR-0015) |
| Authorization                    | Hides disallowed UI                    | **Enforces** on every service operation         |
| Price and totals                 | Displays API values                    | Computes and stores                            |
| Availability                     | Displays API values                    | Computes from reservations                     |
| Seat claims                      | Sends selection / passenger count      | Claims atomically                              |
| Payment                          | Redirects to gateway URL returned by API | Initiates and verifies                       |
| PNR, ticket state                | Displays                               | Generates and owns                             |
| Admin operations                 | Admin screens                          | Admin module + role check                      |

Rules:

1. The web app holds no database credentials, no gateway secrets, no BetterAuth secrets.
2. Next.js server-side calls forward the *user's* cookie. No service token, no privileged
   client, so SSR cannot bypass authorization.
3. If a value affects money, ownership or inventory, the web app only displays or forwards it.
4. Route protection in the web app is a UX shortcut, never a security boundary.

---

## 5. Backend modules

Each module lives under `backend/src/modules/<module>/` as flat `*.routes.ts`,
`*.controller.ts`, `*.service.ts` and `*.model.ts` files (§5.1, ADR-0018).

| Module     | Owns                                                                | Public surface                                                    | Depends on            |
| ---------- | ------------------------------------------------------------------- | ----------------------------------------------------------------- | --------------------- |
| `auth`     | BetterAuth mount, session/token records, OAuth callbacks            | `authenticate(request) → Principal`; auth routes                   | `users`               |
| `users`    | Account profile, role assignment                                    | Profile read/update; role lookup                                  | —                     |
| `catalog`  | Stations, trains, routes (+stops), fare matrix                      | Catalog queries; admin CRUD; fare resolution                      | -                     |
| `inventory`| TrainRuns, coaches, seats, seat blocks, **seat reservations**, availability | Availability query; claim / release / confirm claims; run admin CRUD | `catalog`             |
| `booking`  | Bookings, passengers, PNR, booking state machine                    | Create, confirm, expire, owner reads (cancellation is future)      | `catalog`, `inventory`|
| `payment`  | Payment attempts, refunds, gateway adapter                          | Initiate, verify/IPN, refund; reconciliation queries               | `booking`             |
| `admin`    | No data. Thin composition of admin service methods                  | Admin HTTP routes only                                            | `booking`, `inventory`, `catalog` |

```mermaid
flowchart TD
    admin --> booking
    admin --> inventory
    admin --> catalog
    payment --> booking
    booking --> inventory
    booking --> catalog
    inventory --> catalog
    auth --> users

    kernel["shared kernel<br/>Money, Clock, Ids, Principal, errors"]
    kernel -.used by.-> admin
    kernel -.used by.-> auth
    kernel -.used by.-> booking
    kernel -.used by.-> inventory
```

Rules (ADR-0011):

- Each module owns its collections; no cross-module model/repository access.
- Dependencies are one-way and acyclic. Nothing depends on `admin`.
- Modules expose services and read DTOs, never entities or models.
- `inventory` owns seat reservations because contention is per seat; `booking` owns the
  commercial order and orchestrates state. This matches the separate consistency boundary in
  `02-domain-model.md` §2.
- The shared kernel holds primitives only, never business rules.

### 5.1 File responsibilities per module

| File              | Contains                                                     | May import                        |
| ----------------- | ------------------------------------------------------------ | --------------------------------- |
| `*.routes.ts`     | Express `Router`: paths and middleware wiring only            | controller                        |
| `*.controller.ts` | Boundary validation (ADR-0015), service call, status/presenter | service, validators, presenters   |
| `*.service.ts`    | Business rules, authorization, transaction boundaries, model calls | model, shared, other modules' services |
| `*.model.ts`      | Document/DTO types, MongoDB collection access, indexes         | shared db, `mongodb` driver       |

Dependency direction is `routes → controller → service → model`, with no reverse imports.
Controllers hold no business logic; services import no Express types; models hold no HTTP or
business rules. A "use case" is a service method (ADR-0018).

---

## 6. Communication and transactions

- **Synchronous, in-process only.** A service method (use case) calls another module's public
  service with typed inputs. No event bus, mediator, or broker (ADR-0011).
- **Cross-module invariants use one transaction context.** Booking creation passes the same
  unit-of-work to `inventory.claimSeats(...)` and commits booking + claims together. Participants
  never open nested transactions.
- **No network calls inside a transaction.** Payments are verified before the confirmation
  transaction begins (ADR-0005).
- **Post-commit effects** (audit records, optional email) run after commit and are best-effort.
  Money-affecting facts are persisted as state, never as in-memory events.
- **Reads may compose** across modules in the caller (trip search, admin views) via public read
  services.

---

## 7. Request pipeline

```
requestId + logger
→ security headers (helmet), CORS allowlist, body size limit
→ rate limit (auth, payment initiation)
→ session resolution (auth module) → Principal | anonymous
→ route param/query/body validation (hand-written strict validators, ADR-0015)
→ CSRF check on unsafe methods (ADR-0007)
→ service (authorization + invariants + transaction)
→ presenter (DTO)
→ response
     ↘ any error → single error handler → documented envelope
```

Ordering notes:

- Authentication before validation would leak timing; validation before authentication would
  let anonymous traffic cost DB work. The selected order (auth first for protected routes) is
  applied per router.
- CORS runs before auth so preflight never requires a session.
- 404 for unknown routes and 405 for wrong methods use the same error envelope.

---

## 8. Authentication and authorization

### 8.1 Sign-in paths

| Path            | Flow                                                                                     |
| --------------- | ---------------------------------------------------------------------------------------- |
| Email + password| Web posts to API auth endpoint → BetterAuth creates session → API sets cookie              |
| Google          | Web redirects to API auth endpoint → BetterAuth → Google → callback at API → cookie        |
| Sign-out        | Web calls API sign-out → session revoked → cookie cleared                                  |

Account linking is **disabled** (ADR-0017): the same email may exist as a password account and a
Google account, and they are separate identities. Sign-up always creates a `passenger`.

### 8.2 Request authentication and authorization

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant W as Next.js (SSR)
    participant A as API
    participant BA as BetterAuth
    participant DB as MongoDB

    B->>W: GET /bookings/{id}
    W->>A: GET /api/v1/bookings/{id} (forwards Cookie)
    A->>BA: resolve session
    BA->>DB: lookup session (indexed)
    DB-->>BA: session + userId
    BA-->>A: Principal { userId, roles }
    A->>A: authorize in service (owner OR admin)
    alt allowed
        A-->>W: 200 booking DTO
        W-->>B: rendered booking
    else not allowed
        A-->>W: 403 FORBIDDEN or 404 NOT_FOUND
        W-->>B: error state
    end
```

Rules:

- Middleware authenticates only. **Services authorize** (rule 5): role checks and ownership
  checks are explicit, testable, and colocated with the operation.
- Another user's booking is never disclosed: respond `404` (or `403` consistently) and log the
  attempt without PII.
- There is no global "admin bypass" middleware; admin service operations are distinct operations.
- Client-supplied roles, owners, prices and seat statuses are ignored.
- CSRF: `Origin` validation plus a double-submit token on `POST`/`PUT`/`PATCH`/`DELETE`. The
  deployments are cross-site `*.vercel.app` hostnames, so cookies are `HttpOnly`, `Secure`,
  `SameSite=None` and these CSRF controls are mandatory (ADR-0023).
- Session: 7-day rolling, refreshed after 1 day; email verification is required before booking
  (ADR-0017).

### 8.3 Authorization matrix (reference)

| Operation                       | Anonymous | Passenger        | Administrator |
| ------------------------------- | :-------: | :--------------: | :-----------: |
| Search / availability           | yes       | yes              | yes           |
| Create / pay own booking        | no        | yes              | yes (own)     |
| Read another user's booking     | no        | no               | Q11           |
| Catalog & inventory administration | no     | no               | yes           |
| List all bookings               | no        | no               | Q11           |

---

## 9. Error handling

One error model, one envelope (see `conventions.md`).

| Category            | Source                              | HTTP | Log level | Client sees              |
| ------------------- | ----------------------------------- | ---- | --------- | ------------------------ |
| Validation          | Boundary validation (ADR-0015)      | 400  | info      | `VALIDATION_FAILED` + details |
| Authentication      | Session missing/invalid             | 401  | info      | generic message          |
| Authorization       | Use-case policy                     | 403  | warn      | generic message          |
| Email unverified    | Booking/seat-hold policy            | 403  | info      | `EMAIL_NOT_VERIFIED`     |
| Not found / hidden  | Repository or ownership check       | 404  | info      | generic message          |
| State conflict      | Booking/payment invariants          | 409  | info      | `CONFLICT` / `SEAT_UNAVAILABLE` |
| Payment failure     | Gateway/verification                | 402  | warn      | `PAYMENT_FAILED`         |
| Rate limit          | Throttle middleware                 | 429  | warn      | `RATE_LIMITED`           |
| Unknown / programmer| Anything else                       | 500  | error     | `INTERNAL` + requestId   |
| Dependency down     | MongoDB/gateway unavailable         | 503  | error     | `INTERNAL` (retryable UX) |

Rules:

- Typed domain/service errors are mapped in exactly one place; controllers never catch.
- Unknown errors are never rethrown to the client; stack traces, driver messages and gateway
  payloads stay in logs.
- Validation details are field-level and safe to display; they never echo secrets.
- Every error response includes `requestId`; a user can quote it to support.
- A failed payment is not `INTERNAL`; an *unknown* payment outcome is not `PAYMENT_FAILED` —
  it stays pending for reconciliation (PAY rules).

---

## 10. Logging and audit

**Operational logs** (pino, JSON to stdout):

| Field                        | Notes                                        |
| ---------------------------- | -------------------------------------------- |
| `requestId`, `traceId`       | Generated at the edge; echoed to the client  |
| `method`, `route`, `status`, `durationMs` | Route template, not raw URL with PII |
| `userId`                     | Identifier only, never email/phone           |
| `bookingId`, `paymentId`, `pnr` | Business correlation, no passenger names  |
| `errorCode`, `errorClass`    | For aggregation                              |

Redaction: authorization headers, cookies, passwords, gateway credentials, passenger PII, full
gateway payloads.

**Audit trail** (persisted, queryable — NFR-010): append-only records for booking state changes,
payment verification, refund transitions and admin actions, with actor id, timestamp, previous
and next state. This is business data, not log output, and is what reconciliation uses.

**Event correlation:** the internal `paymentId` is the correlation key across initiation,
IPN and verification, because the gateway does not propagate our request id.

No log-based alerting stack is in scope; failures surface through error rate and the
reconciliation job.

---

## 11. External integrations

### 11.1 SSLCOMMERZ

```mermaid
sequenceDiagram
    autonumber
    participant U as Passenger
    participant A as API
    participant GW as SSLCOMMERZ
    participant DB as MongoDB

    U->>A: POST /bookings/{id}/payments
    A->>A: authorize owner, state, amount
    A->>GW: create payment session (amount, txn ref, callback URLs)
    GW-->>A: gateway URL
    A->>DB: persist payment (initiated, correlation id)
    A-->>U: redirect URL
    U->>GW: pay
    GW->>A: IPN (server-to-server)
    A->>GW: verify transaction (server-side)
    GW-->>A: verified result
    A->>DB: transaction: payment succeeded + booking confirmed (idempotent)
    A-->>GW: 200 OK
    U->>A: GET /bookings/{id}
    A-->>U: confirmed booking + PNR
```

Controls: amount compared server-side; verification required (never trust the redirect);
idempotent by gateway transaction id; retries with bounded backoff for verification; timeouts
without holding a transaction; unknown outcomes go to reconciliation via Cron (ADR-0021);
payment-anomaly refunds are tracked separately and never block seat release. Customer-initiated
refunds are out of the MVP (ADR-0025).

### 11.2 Google / BetterAuth

OAuth is delegated to BetterAuth inside the API. Redirect URIs are environment-specific and
allow-listed; client secret lives only in the API environment. No tokens are exposed to the web
app.

### 11.3 MongoDB

One logical database, collections owned by module. Transaction scope is short and explicit.
The declarative guarantee is the per-segment occupancy key (`04-database-design.md` §3.7): a
journey claims one document per seat and segment, and the `_id` rejects any second active claim.
Unique partial indexes cover PNR, gateway transaction id and one successful payment per booking.
MongoDB runs as a replica set (ADR-0005/0013) so multi-document transactions exist everywhere.
Collections are created with `$jsonSchema` validators, and indexes/validators are applied by
reviewed, versioned migration scripts; there is no schema auto-sync.

### 11.4 Notifications

Out of the MVP (ADR-0028): no booking or payment email/SMS, and no mailer in the booking or
payment path. The confirmation is in-app only. BetterAuth's own verification/password-reset email
delivery is a separate, still-open dependency (Q27) confined to the auth module.

---

## 12. Security

| Threat                          | Control                                                                 |
| ------------------------------- | ----------------------------------------------------------------------- |
| IDOR / cross-user access        | Ownership check in every booking service method; tests for `403`/`404`   |
| Privilege escalation            | Roles server-side only; admin service methods separate; no client role input |
| CSRF                            | Same-site cookie + `Origin` check + double-submit token (ADR-0007)       |
| XSS                             | React escaping; no raw HTML injection; CSP headers                       |
| Injection                       | Strict boundary validation + driver query documents; `$`-prefixed keys and dotted paths rejected from input; no string-built filters |
| Payment tampering / replay      | Server amount, gateway verification, idempotency, unique txn id          |
| Brute force / enumeration       | Rate limits on auth and payment; neutral registration/login responses    |
| Secret leakage                  | Env-only secrets, validated at boot, never logged, never in repo         |
| Sensitive error leakage         | Single error handler; internals logged, not returned                     |
| PII exposure                    | Minimal fields (name + age), redacted logs, 3-year retention then anonymisation (ADR-0030) |
| Transport                       | TLS everywhere; secure cookies; DB network restricted to the API         |
| Admin bootstrap                 | Manual `userRoles` insert by an operator (ADR-0019)                     |
| Dependency risk                 | Lockfile, audit in CI, minimal dependency policy (rule 10)               |

---

## 13. Scalability, performance, resilience

**Scale model**

- The API is stateless (sessions in MongoDB); scale horizontally behind a load balancer.
- The database is the shared resource; transactions are short and indexed.
- Web is stateless and cacheable at the CDN for static assets.

**Hot path:** one seat on one run. This is intentionally serialized. Design responses:

- Claim only the requested seats; no run-wide locks.
- Deterministic seat ordering and bounded retries to avoid deadlocks.
- Availability reads use indexes and never lock.
- Never cache availability as authoritative; any cache is short-lived and revalidated at claim.

**Failure behavior**

| Failure                | Behavior                                                              |
| ---------------------- | --------------------------------------------------------------------- |
| Gateway down           | Booking stays `pendingPayment`; retry or expire; no phantom confirmation |
| Gateway slow/timeout   | Unknown outcome → reconciliation job; never assume failure            |
| MongoDB unavailable    | 503; no partial claims (transaction aborts)                            |
| Scheduler lease lost   | Another instance resumes idempotent jobs                              |
| Duplicate IPN          | Idempotent no-op                                                      |

**Load baseline (ADR-0020):** ~100 concurrent users, ~10 searches/sec peak, ~20 runs/day,
~100k bookings/year, under ~5 GB operational data in year one. NFR-006/007 are validated against
this baseline; if a dimension is exceeded for a sustained period, revisit sizing.

**Deliberately not done:** read replicas, caching layer, sharding, CQRS read models. Revisit
only with measured need.

---

## 14. Deployment

```
        ┌────────────┐        ┌──────────────┐
Browser │  web (SSR) │───────▶│   api        │──▶ MongoDB (replica set)
        └────────────┘        └──────┬───────┘
             │ direct calls           │
             └────────────────────────┘
                                     ├──▶ SSLCOMMERZ (HTTPS + IPN)
                                     └──▶ Google OIDC
```

| Concern            | Decision                                                                    |
| ------------------ | --------------------------------------------------------------------------- |
| Environments       | `dev`, `staging`, `production`, separate databases and gateway credentials   |
| Config             | Per-app env vars, validated at boot (hand-written, ADR-0015), fail fast    |
| Secrets            | Platform secret store; never in repo; not shared between web and API         |
| Cookies            | `SameSite=None; Secure`, host-only on the API `*.vercel.app` host; CSRF mandatory (ADR-0023) |
| CORS               | Exactly one web origin per environment                                       |
| Health             | `/health/live` and `/health/ready` (DB check)                                |
| Jobs               | Vercel Cron → authenticated internal endpoint; idempotent (ADR-0021)         |
| Indexes/migrations | Explicit release step; no destructive auto-migration                        |
| Logs               | stdout → platform log drain                                                 |
| Shutdown           | No long-lived process; every write path idempotent (ADR-0021)                |
| Repo/workspaces    | Independent npm projects; no root workspace or shared package (ADR-0010/0014) |
| Platform           | Two Vercel projects (`bom1`) + Atlas M0 Mumbai; upgrade before payments (ADR-0022) |

No Kubernetes, no service mesh, no API gateway.

---

## 15. What this design deliberately rejects

- Microservices, per-module databases, distributed transactions.
- Message broker / event sourcing / CQRS.
- Redis or any cache tier.
- Separate auth service or Next.js BFF.
- GraphQL.
- Shared code package between web and API (ADR-0010).
- Client-side authorization or client-computed prices.

---

## 16. Decisions recorded

| ADR  | Decision                                        | Status      |
| ---- | ----------------------------------------------- | ----------- |
| 0001 | Modular monolith, two deployables               | Accepted    |
| 0002 | Seat reservation model                          | Accepted (segment-based) |
| 0003 | Payments via SSLCOMMERZ                         | Accepted    |
| 0004 | Authentication with BetterAuth                  | Accepted    |
| 0005 | MongoDB transactions, replica set               | Re-adopted by 0013 |
| 0007 | Browser → API directly, cookie auth + CSRF      | Accepted (user-directed) |
| 0008 | OpenAPI generated from Zod                      | Withdrawn (Zod rejected) |
| 0009 | In-process background jobs, no queue            | Superseded by 0021 |
| 0010 | No shared package; generated API types          | Accepted (user-directed) |
| 0011 | Module boundaries and communication             | Accepted (user-directed) |
| 0012 | PostgreSQL + Prisma replace MongoDB             | Superseded by 0013 |
| 0013 | MongoDB, native driver, no ORM                  | Accepted (user-directed) |
| 0014 | Independent app projects and deployments        | Accepted (user-directed) |
| 0015 | Hand-written validation, no library              | Accepted (user-directed) |
| 0016 | Hand-written OpenAPI document                    | Accepted (user-directed) |
| 0017 | BetterAuth policy and separate identities        | Accepted (user-directed) |
| 0018 | Flat module layout (routes/controller/service/model) | Accepted (user-directed) |
| 0019 | Admin bootstrap via manual database edit            | Accepted (user-directed) |
| 0020 | MVP load and data-volume baseline                    | Accepted (user-directed) |
| 0021 | Vercel serverless backend; Cron jobs                 | Accepted (user-directed) |
| 0022 | MongoDB Atlas free tier in Mumbai (temporary)        | Accepted (user-directed) |
| 0023 | `*.vercel.app` domains; cross-site cookie + CSRF      | Accepted (user-directed) |
| 0024 | Fare policy: stop-pair matrix, 50% child fare        | Accepted (user-directed) |
| 0025 | Booking lifecycle: 15-min hold, 6 seats, no cancellation in MVP | Accepted (user-directed) |
| 0026 | Automatic seat assignment only                       | Accepted (user-directed) |
| 0027 | PNR format and minimum passenger fields               | Accepted (user-directed) |
| 0028 | No customer notifications in the MVP                  | Accepted (user-directed) |
| 0029 | English-only interface, i18n-ready                     | Accepted (user-directed) |
| 0030 | PII retention, profile editing, no account deletion   | Accepted (user-directed) |

---

## 17. Open questions affecting this architecture

| Q    | Question                                                      | Affects                          |
| ---- | ------------------------------------------------------------- | -------------------------------- |
| Q1   | ~~Seat model~~ Resolved: segment-based (ADR-0002)             | `04-database-design.md` §7        |
| Q6   | ~~Session, linking, verification, cookie~~ Resolved (ADR-0017/0023) | Auth flow |
| Q10  | ~~Deployment~~ Resolved: Vercel serverless + Atlas M0 Mumbai + `*.vercel.app` domains (ADR-0021/0022/0023) | None |
| Q11  | Admin visibility and operational scope                        | `admin` module surface           |
| Q14  | ~~Notifications~~ Resolved: none in the MVP (ADR-0028); auth email delivery is Q27 | Auth module only |
| Q16  | ~~Passenger PII~~ Resolved: 3-year retention then anonymise; display name editable; no deletion (ADR-0030) | Logging redaction, data model     |
| Q19  | Late/duplicate payment handling and SLA                       | Reconciliation job, `paymentReview` |
| Q23  | ~~Expected load~~ Resolved: small launch baseline (ADR-0020) | Sizing, NFR validation            |
| Q24  | ~~Admin bootstrap~~ Resolved: manual `userRoles` insert (ADR-0019) | Deployment/seeding               |
