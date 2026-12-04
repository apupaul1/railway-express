# Architecture

> **Superseded by [`03-architecture.md`](03-architecture.md).** Kept for history; the C4 views,
> module boundaries and auth flow there are authoritative for design discussion.

Status: shape approved. Items marked **TBD** are not decided (see `open-questions.md`).

## Shape

A **modular monolith** API (one Express process, one deployment) with explicit internal
module boundaries, plus a separate Next.js web app. One repository, two deployables.

```
frontend/       Next.js + TypeScript (shadcn/ui, Tailwind)
backend/        Express + TypeScript (modular monolith)
```

There is no shared package. The apps are independent npm projects and deploy separately
(ADR-0010/0014).

## Backend modules

| Module     | Owns                                                    |
| ---------- | ------------------------------------------------------- |
| `auth`     | BetterAuth integration, sessions, principal resolution   |
| `users`    | Passenger profile, roles                                 |
| `catalog`  | Stations, trains, routes, schedules                      |
| `inventory`| Trips, coaches, seats, availability                      |
| `booking`  | Bookings, passengers, seat reservations, PNR             |
| `payment`  | SSLCOMMERZ initiation, IPN/webhook, verification         |
| `admin`    | Operator-only use cases; no separate data ownership       |

Rules:

- A module owns its collections. No cross-module collection access; call the other module's
  public application service.
- Every module uses the four layers from `AGENTS.md`.
- Shared code must be domain-free (ids, clock, money, result, error base) before it is
  extracted.

## Request pipeline

1. `requestContext` middleware: request id, logger, principal (after auth middleware).
2. Router: schema-validated params/query/body (Q26); rejects unknown fields.
3. Use case: authorization + invariants + transaction scope.
4. Presenter: maps domain result to a response DTO. Controllers never return entities.
5. Global error middleware: maps typed domain/application errors to the documented error
   envelope; unknown errors → `INTERNAL` with no internals leaked.

API is versioned under `/api/v1`. Health endpoints are unversioned.

## Data and transactions

MongoDB with a **replica set** (required by rule 6; see ADR-0005). Transactions are opened by
the application layer through a `UnitOfWork` port and used only where an invariant spans
documents:

- seat reservation / booking confirmation
- payment confirmation (idempotent)
- cancellation / release

Single-document writes do not use transactions.

## Cross-cutting

- Config parsed once at boot with the chosen validator (Q26); `process.env` is never read after boot.
- Structured logging (pino) with request id; no secrets, tokens or full PII.
- CORS allowlist, security headers, rate limits on auth and payment initiation.
- Authorization decisions live in use cases, never in the web app.

## Deployment

Two independent deployments plus MongoDB (Atlas). Target platform **TBD** (Q10). Each app has
its own environment configuration; secrets never enter the repo.

## Unresolved here

- Browser → API topology (direct cross-origin vs Next.js BFF) — ADR-0007.
- OpenAPI authoring strategy — Q3 (ADR-0008 withdrawn).
