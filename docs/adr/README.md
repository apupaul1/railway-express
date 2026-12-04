# Architecture Decision Records

One file per decision: `NNNN-short-title.md`.

Format:

```md
# NNNN. Title

- Status: Proposed | Accepted | Superseded by NNNN | Rejected
- Date: YYYY-MM-DD
- Deciders: user / team

## Context
## Options considered
## Decision
## Consequences
## Open follow-ups
```

Rules: do not edit an accepted ADR's decision — supersede it. `Proposed` means the user has
not approved it; it must not appear as an implementation assumption.

| ADR  | Title                                     | Status     |
| ---- | ----------------------------------------- | ---------- |
| 0001 | Modular monolith backend, two deployables | Accepted   |
| 0002 | Seat reservation model                    | Accepted (segment-based) |
| 0003 | Payments via SSLCOMMERZ                   | Accepted   |
| 0004 | Authentication with BetterAuth            | Accepted   |
| 0005 | MongoDB transactions and replica set      | Re-adopted by 0013 |
| 0006 | API topology and OpenAPI strategy         | Superseded by 0007, 0008 |
| 0007 | Browser calls the API directly (no BFF)   | Accepted (user-directed) |
| 0008 | OpenAPI generated from Zod schemas        | Withdrawn (Zod rejected) |
| 0009 | In-process background jobs                | Superseded by 0021 |
| 0010 | No shared package; generated API types    | Accepted (user-directed) |
| 0011 | Module boundaries and communication       | Accepted (user-directed) |
| 0012 | PostgreSQL + Prisma replace MongoDB       | Superseded by 0013 |
| 0013 | MongoDB, native driver, no ORM            | Accepted (user-directed) |
| 0014 | Independent app projects and deployments  | Accepted (user-directed) |
| 0015 | Hand-written validation, no library       | Accepted (user-directed) |
| 0016 | Hand-written OpenAPI document             | Accepted (user-directed) |
| 0017 | BetterAuth policy and separate identities | Accepted (user-directed) |
| 0018 | Flat module layout (routes/controller/service/model) | Accepted (user-directed) |
| 0019 | Admin bootstrap via manual database edit | Accepted (user-directed) |
| 0020 | MVP load and data-volume baseline        | Accepted (user-directed) |
| 0021 | Vercel serverless backend; Cron jobs      | Accepted (user-directed) |
| 0022 | MongoDB Atlas free tier in Mumbai (temporary) | Accepted (user-directed) |
| 0023 | `*.vercel.app` domains; cross-site cookie + mandatory CSRF | Accepted (user-directed) |
| 0024 | Fare policy: stop-pair matrix, 50% child fare      | Accepted (user-directed) |
| 0025 | Booking lifecycle: 15-min hold, 6 seats, no cancellation in MVP | Accepted (user-directed) |
| 0026 | Automatic seat assignment only                      | Accepted (user-directed) |
| 0027 | PNR format and minimum passenger fields             | Accepted (user-directed) |
| 0028 | No customer notifications in the MVP                | Accepted (user-directed) |
| 0029 | English-only interface, i18n-ready                   | Accepted (user-directed) |
| 0030 | PII retention, profile editing, no account deletion | Accepted (user-directed) |
