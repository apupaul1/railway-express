# 0030. PII retention, profile editing and account deletion

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q16.
- Date: 2026-12-04
- Related: ADR-0021 (Cron), ADR-0027 (name + age only), ADR-0017 (auth owns email), Q27 (auth
  email delivery), Q17 (ticket lookup)

## Context

The passenger field set is now name + age (ADR-0027), but Q16 still asked how long that data is
kept, whether passengers can edit their profile, and what happens to bookings when an account is
deleted. These determine the `users`/profile surface, the anonymisation job and the privacy copy.
Retaining PII forever is the easy default and the wrong one; deleting a booking outright would
destroy the financial record.

## Decision

1. **Retention window.** A booking, its passengers, its payments and its history are kept intact
   for **3 years after the travel date** (`trainRun.serviceDate`). After that, a Cron job
   anonymises the PII: passenger `fullName` becomes a fixed placeholder and `age` becomes `null`;
   the booking id, PNR, journey, amounts, status and timestamps remain for reporting and audit.
2. **Expired holds.** Unpaid `expired` bookings that never held a payment are purged **90 days**
   after `updatedAt`. They contain passenger names but no financial record.
3. **Financial records are never deleted.** Payments, refunds and the booking's monetary fields
   survive anonymisation. A confirmed booking is never hard-deleted by the retention job.
4. **Anonymisation is idempotent and bounded.** The job processes a bounded batch per run, skips
   already-anonymised records, and logs counts only (no names). It runs through the authenticated
   Cron endpoint (ADR-0021) and is safe to re-run.
5. **Editable profile.** A signed-in passenger may update a **display name** through
   `PATCH /api/v1/me` (`name`, optional, trimmed, 1–100 characters). That is the only editable
   field. `AuthUser.name` is that display name; it is not used on tickets, which use the
   per-passenger `fullName`.
6. **Email is fixed in the MVP.** Email belongs to BetterAuth and cannot be changed through the
   API, because an email change requires a verification link and auth email delivery is still open
   (Q27). The account screen shows the email read-only.
7. **No account deletion in the MVP.** There is no delete-account endpoint or UI. A deletion
   request is handled by an operator outside the product. When a deletion flow is added, it must
   refuse while the account has an active or upcoming booking and must anonymise rather than
   delete financial records.
8. **No profile collection beyond the auth user.** There is no `profiles` collection, no avatar, no
   phone number and no saved travellers. The display name lives on the BetterAuth user record.

## Consequences

- The privacy surface is small and time-bounded: name + age, 3 years, then anonymised; expired
  unpaid holds gone in 90 days.
- Support loses passenger names for bookings older than 3 years. The PNR, journey and amounts
  remain, which is what an audit or revenue query needs.
- The anonymisation job must be monitored; a silent failure leaves PII longer than promised, so
  the Cron run should report counts and alert on repeated failure.
- `PATCH /me` is a small addition to the contract and the account screen; it does not touch
  bookings.
- Email changes and account deletion remain real future work with their own ADRs; the UI must not
  offer dead controls for them.
- A booking's ticket uses the per-passenger name, so editing the display name never rewrites an
  issued ticket.

## Rejected alternatives

- **Keep PII indefinitely.** Simplest, but unbounded PII growth and no data-minimisation story.
- **Delete bookings after N years.** Destroys payment/audit records and breaks reconciliation.
- **Self-service account deletion now.** Needs cross-collection rules, active-booking checks and
  auth-account removal; larger than the MVP needs.
- **Editable email or phone.** Depends on verification delivery (Q27) and adds PII with no channel
  (ADR-0028).
