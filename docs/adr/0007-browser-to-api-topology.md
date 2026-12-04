# 0007. Browser calls the API directly (no BFF)

- Status: **Proposed — needs user sign-off.** Resolves Q2; supersedes half of ADR-0006.
- Date: 2026-12-03

## Context

ADR-0001 defines two deployables. Authentication uses a session cookie (ADR-0004). The choice
between direct browser→API calls and a Next.js BFF determines where cookies, CORS and CSRF live,
and whether an extra contract must be maintained.

## Decision

1. The browser calls the API directly: `fetch` with `credentials: "include"`.
2. The Next.js server (SSR/RSC) also calls the API, forwarding the incoming cookie. It uses no
   service credentials and holds no privileged access.
3. Web and API are deployed as **subdomains of one registrable domain**
   (e.g. `www.example.com`, `api.example.com`), so the API cookie is same-site and can be
   `HttpOnly; Secure; SameSite=Lax`.
4. CORS allows exactly the configured web origin with credentials; no wildcard.
5. CSRF defense for unsafe methods: `Origin` validation **plus** a double-submit token. Same-site
   cookies alone are not treated as sufficient.
6. If a deployment cannot share a registrable domain, the cookie must become
   `SameSite=None; Secure` and CSRF protection becomes mandatory, not optional. That is a
   deployment constraint to verify (Q10).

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

- Q10 (deployment target) must confirm subdomain control.
- Q6 (cookie domain, session lifetime).
