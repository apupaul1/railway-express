# frontend

Status: **Scaffold only — stage 7 not started.** A Next.js project skeleton exists (created
early); no feature work has begun. The web app is built in stage 7 (`docs/roadmap.md`).

Next.js + TypeScript web app for the Railway Ticket Booking System, using shadcn/ui and Tailwind
CSS. It calls the API in `../backend` directly (ADR-0007) and consumes types generated from the
OpenAPI contract (ADR-0010); it holds **no** authorization or pricing logic.

This is an **independent npm project** with its own `package.json`, lockfile, tsconfig and
deployment. Install with `npm install` inside this directory.

## Deployment

Deployed as its own Vercel project with `frontend/` as the Root Directory, its own environment
variables and its own `*.vercel.app` hostname (ADR-0023). The API is deployed separately as
another Vercel project. Because the two hostnames are cross-site, API calls use
`credentials: "include"` and unsafe requests send the CSRF token; the session cookie is
`SameSite=None; Secure` (ADR-0023).

## Stack

| Concern    | Choice                                    |
| ---------- | ----------------------------------------- |
| Framework  | Next.js (App Router) + TypeScript (strict)|
| UI         | shadcn/ui + Tailwind CSS                  |
| API client | Generated types from the OpenAPI contract |

## Planned layout

Introduced in stage 7, not present yet:

```
frontend/
  app/                 App Router: /, /search, /trips/[tripId]/seats,
                       /checkout/[tripId]/passengers, /bookings/[bookingId]/…,
                       /admin/…
  components/          shadcn/ui primitives + feature components
  lib/                 API client, generated types, formatting, auth helpers
  styles/              Tailwind entry
```

Routes, journeys, wireframes and UI states are specified in `docs/06-ui-ux.md`. Route and
component names are not decisions until that stage is requested.

## Do not add yet

- `package.json`, dependencies, generated client — stage 7.
- Screens or components — stage 7.
- Authorization checks in the browser; the server enforces access (`AGENTS.md` rule 5).
