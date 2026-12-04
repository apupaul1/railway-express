# 0023. Deployment on `*.vercel.app`; cross-site cookie and mandatory CSRF

- Status: **Accepted — user-directed 2026-12-04.** Resolves the domain part of Q10. Applies the
  fallback already described in ADR-0007 §6.
- Date: 2026-12-04
- Related: ADR-0007 (direct browser→API), ADR-0017 (session cookie), ADR-0021 (Vercel serverless)

## Context

ADR-0007 prefers web and API on subdomains of one registrable domain, which allows a same-site
`SameSite=Lax` session cookie. Q10 asked whether the two Vercel projects would get custom
subdomains. The user chose to stay on the default `*.vercel.app` hostnames, at least for now.
Those hostnames are separate registrable domains, so the browser treats the two deployments as
cross-site.

## Decision

- The web app and the API are deployed on their own `*.vercel.app` hostnames
  (e.g. `railway-web.vercel.app` and `railway-api.vercel.app`), one Vercel project each
  (ADR-0014/0021).
- Because the deployments are cross-site:
  - the session cookie is `HttpOnly; Secure; SameSite=None`, scoped to the API host
    (`Path=/`, host-only, no `Domain` attribute);
  - **CSRF protection is mandatory**, not a defence-in-depth extra: `Origin`/`Referer` validation
    on every unsafe method, plus a double-submit CSRF token bound to the session;
  - CORS allows exactly the configured web origin with `Access-Control-Allow-Credentials: true`
    and never a wildcard;
  - callers must use `fetch(..., { credentials: "include" })`.
- Cookies are `Secure` always, so local development is the only place `http://localhost` is used
  and the cookie flags are relaxed by configuration, never by implicit environment checks.
- The frontend must not attempt to read the session cookie in JavaScript; it calls a
  session/profile endpoint instead.
- This decision is a deployment convenience, not a security improvement. Moving to custom
  subdomains later is a configuration change that lets the cookie become `SameSite=Lax`; the CSRF
  controls can then be reduced but should not be removed.

## Consequences

- `SameSite=None` cookies are sent on cross-site requests, so CSRF defences become the primary
  protection. Every unsafe route goes through the CSRF middleware by default; exemptions must be
  explicit and reviewed (for example the SSLCOMMERZ IPN, which is authenticated differently).
- Third-party-cookie blocking in some browsers can affect cross-site cookies. The design must be
  tested in Safari and in a private window; if third-party cookies are blocked, the login flow
  breaks and the only fix is custom domains on one registrable domain.
- The API CORS allowlist is per environment and must list the exact deployed web origin; no
  preview-deployment wildcards for credentialed requests.
- The OpenAPI document, `.env.example` files and deployment docs must describe
  `SameSite=None; Secure` + CSRF rather than `Lax`.
- Revisit this ADR when a domain is purchased; the cookie policy then returns to ADR-0007's
  preferred `SameSite=Lax` path.

## Rejected alternatives

- **Custom subdomains now.** Stronger cookie isolation and simpler CSRF posture, but requires a
  domain purchase and DNS setup the user did not want yet.
- **Custom web domain only, API on `*.vercel.app`.** Still cross-site, so it keeps the
  `SameSite=None` + CSRF requirements with no cookie benefit.
- **Bearer tokens in `localStorage` to avoid cross-site cookies.** XSS-exfiltratable and contrary
  to the cookie-session model (ADR-0007).
