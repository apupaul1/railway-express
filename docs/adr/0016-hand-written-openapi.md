# 0016. Hand-written OpenAPI document as the contract source of truth

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q3.
- Date: 2026-12-04
- Related: ADR-0006 (superseded), ADR-0008 (withdrawn), ADR-0010 (generated client types),
  ADR-0014 (independent deployments), ADR-0015 (hand-written validation), NFR-014

## Context

ADR-0006 required an OpenAPI document but left authoring open. ADR-0008 (generate it from Zod
schemas) was withdrawn when Zod was rejected, and ADR-0015 chose hand-written validators with no
schema library. NFR-014 still requires an OpenAPI description of every public endpoint, checked
in CI, that cannot diverge from what the API actually validates.

## Decision

- The OpenAPI 3.1 document is **hand-written** and is the single source of truth for the HTTP
  contract. Nothing generates it.
- During design it lives at `docs/05-api-specification.yaml`. When stage 1 starts it becomes
  `backend/openapi/openapi.yaml`, inside the backend deployment root (ADR-0014); the docs copy
  is then replaced by a pointer, not kept as a second copy.
- The running API serves that checked-in file read-only (for example at `/openapi.json` after
  YAML→JSON conversion at build or boot). It never synthesises the document from route code.
- CI must:
  1. validate the document as OpenAPI 3.1 and fail on errors;
  2. run a **route parity test** that enumerates the registered Express routes and fails when a
     route is missing from the spec or the spec declares a route that is not registered;
  3. run contract tests for representative success and `VALIDATION_FAILED` cases, so documented
     request/response shapes match the hand-written validators.
- Frontend types are generated from this document (ADR-0010). The generated output is not
  hand-edited.
- Any change to the HTTP surface updates the spec in the same change (definition of done).

## Consequences

- The contract is reviewable as a diff and needs no generator, annotations or build plugin.
- Drift is caught by CI and contract tests, not by the type system; the parity test is therefore
  mandatory, not optional.
- Hand-written validators (ADR-0015) and the spec are maintained separately. They must agree;
  tests enforce the parts that matter and review covers the rest.
- The spec moves into `backend/` at stage 1 so the backend deployment is self-contained.

## Rejected alternatives

- **Generate from hand-written validators.** Would require designing and maintaining a custom
  emitter and making validator metadata load-bearing.
- **Generate from TypeScript types.** Adds a codegen dependency, constrains type style, and can
  describe shapes that runtime validation does not actually enforce.
- **Spec-first route/controller stubs.** Adds codegen and a build step, and the generated stubs
  still need hand-written validation.
- **Keep a second copy in `docs/` after stage 1.** Two sources drift; the docs copy becomes a
  pointer instead.
