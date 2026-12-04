# 0015. Hand-written boundary validation, no validation library

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q26.
- Date: 2026-12-04
- Related: ADR-0008 (withdrawn), Q6 (env config), NFR-003, engineering rule 4

## Context

Engineering rule 4 requires every external input — HTTP body/query/params, webhooks, env config —
to be validated at the boundary, rejecting unknown fields. Zod was rejected by the user, which
also withdrew ADR-0008 (OpenAPI generated from Zod). Q26 asked how validation should be done
instead. The user chose the "default system": explicit, hand-written validation with no
validation dependency.

## Decision

- **No validation library.** Each boundary owns an explicit TypeScript validator.
- HTTP validators live next to the controller (`*.validator.ts` or inside `*.controller.ts`);
  webhook and other external payload validators live with their adapter. Env config is parsed
  once at boot into a typed config object; `process.env` is never read after boot.
- A validator takes `unknown` and returns a discriminated result:
  `{ ok: true, value: T }` or `{ ok: false, issues: [{ path, message }] }`. It never throws for
  expected bad input and never returns `any`.
- Validators **whitelist known keys** and reject unknown ones; they do not pass the raw object
  through. MongoDB operator keys (`$…`) and dotted paths are rejected.
- Validators normalise/convert once (trim, parse UUID, parse dates, integer money in minor
  units) and hand typed values to the service. They do not apply business rules — those stay in
  `*.service.ts`.
- Failure maps to `400 VALIDATION_FAILED` with `error.details[]`, using only safe messages. Raw
  input values, stack traces and internal field names are never echoed.
- Every validator has unit tests for: valid input, each rejected field, unknown-field rejection,
  and the error shape. No validator is added without tests.

## Consequences

- One less dependency and no schema-library lock-in; the code stays plain TypeScript.
- More boilerplate than a schema DSL, and correctness depends on review plus tests. Accepted.
- OpenAPI is hand-written (ADR-0016), so it cannot be generated from these validators.
- Hand-written validators are the only place clients' data shapes are trusted, so any route that
  skips one is a defect, not a shortcut.

## Rejected alternatives

- **Valibot.** Small and type-safe, but still a dependency and a schema DSL the user did not ask
  for.
- **TypeBox + Ajv.** Two dependencies and JSON-Schema indirection; useful only if OpenAPI
  useful only if OpenAPI generation were adopted; it is not (ADR-0016).
- **Joi / express-validator.** Runtime dependency plus a second type system; express-validator
  also couples validation to Express, which the layering rules avoid.
- **Framework/browser defaults only.** Browser validation is UX, not a security boundary, and
  Express has none built in; this would violate rule 4.
