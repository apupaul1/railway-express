# AGENTS.md

Persistent instruction file. Read this before any work in this repository, then read
`docs/README.md`. This file is not a substitute for the docs; it is the contract that points
at them.

## Project

Railway Ticket Booking System. Greenfield.

Requirements: `docs/01-requirements.md` (draft, pending approval).
Architecture: `docs/03-architecture.md` (draft, pending approval).

**Current stage: 1 — API skeleton & cross-cutting (in progress).** Both application roots are
**independent npm projects** with committed scaffolds: `backend/` (Express + TypeScript) and
`frontend/` (Next.js + shadcn). Stage 1 work is confined to `backend/`; the frontend scaffold
exists early and is not stage 7 implementation. No database collections or migrations exist yet.
The backend scaffold is not yet compliant with `docs/03-architecture.md` §5 — reconcile it before
building features.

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
| Deploy   | Two separate Vercel projects (`bom1`) on `*.vercel.app`; MongoDB Atlas M0 Mumbai for now (ADR-0022/0023) |

> Cookies: `*.vercel.app` hostnames are cross-site, so the session cookie is
> `SameSite=None; Secure` and CSRF protection is mandatory (ADR-0023).

> Validation: **hand-written boundary validators, no validation library** (ADR-0015, user-directed
> 2026-12-04). Zod and other schema libraries are not used. Do not add a validation dependency.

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
   with hand-written validators (ADR-0015); unknown fields are rejected.
5. Authorization enforced on the server, inside the service layer.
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
  *.routes.ts      Express Router: paths and middleware wiring only
  *.controller.ts  HTTP boundary: validate, call one service method, present the result
  *.service.ts     business logic, authorization, transaction boundaries
  *.model.ts       document/DTO types + MongoDB collection access
```

Dependency rule: `routes → controller → service → model`, no reverse imports. Controllers hold
no business logic; services import no Express types; models hold no HTTP or business rules.
Middleware authenticates; services authorize. Cross-module calls go through the other module's
service, never its model (ADR-0011, ADR-0018).

Frontend: shared/domain types live in `frontend/types/`, dummy data in `frontend/data/`, and
pages declare Next.js `Metadata`. Component-local prop types stay inline.

## Work protocol

1. Inspect existing code and docs first.
2. Report missing information, assumptions and risks before implementing.
3. Do not overwrite existing work without justification.
4. Work only on the requested stage; never pre-build future stages.
5. Update the affected docs (and open questions) in the same change as the code.

## Definition of done (every implementation change)

- Boundary validation at every external input (hand-written, ADR-0015); no `any`; strict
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
# backend (stage 1, in progress)
cd backend && npm install

# frontend (scaffold only; stage 7 not started)
cd frontend && npm install
```
