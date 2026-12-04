# backend

Status: **Stage 1 in progress.** A bootstrap scaffold exists (Express, TypeScript, MongoDB
driver) and follows the flat module layout (ADR-0018). Env validation, the error envelope,
request context, health checks, the DB connection, the OpenAPI route and tests are still to be
added.

Express + TypeScript API for the Railway Ticket Booking System: a modular monolith that serves
the Next.js web app in `../frontend`.

## Stack

| Concern      | Choice                                                         |
| ------------ | -------------------------------------------------------------- |
| Runtime      | Node.js 22, Express, TypeScript (strict)                       |
| Database     | MongoDB via the official `mongodb` driver — **no ORM/Prisma**  |
| Auth         | BetterAuth (email + password, Google)                          |
| Payments     | SSLCOMMERZ                                                     |
| Validation   | Hand-written validators — no library (ADR-0015)                |
| API contract | OpenAPI                                                        |

MongoDB must run as a replica set; multi-document transactions and the per-segment seat key
depend on it (`docs/04-database-design.md`, ADR-0005/0013).

This is an **independent npm project** with its own `package.json`, lockfile, tsconfig and
deployment. Install with `npm install` inside this directory.

## Deployment

Deployed as its own Vercel project with `backend/` as the Root Directory (ADR-0021), independent
of `frontend/`. A thin serverless entry exports the Express app; there is no `app.listen` in
production. MongoDB is Atlas M0 in Mumbai for now (ADR-0022), with a paid tier required before
payments go live. The web app runs on a separate `*.vercel.app` hostname, so the two deployments
are cross-site: the session cookie is `SameSite=None; Secure` and CSRF protection is mandatory
(ADR-0023). Periodic work (hold sweep, reconciliation) runs as an authenticated Vercel Cron
endpoint, not an in-process scheduler.

## Planned layout

Target layout (stage 1; currently only a flat `users` module exists):

```
backend/
  src/
    modules/
      auth/           flat files: *.routes.ts, *.controller.ts, *.service.ts, *.model.ts
      users/
      catalog/
      inventory/
      booking/
      payment/
      admin/
    shared/           config (hand-written env validation, ADR-0015), errors, request context, db session/unit of work
    app.ts            Express app assembly, no listen
    server.ts         process entry: env validation, connect, listen
  migrations/         versioned index/validator scripts (stage 1+)
  test/               unit + integration (real replica set)
  openapi/            openapi.yaml — hand-written source of truth, served read-only
```

Dependency rule: inward only. `domain/` imports nothing from Express, the MongoDB driver,
hand-written boundary validators or Node I/O; controllers validate, call a use case and map the
result. See `AGENTS.md` and `docs/03-architecture.md` §5.

## Still to add in stage 1

- Env validation, error envelope, request context, health checks, DB connection.
- OpenAPI route and the hand-written spec inside `openapi/`.
- Test harness and the sample module's unit + integration tests.
- Collections, indexes, validators or migrations only when their stage begins.
