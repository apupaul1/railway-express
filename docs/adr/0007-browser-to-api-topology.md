# 0007. Browser calls the API directly (no BFF)

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q2; supersedes half of ADR-0006.
- Date: 2026-12-03

## Context

ADR-0001 defines two deployables. Authentication uses a session cookie (ADR-0004). The choice
between direct browser→API calls and a Next.js BFF determines where cookies, CORS and CSRF live,
and whether an extra contract must be maintained.

## Decision

1. The browser calls the API directly: `fetch` with `credentials: "include"`.
2. The Next.js server (SSR/RSC) also calls the API, forwarding the incoming cookie. It uses no
   service credentials and holds no privileged access.
3. Web and API are deployed (ADR-0023) on **separate `*.vercel.app` hostnames**, which are
   cross-site. The session cookie is therefore `HttpOnly; Secure; SameSite=None`, host-only on
   the API hostname, and CSRF protection is mandatory (item 5).
4. CORS allows exactly the configured web origin with credentials; no wildcard.
5. CSRF defense for unsafe methods: `Origin` validation **plus** a double-submit token. Same-site
   cookies alone are not treated as sufficient. Because the deployment is cross-site (ADR-0023),
   these controls are required, not optional.
6. If custom subdomains of one registrable domain are adopted later, the cookie becomes
   `SameSite=Lax` and the CSRF controls may be reduced but not removed.

## Consequences

- One public contract (OpenAPI), no second BFF surface and no duplicated authorization.
- The API must expose `/api/v1` publicly; rate limiting and CORS become production-critical.
- Login/logout redirects are handled by the API's BetterAuth endpoints, not by Next.js routes.
- Tests must cover CSRF rejection and cross-origin credential behavior.

## Rejected alternatives

- **Next.js BFF**: extra contract, two places to reason about auth, risk of authorization logic
  drifting into the web app.
- **Bearer token in `localStorage`**: XSS-exfiltratable; contradicts cookie session model.

## Open follow-ups

- Resolved: no custom domains; the deployments stay on `*.vercel.app` and use `SameSite=None` +
  CSRF (ADR-0023).
- Q6 (cookie domain, session lifetime) resolved by ADR-0017/0023.
