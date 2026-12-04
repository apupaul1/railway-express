# 0006. API topology and OpenAPI strategy

- Status: **Superseded by ADR-0007 (topology) and ADR-0008 (OpenAPI).** Kept for history.
- Date: 2026-12-03

## Context

Two deployables exist (ADR-0001). Two questions are coupled because both affect cookies, CORS
and contract ownership:

1. Does the browser call the Express API directly, or does Next.js proxy (BFF)?
2. Is the OpenAPI document hand-written, or generated from the Zod schemas?

## Option 1 — direct cross-origin

Browser → API with `credentials: include`. Requires CORS allowlist, `SameSite=None; Secure`
cookies (or bearer tokens), CSRF protection for cookie auth, and a public API origin.
Fewer hops; the API contract is exactly what the browser uses.

## Option 2 — Next.js BFF

Browser → Next.js server → API. Session cookies stay first-party; the API can be private.
Adds a second contract to maintain and risks duplicating authorization logic in the web app
(the API must still enforce everything).

## OpenAPI options

- **Hand-written spec** checked into `apps/api/openapi/`: full control, can drift.
- **Generated from Zod** (e.g. one schema per route): single source of truth, tighter
  coupling of validation and docs, extra tooling.

## Decision

TBD (Q2, Q3). Do not build CORS, cookie config or the spec pipeline before this is accepted.

## Recommendation (for discussion, not a decision)

Direct cross-origin API with cookie auth + CSRF protection, and OpenAPI generated from Zod so
validation and documentation cannot diverge.
