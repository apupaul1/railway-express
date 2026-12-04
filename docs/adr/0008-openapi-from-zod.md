# 0008. OpenAPI generated from Zod schemas

- Status: **Withdrawn — 2026-12-03.** Zod is not used (user-directed), so this decision cannot be
  implemented. OpenAPI authoring is reopened under Q3; no generator is chosen.
- Date: 2026-12-03

> Withdrawn: the decision below depended on Zod. It is kept for history; do not implement it.

## Context

NFR-014 requires that the OpenAPI document and runtime validation cannot diverge. Every external
input is already validated with Zod (rule 4).

## Decision

- The Zod schemas used for request/response validation are the single source of truth.
- An OpenAPI 3.1 document is generated from them at build time and served as static JSON from
  the API; it is not hand-maintained.
- CI fails if generation fails or if routing metadata is missing for an endpoint.
- The web app consumes types generated from the published document. No runtime code is shared
  between apps (ADR-0010).
- Any schema change that alters the contract is visible in the generated diff and reviewed.

## Consequences

- Generator limitations constrain schema style (prefer plain, composable Zod objects; avoid
  exotic transforms at the boundary).
- Descriptive metadata (summary, examples, status codes) must be declared alongside routes.
- The published document is versioned with the API (`/api/v1`).

## Rejected alternatives

- **Hand-written YAML**: drifts from validation; two edits per change.
- **Contract-first YAML + separate validators**: duplicated definitions and tooling.

## Open follow-ups

- Tooling choice (generator library) is a Stage 1 decision; no dependency is added by this ADR.
