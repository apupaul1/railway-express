# AGENTS.md

Persistent instruction file. Read this before any work in this repository, then read
`docs/README.md`. This file is not a substitute for the docs; it is the contract that points
at them.

## Project

Railway Ticket Booking System. Greenfield.

Requirements: `docs/01-requirements.md` (draft, pending approval).
Architecture: `docs/03-architecture.md` (draft, pending approval).

**Current stage: 0 — foundation only.** The repository has two empty application roots,
`frontend/` and `backend/`, each with a README placeholder. They are **independent npm
projects**: each owns its `package.json`, lockfile, tsconfig and deployment. No application
code, no package manifests, no database collections or migrations exist yet. Do not add them
until a stage is explicitly requested.

## Approved stack

| Area     | Choice                                                       |
| -------- | ------------------------------------------------------------ |
| Frontend | Next.js + TypeScript                                         |
| UI       | shadcn/ui + Tailwind CSS                                     |
| Backend  | Node.js + Express + TypeScript                               |
| Database | MongoDB (replica set required for transactions)              |
| ORM      | None — official `mongodb` driver only                        |
| Auth     | BetterAuth — email + password and Google sign-in             |
| Payments | SSLCOMMERZ                                                   |
| API docs | OpenAPI                                                      |
| Shape    | Modular monolith API + separately deployable web app, 1 repo |
| Packages | Independent npm project per app — no root workspace, no pnpm |
| Deploy   | Two separate projects: frontend Vercel; backend host TBD (Q10)|

> Validation: **Zod is not used** (user-directed 2026-12-03). The replacement validator/approach
> is undecided — see Q26 in `docs/open-questions.md`. Do not add a validation dependency until
> it is decided.

## Source of truth (highest first)

1. Approved documents and accepted ADRs in `docs/`
2. This file
3. Code

If code contradicts the docs, stop and report; do not "fix" the docs to match the code
without an ADR.

## Engineering rules (non-negotiable)

1. SOLID, DRY, separation of concerns.
2. Business logic independent of HTTP controllers and framework types.
3. Strict TypeScript. No `any` (use `unknown` + narrowing).
4. Validate every external input at the boundary (HTTP body/query/params, webhooks, env config)
   with the validator chosen in Q26; unknown fields are rejected.
5. Authorization enforced on the server, inside the application layer.
6. Database transactions for multi-document invariants.
7. Duplicate and overlapping seat reservations must be impossible, not merely unlikely.
8. Consistent naming and error conventions (`docs/conventions.md`).
9. Never invent requirements or silently change approved decisions.
10. No unnecessary abstractions or dependencies.

Additional standing rule: anything not yet decided lives in `docs/open-questions.md`. Do not
decide it in code.

## Layering (backend)

```
module/
  domain/          pure TypeScript: entities, value objects, invariants, domain errors
  application/     use cases, ports, authorization, transaction boundaries
  infrastructure/  MongoDB repositories (native driver), gateway clients, external adapters
  http/            routers, request schemas/validators, presenters, status mapping
```

Dependency rule: inward only. `domain` imports nothing from Express, MongoDB driver, any
validation library or Node I/O. Controllers validate, call a use case, and map the result — no
business logic. Middleware authenticates; use cases authorize.

## Work protocol

1. Inspect existing code and docs first.
2. Report missing information, assumptions and risks before implementing.
3. Do not overwrite existing work without justification.
4. Work only on the requested stage; never pre-build future stages.
5. Update the affected docs (and open questions) in the same change as the code.

## Definition of done (every implementation change)

- Boundary validation at every external input (validator chosen in Q26); no `any`; strict
  typecheck passes.
- Authorization checked server-side for every protected operation.
- Transactions used where a multi-document invariant spans collections.
- Tests cover the invariants touched (seat conflict, authorization, payment idempotency).
- Error responses use the documented shape and codes.
- OpenAPI updated when the HTTP surface changes.
- Docs/ADR/open-questions updated.

## Commands

Stage 0 has no runtime and no manifests. Each app is an independent npm project; its
`package.json` and `package-lock.json` are created when its stage starts (`docs/roadmap.md`).

```bash
# stage 1+ (backend)
cd backend && npm install

# stage 7+ (frontend)
cd frontend && npm install
```
