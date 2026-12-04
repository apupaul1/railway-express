# 0004. Authentication with BetterAuth

- Status: Accepted (provider and methods). Integration details open.
- Date: 2026-12-03
- Deciders: user

## Context

The system needs passenger accounts and an operator role. The user selected BetterAuth with
email+password and Google sign-in.

## Decision

BetterAuth owns credentials, sessions and OAuth. The API resolves a `Principal` from the
session and passes it to use cases. Roles are stored server-side.

## Consequences

- BetterAuth runs inside the API deployment (single source of session truth). The web app does
  not issue its own sessions.
- Session cookie attributes depend on ADR-0006 (same-site vs cross-site).
- Google OAuth needs client id/secret and authorized redirect URIs per environment.
- Passwords never reach our code; no custom password hashing.
- Role assignment (first admin) needs an explicit, non-client path (seed or CLI).

## Open follow-ups

- Q6: cookie domain, email verification, Google credentials, role storage shape.
