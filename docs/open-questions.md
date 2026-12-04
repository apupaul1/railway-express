# Open questions

Nothing here may be implemented until decided. Each answer becomes an accepted ADR.

| #   | Question                                                                                     | Blocks    | Notes |
| --- | -------------------------------------------------------------------------------------------- | --------- | ----- |
| Q1  | ~~Seat model: whole-trip vs segment-based resale~~ **Resolved — segment-based (ADR-0002)** | 3, 5 | Implemented in `04-database-design.md` §7 |
| Q2  | Browser → API topology: direct cross-origin calls vs Next.js BFF (ADR-0006)                   | 1, 7      | Decides cookie domain, CSRF, CORS |
| Q3  | OpenAPI authoring: hand-written spec vs generated from request schemas                        | 1         | ADR-0006 superseded; ADR-0008 withdrawn (Zod rejected). Impacts contract tests and drift |
| Q4  | Fare rules: distance/class based? child fares? rounding?                                     | 4, 5, 6   | Amount must be server-authoritative |
| Q5  | SSLCOMMERZ specifics: sandbox credentials, IPN vs redirect validation, refunds, currency      | 6         | Also: which failure/success URLs are allowed |
| Q6  | BetterAuth specifics: Google OAuth credentials, session cookie domain, email verification, role storage | 2, 7 | Roles must not come from client |
| Q7  | Booking lifecycle: hold TTL, max seats per booking, cancellation/refund, waitlist/RAC         | 5, 6      | Partial answers acceptable |
| Q8  | Schedule model: recurring templates vs materialized trips, horizon, overnight trains, timezone | 3, 4      | Service date is Asia/Dhaka |
| Q9  | Passenger data required at booking; PNR format and generation                                | 5         | Affects privacy/PII handling |
| Q10 | Deployment targets: frontend Vercel project, backend host (serverless vs long-running), MongoDB hosting/topology and region | 1, 9 | Separate projects per ADR-0014; backend serverless changes ADR-0009; affects cookie domain, backups and connection limits |
| Q11 | Admin scope: who creates stations/trains/trips/fares; seeded data vs full admin UI           | 3, 7      | Admin UI could be deferred |
| Q12 | Whether `packages/shared` for request/response contracts is justified                        | 1         | Default: no, until duplication is proven |
| Q13 | Seat selection by the passenger vs automatic assignment                                      | 5, 7      | Changes booking payload and UI; see FR-042 |
| Q14 | Are email/SMS notifications part of the MVP? Which provider?                                  | 6, 7      | Affects confirmation UX and dependencies |
| Q15 | Language support: English only, or English + Bangla?                                          | 7         | Affects copy, routing and formatting |
| Q16 | Passenger PII fields, retention period, account deletion, editable profile                    | 2, 5      | Privacy and data model |
| Q17 | Ticket artifact (PDF/QR) and lookup by PNR without signing in                                 | 5, 7      | Post-booking scope and access rules |
| Q18 | Operator identity/branding; confirm single-operator, single-country, BDT                      | 1, 7      | UI copy, receipts, legal text |
| Q19 | Late or duplicate payment capture: auto-refund, manual review, who acts and within what SLA   | 6         | Financial correctness; see D13 |
| Q20 | Repeated stations on a route, overnight runs, service-date semantics                          | 3, 4, 5   | Journey identity; see D14 |
| Q21 | Seat blocking/maintenance, turnaround buffer between adjacent journeys, re-seating policy     | 3, 5      | Availability and allocation; see D15 |
| Q22 | Request idempotency for booking creation (client key, duplicate-submit handling)              | 5         | Prevents duplicate bookings; see D16 |
| Q23 | Expected load: peak concurrent bookings, searches/sec, runs/day, data volume                  | 1, 8      | Sizing and validation of NFR-006/007 |
| Q24 | Admin bootstrap and operational access (seeding, who can grant admin, support tooling)        | 2, 3, 7   | Deployment and security |
| Q25 | Are mixed-class bookings allowed (passengers in different classes on one booking)?            | 4, 5, 7   | Current model assumes one class per booking |
| Q26 | Validation library/approach for external inputs (**Zod is rejected**)                        | 1, 2, 5, 6 | HTTP body/query/params, webhooks and env config; must reject unknown fields and not leak internals |

Referenced from `01-requirements.md`; requirement IDs map to these questions.
