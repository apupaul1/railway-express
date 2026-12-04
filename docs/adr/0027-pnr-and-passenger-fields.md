# 0027. PNR format and minimum passenger fields

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q9.
- Date: 2026-12-04
- Related: ADR-0013 (unique partial index), ADR-0017 (account owns bookings), ADR-0024 (child
  fare needs age), Q16 (PII retention), Q17 (ticket lookup)

## Context

FR-050 requires a unique, human-usable PNR but left the format open (D7/D9). Q9 also asked which
passenger fields a booking must collect. Age became required when the child fare was decided
(ADR-0024), but the contract still carried optional `gender` and `idNumber`, and the database
design still had a tentative passenger field set (D11). Both choices shape the booking schema, the
OpenAPI contract and the checkout form, so they are settled before stage 5.

## Decision

1. **PNR format.** A PNR is exactly **six characters** from the unambiguous uppercase alphabet
   `23456789ABCDEFGHJKLMNPQRSTUVWXYZ` (Crockford-style: no `0`, `O`, `1`, `I`). Example: `7K3M9Q`.
2. **Generation.** The server generates a random PNR when a booking transitions to `confirmed`.
   The partial unique index on `bookings.pnr` (ADR-0013) is the authority; a duplicate-key error
   triggers a bounded regeneration retry, then fails the confirmation rather than issuing a
   duplicate.
3. **Scope and reuse.** Uniqueness is global across all bookings, not per run or per user. A PNR is
   never reused or reassigned, including after a future cancellation. It is issued only on
   confirmation: `pendingPayment`, `expired` and `payment_review` bookings have `pnr: null`.
4. **Passenger fields.** A booking collects, per passenger, exactly:
   - `fullName` — required, trimmed, 1–200 characters, Unicode allowed;
   - `age` — required, integer 3–120 (ADR-0024).
   `gender` and `idNumber` are **removed** from the MVP contract and passenger model. No other
   passenger PII is collected.
5. **No separate passenger entity.** Passengers stay embedded in the booking (1–6, ADR-0025);
   there is no saved-traveller list, no passenger profile and no cross-booking passenger identity.
6. **Contact.** The account email from BetterAuth is the only contact channel; the booking stores
   `userId`, not a copied email or phone number.
7. **Display.** The UI labels the value "Booking reference (PNR)" on first use, shows it in a
   monospaced block with an explicit copy action, and never puts a PNR in a URL or analytics event.

## Consequences

- PNRs are short enough to read over the phone and to print; six characters from a 32-symbol
  alphabet is about 1.07 billion values, so collisions stay negligible at the ADR-0020 volume of
  ~100k bookings/year. The unique index plus bounded retry makes a duplicate impossible to issue.
- The ambiguous-character alphabet means support scripts must not "correct" a `0` to `O`; the
  confirmation copy states the alphabet implicitly by showing the value.
- Dropping `gender` and `idNumber` removes fields from `PassengerInput`, `Passenger`, the embedded
  passengers array, the checkout form and the OpenAPI schema. Any existing optional-field copy is
  deleted rather than left as a dead control.
- Fewer fields means less PII to retain, redact and delete; Q16 still decides retention and
  deletion, but the surface is now name + age + account identity.
- Because no ID number is stored, the ticket is not an identity document; boarding verification,
  if any, relies on the PNR and the account, and this must not be overpromised in copy.
- A future requirement for gender or ID capture is an additive contract change with its own
  privacy review, not a hidden optional field.

## Rejected alternatives

- **10-digit numeric PNR.** Easy to type but visually confusable with phone numbers and easier to
  enumerate.
- **10-character alphanumeric.** Lower collision risk than needed at this volume and worse to read
  aloud.
- **Optional gender / ID number.** Adds PII and validation for no MVP need; the user chose the
  minimum set.
- **PNR issued at booking creation.** Would give references to unpaid, expiring holds and require
  reuse rules after expiry.
