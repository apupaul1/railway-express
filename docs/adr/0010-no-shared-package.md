# 0010. No shared package; the web consumes generated API types

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q12.
- Date: 2026-12-03

## Context

The repo has two deployables. Sharing domain code or validation schemas looks convenient but couples
their release cycles and can leak server concepts into browser bundles.

## Decision

- `frontend` and `backend` are independent projects (ADR-0014). No `packages/shared` in the MVP.
- The contract between them is HTTP plus the hand-written OpenAPI document (ADR-0016).
- The web app uses types generated from that document; it does not import API schemas.
- Server-only concepts (entities, repositories, policies, fares) never reach the browser.
- A change that breaks the contract is caught at generation/typecheck time in CI, not at runtime.

## Consequences

- Some small duplication (DTO shapes, enums on the client) is accepted.
- Contract changes require regenerating client types; the generation step must be part of the
  build and CI.
- Revisit only if the same non-trivial logic is genuinely needed on both sides — not for
  convenience types.

## Rejected alternatives

- **Shared validation/domain package**: couples deployments, invites server logic into the client, adds
  build plumbing.
