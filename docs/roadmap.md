# Roadmap

Status: **proposed**, not approved. Stages are sequential; do not start a stage before the
previous one's exit criteria are met and the stage is requested. ADR-0002 (seat model) may
reorder stages 3–5. Stage 0 docs are still pending approval; stage 1 has been requested and is
in progress in `backend/`.

| # | Stage                              | Goal                                                                 | Exit criteria                                                        |
| - | ---------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 0 | Foundation                         | AGENTS.md, docs, independent `frontend/` + `backend/` roots            | Docs reviewed; open questions acknowledged                           |
| 1 | API skeleton & cross-cutting       | `backend/` (independent npm project): bootstrap, env validation (hand-written, ADR-0015), error envelope, request context, health, test harness, OpenAPI skeleton, Vercel serverless entry | Boots locally and exports a Vercel handler; `/health`; one sample module with unit + integration tests; OpenAPI served; startup fails on bad env |
| 2 | Auth & users                       | BetterAuth (email+password, Google), session resolution, roles, authorization helper | Register/login/logout via API; passenger vs admin enforced by test |
| 3 | Catalog & inventory                | Stations, trains, routes, schedules, trips, coaches, seats + admin creation | Admin can create a trip with seats; queries return consistent inventory |
| 4 | Search & availability              | Trip search by stop pair/date; availability per class                 | Availability matches reservations; no client-trusted counts          |
| 5 | Booking & reservation integrity    | Holds, expiry, PNR, transactions + unique per-segment seat keys | Concurrency test: N parallel attempts for one seat → exactly 1 succeeds; expired holds release |
| 6 | Payments (SSLCOMMERZ)              | Initiation, IPN/webhook verification, idempotent confirmation, failure paths | Confirmation only after server verification; replaying IPN is a no-op; amount tampering rejected |
| 7 | Web app                            | `frontend/` (independent npm project + Vercel project): Next.js + shadcn: auth, search, seat select, booking, payment redirect (`06-ui-ux.md`) | End-to-end booking on sandbox; no authorization logic in the web app |
| 8 | Hardening                          | CI, coverage of invariants, security review, observability, load check | CI green; concurrency + authz suites required; secrets/config reviewed |

Deferred/unknown: cancellation, refunds, waitlist/RAC, quotas, reporting.
