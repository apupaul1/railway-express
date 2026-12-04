# 0014. Independent frontend and backend projects, separate deployments

- Status: **Accepted — user-directed 2026-12-04.**
- Date: 2026-12-04
- Related: ADR-0001 (two deployables), ADR-0010 (no shared package), Q10 (hosting)

## Context

ADR-0001 already defines two deployables: the Next.js web app and the Express API. The
repository initially used a root npm workspace so both could be installed and locked together.
The user will manage the two applications differently and deploy them as separate projects
(frontend on Vercel; the backend host is still open under Q10). A root workspace couples their
installs, lockfiles and tooling, which works against that separation.

## Decision

- `frontend/` and `backend/` are **independent npm projects**. Each owns its `package.json`,
  `package-lock.json`, `tsconfig.json`, environment variables and scripts.
- There is no root `package.json`, no root workspace, no dependency hoisting and no shared
  package (ADR-0010). The repository root holds documentation and repo-wide hygiene files only.
- Each application is deployed as its **own project**: the web app as a Vercel project with
  `frontend/` as its Root Directory; the API as a separate project with its own environment,
  domain and build settings. Neither deployment triggers or configures the other.
- The only coupling is the HTTP API and its OpenAPI contract (ADR-0007/0010).
- The backend host is not decided here: Q10 covers Vercel serverless versus a long-running Node
  host. If Vercel serverless is chosen, ADR-0009 (in-process background jobs) must be revisited
  and the hold sweep moved to Cron or an external runner.

## Consequences

- Two installs (`cd frontend && npm install`, `cd backend && npm install`) and two lockfiles.
- Some configuration is duplicated (TypeScript options, lint, CI steps); this is accepted in
  exchange for independent releases and deploy settings.
- CI must build and test each project separately; a change that spans both needs both jobs.
- A Vercel project must set the correct Root Directory; files outside it (including a root
  tsconfig) must not be required by the build.
- Backend serverless constraints (cold starts, connection limits, no long-lived process) are
  deferred to Q10 and ADR-0009.

## Rejected alternatives

- **Root npm workspace.** Couples installs and lockfiles; the user wants independent management
  and deployment.
- **Shared package between apps.** Rejected by ADR-0010.
- **One deployment serving both apps.** Rejected by ADR-0001.
