# 0018. Flat module layout: routes, controller, service, model

- Status: **Accepted — user-directed 2026-12-04.** Replaces the four-layer internal structure;
  ADR-0011's module boundaries are unaffected.
- Date: 2026-12-04
- Related: ADR-0001 (modular monolith), ADR-0011 (module boundaries), ADR-0015 (validation),
  ADR-0017 (auth policy)

## Context

`AGENTS.md` and `03-architecture.md` prescribed four layers per module
(`domain/`, `application/`, `infrastructure/`, `http/`). The committed backend scaffold uses a
flatter layout: `users.routes.ts`, `users.controller.ts`, `users.service.ts`, `users.model.ts`.
The user chose to keep that code layout rather than refactor to four layers. The layering rules
must therefore describe the code that will actually be maintained, while keeping the engineering
rules (HTTP-independent business logic, server-side authorization, transactions) intact.

## Decision

Each module lives under `backend/src/modules/<module>/` as flat, role-suffixed files:

| File                | Responsibility                                                                 | May import                          |
| ------------------- | ------------------------------------------------------------------------------ | ----------------------------------- |
| `*.routes.ts`       | Express `Router`: paths and middleware wiring only                             | controller                          |
| `*.controller.ts`   | HTTP boundary: validate input (ADR-0015), call the service, map status/response | service, validators, presenters     |
| `*.service.ts`      | Business rules, authorization, transaction boundaries; calls models and other modules' services | model, shared, other modules' services |
| `*.model.ts`        | Document/DTO types plus MongoDB collection access (queries, indexes)            | shared db, official `mongodb` driver |

Optional files in the same module: `*.validator.ts` (hand-written boundary validators),
`*.presenter.ts` (response mapping), `*.errors.ts` (module errors).

Dependency direction is `routes → controller → service → model`. There are no reverse imports.

Rules:

1. Controllers contain no business rules. They validate, call one service method, and present.
2. Services import no Express types. They receive a `Principal` and plain typed inputs, enforce
   authorization and invariants, and own transaction boundaries.
3. Models contain no HTTP and no business rules. They expose typed collection operations; unique
   indexes and `$jsonSchema` validators provide the database-level guarantees.
4. Cross-module calls go through the other module's service, never its model or collection
   (ADR-0011).
5. A "use case" is a service method. The term may still be used in design text, but the code
   lives in `*.service.ts`.

## Consequences

- Less ceremony and fewer files per module; a new feature touches routes, controller, service and
  model only.
- There is no separate domain entity layer. Invariants are enforced in services and by MongoDB
  unique indexes/validators, and must be covered by service-level tests.
- The main risk is business logic leaking into controllers. Review and tests must treat that as a
  defect, not a style preference.
- ADR-0015's hand-written validators move from `http/` to `*.validator.ts` / `*.controller.ts`;
  the validation approach is unchanged.
- ADR-0011 still governs module ownership, dependency direction and in-process communication.

## Rejected alternatives

- **Four layers per module.** More separation, but the user chose the existing flat layout and it
  would force a refactor with no current business need.
- **Business logic in controllers.** Fastest to write, but untestable without HTTP and violates
  engineering rule 2.
- **A global repository layer.** Loses module data ownership and invites cross-module queries.
