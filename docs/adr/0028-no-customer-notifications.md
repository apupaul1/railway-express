# 0028. No customer notifications in the MVP

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q14 for booking/payment notifications.
  The delivery mechanism for BetterAuth's own verification and password-reset emails is **not**
  decided here and remains open (Q27).
- Date: 2026-12-04
- Related: ADR-0017 (verification required), ADR-0021 (serverless), Q17 (ticket artifact),
  Q18 (operator identity)

## Context

Q14 asked whether the MVP sends email or SMS notifications and through which provider. The
confirmation currently exists as an in-app page with a PNR; there is no ticket PDF/QR (Q17) and no
delivery-status endpoint. A notification feature would add a provider, templates, retries,
delivery tracking and passenger PII in a third party.

## Decision

1. **No customer notifications in the MVP.** No booking-confirmation email, no payment-failure
   email, no SMS, no marketing messages, no push notifications.
2. **Confirmation is in-app only.** The confirmation page and the booking detail are the source of
   truth for the PNR and itinerary. The UI never claims that a ticket was emailed or texted.
3. **No provider, no templates, no delivery records.** The MVP has no notification collection, no
   outbox worker and no delivery-status field.
4. **Copy rules.** Confirmation copy says the booking is confirmed and shows the PNR; it does not
   promise delivery. Support copy explains that the passenger must keep the PNR.
5. **Scope boundary.** This decision covers booking/payment notifications. BetterAuth still requires
   email verification before booking (ADR-0017), so *auth* email delivery is a separate dependency
   that must be decided before stage 2; it is tracked as Q27 and is not a notification feature.
6. **No hidden coupling.** The booking and payment modules must not call a mailer. If notifications
   are added later, they subscribe to booking/payment events through an explicit outbox, not by
   editing the transaction path.

## Consequences

- One fewer external dependency and no PII sent to a mail or SMS vendor at launch.
- Passengers who lose the confirmation page have only the in-app booking history; there is no
  emailed fallback. This must be stated in support copy and is a real UX limitation.
- Password reset and verification depend on the separate Q27 decision; until it is made, the auth
  flow is incomplete.
- A later notification feature needs its own ADR covering provider, templates, retry policy,
  retention and opt-out; it does not require changing the booking state machine.
- Monitoring cannot rely on "email sent" as evidence; the booking state and payment record are the
  only signals.

## Rejected alternatives

- **Email confirmation only.** Useful, but adds a provider, deliverability work and templates that
  the user did not want in the MVP.
- **Email and SMS.** Two providers plus phone-number PII and per-message cost, with no MVP need.
- **Notification preferences endpoint.** Meaningless without a notification channel.
