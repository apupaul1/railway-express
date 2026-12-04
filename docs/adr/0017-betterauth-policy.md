# 0017. BetterAuth policy: both sign-in methods, verification gate, separate identities

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q6.
- Date: 2026-12-04
- Related: ADR-0004 (BetterAuth), ADR-0007 (cookie/CSRF), ADR-0023 (`*.vercel.app` domains),
  Q14 (email delivery), Q24 (admin grant), FR-011/FR-015/FR-017

## Context

ADR-0004 chose BetterAuth but left its operating policy open: sign-in methods, email
verification, session lifetime, cookie settings, role storage and account linking. Q6 collects
those. They determine the auth module, the booking gate and the session cookie, so they must be
settled before stage 1/2. The deployment hostnames are now fixed to `*.vercel.app` (ADR-0023), so
the cookie policy is the cross-site variant.

## Decision

1. **Sign-in methods.** Email + password and Google OAuth are both supported. Google credentials
   are configured per environment (dev/staging/production) and never committed.
2. **Email verification.** Verification is required before a user can create a booking or hold
   seats. An unverified user may still sign in, browse and resend the verification email. Booking
   creation and seat-hold endpoints return `403 EMAIL_NOT_VERIFIED`.
3. **Session.** A 7-day rolling session: it expires 7 days after the last use and is refreshed
   when older than 1 day. Changing the password revokes the user's sessions. These are BetterAuth
   `expiresIn`/`updateAge` settings, not custom session code.
4. **Cookie.** `HttpOnly; Secure; SameSite=None`, path `/`, host-only on the API hostname. The
   deployments stay on cross-site `*.vercel.app` hostnames, so ADR-0007's `SameSite=None` fallback
   and mandatory CSRF controls apply (ADR-0023). If custom subdomains are adopted later, the cookie
   becomes `SameSite=Lax`.
5. **Roles.** Authorization roles live in the application-owned `userRoles` collection, keyed by
   the BetterAuth user id. Sign-up always creates a `passenger`; admin roles are granted only by a
   manual operator insert (ADR-0019). A client request can never set a role.
6. **Account identity and linking.** Account linking is **disabled**. The same email may exist as
   two separate accounts — one email+password, one Google — and they are treated as different
   identities. Identity is `(email, sign-in method)`, not email alone:
   - bookings, PNRs and payment history belong to the account that created them;
   - password reset applies only to email+password accounts;
   - support identifies a booking by PNR, never by email alone;
   - duplicate registration fails only within the same sign-in method (FR-017).
7. **Password policy.** 8–128 characters, no composition rules (BetterAuth default). Auth
   endpoints are rate limited (FR-018).
8. **Verification delivery.** Verification requires a transactional email path. The provider is
   chosen with Q14/Q10, but verification is auth-critical and is not optional even if marketing
   notifications are cut from the MVP.

## Consequences

- BetterAuth's default `user.email` unique constraint cannot be used as-is. The auth schema must
  enforce uniqueness per `(email, sign-in method)` and social sign-in must resolve the provider's
  own identity, not "any user with this email".
- Split identities mean split booking history for the same person. This is accepted; the UI must
  not imply that the two accounts are one.
- `403 EMAIL_NOT_VERIFIED` is added to the error taxonomy and the OpenAPI error enum.
- FR-011, FR-015 and FR-017 are now concrete.
- The verification email makes an email provider a stage-2 dependency, regardless of Q14.

## Risks and follow-ups

- **BetterAuth fit.** If BetterAuth cannot express per-provider email uniqueness and
  provider-specific sign-in without forking, this decision must be revisited before stage 2. Do
  not silently fall back to global unique email.
- **Q10** resolved: `*.vercel.app` hostnames, so the cookie is `SameSite=None` with mandatory CSRF
  (ADR-0023).
- **Q24** resolved: the first admin is a manual `userRoles` insert (ADR-0019).
- **Q14** chooses the email delivery provider.

## Rejected alternatives

- **Auto-link only when verified.** One identity per email and better UX, but rejected by the
  user in favour of separate accounts.
- **Never link, global unique email.** Simpler with BetterAuth defaults, but blocks a user from
  having both a password and a Google account on one address.
- **Google only / email+password only.** Rejected; both methods are required.
- **Unverified users can book.** Rejected; verification is the booking gate.
