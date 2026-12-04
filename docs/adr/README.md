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
| 0007 | Browser calls the API directly (no BFF)   | **Proposed** |
| 0008 | OpenAPI generated from Zod schemas        | Withdrawn (Zod rejected) |
| 0009 | In-process background jobs                | **Proposed** |
| 0010 | No shared package; generated API types    | **Proposed** |
| 0011 | Module boundaries and communication       | **Proposed** |
| 0012 | PostgreSQL + Prisma replace MongoDB       | Superseded by 0013 |
| 0013 | MongoDB, native driver, no ORM            | Accepted (user-directed) |
| 0014 | Independent app projects and deployments  | Accepted (user-directed) |
