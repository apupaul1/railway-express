# Open questions

Nothing here may be implemented until decided. Each answer becomes an accepted ADR.

| #   | Question                                                                                     | Blocks    | Notes |
| --- | -------------------------------------------------------------------------------------------- | --------- | ----- |
| Q1  | ~~Seat model: whole-trip vs segment-based resale~~ **Resolved — segment-based (ADR-0002)** | 3, 5 | Implemented in `04-database-design.md` §7 |
| Q2  | ~~Browser → API topology~~ **Resolved — direct browser→API, cookie auth + CSRF (ADR-0007)**   | 1, 7      | Accepted 2026-12-04 |
| Q3  | ~~OpenAPI authoring~~ **Resolved — hand-written YAML spec, CI route parity (ADR-0016)**     | 1         | ADR-0008 withdrawn; spec is the single source of truth |
| Q4  | ~~Fare rules~~ **Resolved — stop-pair matrix, through fare, child 3–11 at 50% rounded to whole taka (ADR-0024)** | 4, 5, 6   | Amount is server-authoritative and snapshotted |
| Q5  | SSLCOMMERZ specifics: sandbox credentials, IPN vs redirect validation, refunds, currency      | 6         | Deferred 2026-12-04; customer refunds already out of MVP (ADR-0025) |
| Q6  | ~~BetterAuth specifics~~ **Resolved — both methods, verify before booking, separate identities (ADR-0017); cross-site cookie (ADR-0023)** | 2, 7 | Roles server-side |
| Q7  | ~~Booking lifecycle~~ **Resolved — 15-min hold, max 6 seats, 30-min cutoff, no cancellation/refund/waitlist/RAC/quotas in MVP (ADR-0025)** | 5, 6 | Payment-anomaly refunds remain D13/Q19 |
| Q8  | Schedule model: recurring templates vs materialized trips, horizon, overnight trains, timezone | 3, 4      | Service date is Asia/Dhaka; deferred 2026-12-04 |
| Q9  | ~~Passenger data and PNR~~ **Resolved — 6-char unambiguous PNR issued on confirmation; name + age (3–120) only (ADR-0027)** | 5         | PII surface reduced; retention still Q16 |
| Q10 | ~~Deployment targets~~ **Resolved: Vercel serverless (ADR-0021), Atlas M0 Mumbai (ADR-0022), `*.vercel.app` domains with `SameSite=None` + CSRF (ADR-0023)** | 1, 9 | Upgrade Atlas before payments; test third-party-cookie blocking |
| Q11 | Admin scope: who creates stations/trains/trips/fares; seeded data vs full admin UI           | 3, 7      | Deferred 2026-12-04; does not block the catalog data model |
| Q12 | ~~Whether `packages/shared` for request/response contracts is justified~~ **Resolved — no shared package (ADR-0010)** | 1 | Frontend types generated from the OpenAPI contract |
| Q13 | ~~Seat selection~~ **Resolved — automatic assignment only; no seat map or seat ids in the request (ADR-0026)** | 5, 7      | Server assigns, preferring one coach |
| Q14 | ~~Notifications~~ **Resolved: no booking/payment notifications in the MVP (ADR-0028)**; auth email delivery is Q27 | 6, 7      | Confirmation is in-app only |
| Q15 | ~~Language support~~ **Resolved — English only, copy externalised, i18n-ready (ADR-0029)** | 7         | No Bangla at launch; one name per catalog entity |
| Q16 | ~~PII, retention, profile, deletion~~ **Resolved — name+age kept 3 years then anonymised; expired holds purged at 90 days; display name editable; no account deletion (ADR-0030)** | 2, 5      | Email change needs Q27 |
| Q17 | Ticket artifact (PDF/QR) and lookup by PNR without signing in                                 | 5, 7      | Post-booking scope and access rules |
| Q18 | Operator identity/branding; confirm single-operator, single-country, BDT                      | 1, 7      | UI copy, receipts, legal text |
| Q19 | Late or duplicate payment capture: auto-refund, manual review, who acts and within what SLA   | 6         | Financial correctness; see D13 |
| Q20 | Repeated stations on a route, overnight runs, service-date semantics                          | 3, 4, 5   | Journey identity; see D14 |
| Q21 | Seat blocking/maintenance, turnaround buffer between adjacent journeys, re-seating policy     | 3, 5      | Availability and allocation; see D15 |
| Q22 | Request idempotency for booking creation (client key, duplicate-submit handling)              | 5         | Deferred 2026-12-04; see D16 |
| Q23 | ~~Expected load~~ **Resolved — small launch baseline (ADR-0020)** | 1, 8 | ~100 concurrent, ~10 searches/sec, ~20 runs/day, ~100k bookings/year, <5 GB |
| Q24 | ~~Admin bootstrap and operational access~~ **Resolved — manual `userRoles` insert by an operator (ADR-0019)** | 2, 3, 7 | No role API, seed or admin UI |
| Q25 | Are mixed-class bookings allowed (passengers in different classes on one booking)?            | 4, 5, 7   | Current model assumes one class per booking |
| Q26 | ~~Validation library/approach~~ **Resolved — hand-written validators, no library (ADR-0015)** | 1, 2, 5, 6 | Unknown fields rejected; safe `details`; validators unit-tested |
| Q27 | Auth email delivery for BetterAuth verification and password reset (provider vs SMTP vs manual) | 2 | Required by ADR-0017 before booking; no booking notifications (ADR-0028) |

Referenced from `01-requirements.md`; requirement IDs map to these questions.
