# Docs — source of truth

Read in this order:

| Document              | Holds                                                        | Status            |
| --------------------- | ------------------------------------------------------------ | ----------------- |
| `01-requirements.md`  | Problem, roles, MVP scope, FR/NFR, user stories, ambiguities  | Draft for approval |
| `02-domain-model.md`  | Entities, lifecycles, segment availability, invariants        | Draft             |
| `03-architecture.md`  | Containers, modules, auth flow, errors/logging, integrations  | Draft for approval |
| `04-database-design.md` | MongoDB collections, indexes, validators, transaction model, seat-conflict mechanism | Draft for approval |
| `05-api-specification.yaml` | OpenAPI 3.1 contract for the MVP (hand-written; moves to `backend/openapi/` at stage 1) | Draft for approval |
| `05-api-guide.md`     | API conventions, authz, errors, idempotency, decisions        | Draft for approval |
| `06-ui-ux.md`         | Passenger/admin journeys, routes, wireframes, states, responsive UX | Draft for approval |
| `architecture.md`     | Stage 0 notes — **superseded by `03-architecture.md`**         | Superseded        |
| `domain-model.md`     | Stage 0 notes — **superseded by `02-domain-model.md`**         | Superseded        |
| `conventions.md`      | Naming, errors, validation, money, time, ids, testing         | Approved          |
| `roadmap.md`          | Stage list and exit criteria                                 | Proposed          |
| `open-questions.md`   | Undecided items, what they block                             | Living            |
| `adr/`                | Architecture decisions: context, options, decision, consequences | Mixed       |

## Repository layout

```
frontend/            Next.js web app — independent npm project (stage 7; scaffold exists early)
backend/             Express API — independent npm project (stage 1, in progress)
docs/                source of truth: requirements, design, contracts, ADRs
tsconfig.base.json   reference compiler settings; each app owns its final tsconfig
```

`frontend/` and `backend/` are managed and deployed separately (ADR-0014): each has its own
`package.json`, lockfile, tsconfig and environment. There is no root workspace or shared
package. Stage 1 is in progress in `backend/`; the `frontend/` scaffold exists early but stage 7
is not started. No database collections or migrations exist yet.

## Rules for these docs

- A decision is only "approved" when the user has stated it or accepted an ADR. Everything
  else is `TBD` / `Proposed`.
- Never silently delete a TBD. Resolve it into an accepted ADR and remove it from
  `open-questions.md`.
- Keep them short. Detail belongs in the ADR that made the choice.
