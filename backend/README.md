# backend

Status: **Stage 0 placeholder.** No application code, package manifest, collection or migration
exists yet. Work starts here only when stage 1 is requested (`docs/roadmap.md`).

Express + TypeScript API for the Railway Ticket Booking System: a modular monolith that serves
the Next.js web app in `../frontend`.

## Stack

| Concern      | Choice                                                         |
| ------------ | -------------------------------------------------------------- |
| Runtime      | Node.js 22, Express, TypeScript (strict)                       |
| Database     | MongoDB via the official `mongodb` driver — **no ORM/Prisma**  |
| Auth         | BetterAuth (email + password, Google)                          |
| Payments     | SSLCOMMERZ                                                     |
| Validation   | Undecided — **Zod is not used**; see Q26                       |
| API contract | OpenAPI                                                        |

MongoDB must run as a replica set; multi-document transactions and the per-segment seat key
depend on it (`docs/04-database-design.md`, ADR-0005/0013).

This is an **independent npm project** with its own `package.json`, lockfile, tsconfig and
deployment. Install with `npm install` inside this directory.

## Deployment

Deployed as its own project, independent of `frontend/`. The backend host is undecided (Q10):
a long-running Node host keeps ADR-0009 (in-process jobs); Vercel serverless would move the
hold sweeper to Cron/external and require revisiting that ADR.

## Planned layout

Introduced in stage 1, not present yet:

```
backend/
  src/
    modules/
      auth/           domain/ application/ infrastructure/ http/
      users/
      catalog/
      inventory/
      booking/
      payment/
      admin/
    shared/           config (env validation per Q26), errors, request context, db session/unit of work
    app.ts            Express app assembly, no listen
    server.ts         process entry: env validation, connect, listen
  migrations/         versioned index/validator scripts (stage 1+)
  test/               unit + integration (real replica set)
  openapi/            served contract
```

Dependency rule: inward only. `domain/` imports nothing from Express, the MongoDB driver, any
validation library or Node I/O; controllers validate, call a use case and map the result. See
`AGENTS.md` and `docs/03-architecture.md` §5.

## Do not add yet

- `package.json`, dependencies, build tooling — stage 1.
- Collections, indexes, validators or migrations — stage 1 onward.
- Any behaviour that belongs to a later stage (`docs/roadmap.md`).
