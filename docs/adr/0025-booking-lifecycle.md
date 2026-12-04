# 0025. Booking lifecycle: 15-minute hold, six-seat limit, no cancellation in MVP

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q7 (hold TTL, seat limit, sales
  cutoff, cancellation/refund, waitlist/RAC, quotas).
- Date: 2026-12-04
- Related: ADR-0002 (segment seats), ADR-0021 (Cron sweep), ADR-0024 (fares), Q5 (SSLCOMMERZ),
  Q13 (seat selection), Q19 (late/duplicate capture)

## Context

Q7 bundles the commercial rules around a hold: how long seats are reserved, how many seats one
booking may take, when sales stop, and whether cancellation, refunds, waitlists, RAC or quotas
exist. These determine the booking states, the sweep, the contract and the MVP scope. The current
requirements deliberately exclude cancellation/refund until Q7 is answered (C-05/FR-051).

## Decision

1. **Hold TTL.** A new booking is `pendingPayment` and holds its seats for **15 minutes** from
   creation (`holdExpiresAt = createdAt + 15 min`). Payment must be initiated immediately and
   verified before expiry; the client is redirected to the gateway from the pay page, not minutes
   later.
2. **Expiry.** The hold sweep (Vercel Cron, ADR-0021) releases seats and marks the booking
   `expired`. It must run within the hold TTL so an unswept hold does not block inventory. Reads
   and claims still treat an overdue hold as inactive.
3. **Late payment.** A verified payment after expiry does not confirm the booking; it becomes
   `paymentReview` with a refund obligation under D13/Q19. That payment-anomaly path is separate
   from customer cancellation and is **not** removed by this ADR.
4. **Seat limit.** A booking may contain **1–6 passengers/seats** inclusive, child passengers
   included. The server rejects more than six with `VALIDATION_FAILED`; the UI stepper follows the
   same bound.
5. **Sales cutoff.** Online sales close **30 minutes before scheduled departure**
   (`salesCloseAt = departureAt − 30 min`). After the cutoff the run is not sellable for new
   bookings; existing confirmed bookings remain valid. The physical departure time is recorded
   separately.
6. **No customer cancellation or refunds in the MVP.** There is no cancel endpoint, no refund
   endpoint, no partial cancellation and no customer-initiated refund. A confirmed ticket is
   non-refundable in this release. The booking state machine and refund collection stay in the
   model so the feature can be added later without redesign. Payment-anomaly refunds (item 3) and
   operator error remain governed by D13/Q19 and are handled outside the customer flow.
7. **No waitlist, no RAC.** A journey is either available or not. No queue, no automatic upgrade,
   no shared berth, no partial allotment.
8. **No quotas.** No ladies, tatkal, disabled, staff or government quotas. All seats in a class are
   sold from one pool per run, first come first served.
9. **Operator run cancellation.** A run may be cancelled only while it has **no confirmed
   bookings** (for example a mistakenly published run with only holds). Cancelling then expires the
   holds. Once any booking is confirmed, run cancellation is unavailable in the MVP because it
   would create refund obligations that have no implemented flow; the operator must resolve it
   outside the system and this is a known launch limitation.
10. **No-show.** No automatic consequence in the MVP: no refund, no reallocation, no penalty. The
    booking simply remains `confirmed`.

## Consequences

- Passengers must pay quickly; the pay page shows a countdown from `holdExpiresAt` and explains
  that seats are released at zero.
- Support cannot cancel a paid ticket through the product. This must be stated in the fare rules
  and support copy, and is a real customer-experience risk at launch.
- Because refunds do not exist, a confirmed booking cannot be undone by the operator either. The
  no-confirmed-bookings rule for run cancellation keeps the system from owing money it cannot
  return.
- The 30-minute cutoff and 15-minute hold must be consistent in config, tests and copy; both are
  server-authoritative and never extended by the browser.
- The sweep is now more time-critical: a 15-minute TTL leaves less slack for Cron failure than a
  long hold would.
- Waitlists, RAC, quotas and cancellation are future work; each needs its own ADR and schema
  changes, not a hidden flag.

## Rejected alternatives

- **10- or 30-minute holds.** Ten minutes risks expiring legitimate gateway redirects; thirty
  blocks inventory for abandoned carts.
- **No seat limit or a 10-seat limit.** Weakens protection against bulk holding.
- **Sales until departure.** Produces last-second bookings and manifest problems.
- **Tiered refunds at launch.** More realistic commercially, but requires the gateway refund flow,
  dispute handling and tests; the user chose to exclude it from the MVP.
- **Waitlist/RAC or quotas in the MVP.** Large inventory and UX additions with no launch need.
