# Conventions

Status: approved defaults. Deviating requires an ADR.

## Naming

| Thing                | Convention                          | Example                          |
| -------------------- | ----------------------------------- | -------------------------------- |
| Files                | kebab-case, suffix by role          | `create-booking.use-case.ts`     |
| Directories          | kebab-case                          | `seat-reservations/`             |
| Types / classes      | PascalCase, no `I` prefix           | `SeatReservation`                |
| Functions/variables  | camelCase                           | `reserveSeat`                    |
| Constants            | SCREAMING_SNAKE_CASE                | `MAX_SEATS_PER_BOOKING`          |
| Collections (MongoDB)| plural camelCase                     | `seatOccupancies`                |
| Error codes          | SCREAMING_SNAKE_CASE               | `SEAT_UNAVAILABLE`               |

File roles: `*.use-case.ts`, `*.service.ts` (domain logic), `*.repository.ts` (port),
`*.repository.mongo.ts` (adapter), `*.routes.ts`, `*.schema.ts`
(boundary schema, Q26), `*.presenter.ts`, `*.errors.ts`.

## Error envelope

Every non-2xx response:

```json
{
  "error": {
    "code": "SEAT_UNAVAILABLE",
    "message": "Human readable, safe to display",
    "details": [{ "path": "seatIds.0", "message": "Already reserved" }],
    "requestId": "01J..."
  }
}
```

`details` is optional and used for validation issues. `requestId` always present.

Code taxonomy and HTTP mapping:

| Code                 | HTTP | Meaning                                    |
| -------------------- | ---- | ------------------------------------------ |
| `VALIDATION_FAILED`  | 400  | Boundary validation rejection (Q26)        |
| `UNAUTHENTICATED`    | 401  | Missing/invalid session                    |
| `FORBIDDEN`          | 403  | Authenticated but not allowed              |
| `NOT_FOUND`          | 404  | Resource absent or not visible to caller   |
| `CONFLICT`           | 409  | State conflict (duplicate, version)        |
| `SEAT_UNAVAILABLE`   | 409  | Reservation conflict                       |
| `PAYMENT_FAILED`     | 402  | Gateway declined/verification failed       |
| `RATE_LIMITED`       | 429  | Throttled                                  |
| `INTERNAL`           | 500  | Unexpected; log only, no internals leaked  |

Implementation: typed errors thrown from domain/application (`DomainError`,
`ApplicationError` subclasses); a single Express handler maps them. Controllers do not catch.
Do not add a code without updating this table.

## Validation

- Validate at every boundary: HTTP body/query/params, BetterAuth callbacks, SSLCOMMERZ IPN.
  The validator/approach is undecided (Q26); Zod is not used.
- Schemas live in `http/` (or `infrastructure/` for webhooks); domain entities are constructed
  through factories that enforce invariants, not raw spreads.
- Reject unknown fields (strict schemas/objects).
- Mongo operator keys (`$…`) and dotted paths are rejected at the boundary; user input never
  becomes a query operator.
- UUIDs validated at the boundary; converted once. Identifiers are never sequential integers.

## Identity, money, time

- IDs: UUID (v7 preferred), serialized as strings externally.
- Money: integer minor units (`poisha`), never floats. Currency `BDT` unless stated.
- Timestamps: stored UTC, ISO-8601 strings over the wire.
- Service dates: `YYYY-MM-DD` strings; display timezone `Asia/Dhaka`. No local-time math in
  the domain — inject a clock.

## Authorization

- Middleware authenticates and attaches a `Principal` (`{ userId, roles }`).
- Use cases check ownership/roles explicitly and throw `FORBIDDEN` / `NOT_FOUND`.
- Never trust role or price values sent by the client.
- Admin operations are separate use cases, not a boolean flag on passenger flows.

## Persistence

- Repository ports in `application`; MongoDB driver implementations in `infrastructure`.
- Unique indexes express hard invariants where the database can (e.g. idempotency keys,
  gateway transaction ids, the per-segment occupancy key).
- Multi-document invariants use transactions (ADR-0013), with bounded retry on transient errors.
- Read models may query MongoDB directly but stay inside their module.

## Testing

- Unit tests for domain invariants and use-case authorization.
- Integration tests against a real MongoDB replica set for transactions, indexes and
  concurrency (parallel booking attempts must fail exactly one).
- No mocking of the database for concurrency tests.

## Commits and changes

- Imperative, scoped messages, e.g. `api: reject overlapping seat reservations`.
- One stage per change set; update docs and open questions in the same change.
