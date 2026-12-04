# Domain model (conceptual)

> **Superseded by [`02-domain-model.md`](02-domain-model.md).** Kept for history; do not
> extend this file. The invariants below are restated and expanded as INV-1…INV-18 there.

Status: **draft**. No Mongoose schema exists. Fields below describe concepts and invariants,
not a storage design. Items marked **TBD** are undecided.

## Core entities

| Entity            | Purpose                                                             |
| ----------------- | ------------------------------------------------------------------- |
| Station           | A boarding/alighting point on a route, with a code                  |
| Train             | A service identity: number, name, class layout template             |
| RouteStop         | Ordered stop on a train's route, with offset (departure) from origin |
| Schedule          | Recurring service pattern (train + days + departure time + validity) |
| Trip              | One dated departure, materialized from a schedule                   |
| Coach             | A coach within a trip, of a travel class                            |
| Seat              | A physical berth/seat within a coach                                |
| Fare              | Price for a class and stop pair                                     |
| Booking           | A user's order for one trip and one stop pair, holding N seats      |
| Passenger         | A traveller on a booking (and their assigned seat reservation)      |
| SeatReservation   | The claim of one seat for one stop interval on one trip             |
| Payment           | An attempt to pay for a booking via SSLCOMMERZ                      |

Supporting value concepts: `TripId`, `StopSequence`, `Money` (minor units + currency),
`BookingStatus` (`pendingPayment | confirmed | cancelled | expired`),
`ReservationStatus` (`held | confirmed | released | expired`),
`PaymentStatus` (`initiated | succeeded | failed | refunded`).

## Key relationships

- `Train 1—N RouteStop`, `Train 1—N Coach` (template), `Coach 1—N Seat`.
- `Schedule 1—N Trip` (materialized per service date).
- `Trip 1—N Coach 1—N Seat` — inventory is per trip, not per train.
- `Booking 1—N Passenger 1—1 SeatReservation` (one seat per passenger).
- `Booking 1—N Payment` (retries allowed; at most one succeeded).

## Invariants

| #   | Invariant                                                                                    |
| --- | -------------------------------------------------------------------------------------------- |
| I1  | No two active `SeatReservation`s may claim the same seat on the same trip over overlapping stop intervals. |
| I2  | A booking is `confirmed` only after the payment is verified server-side, never from a browser callback alone. |
| I3  | A held reservation has an expiry; expired holds release the seat and expire the booking.       |
| I4  | Prices and seat ids are resolved server-side; client-supplied amounts are ignored.             |
| I5  | Seat count per booking is bounded (limit **TBD**).                                            |
| I6  | A seat can appear at most once per booking.                                                   |
| I7  | Payment callbacks are idempotent: one gateway transaction id maps to at most one payment.     |
| I8  | Cancellation/refund rules are **TBD** and must not be implemented before they are decided.    |

I1 is the invariant that decides the storage strategy (ADR-0002).

## Seat model — undecided (ADR-0002)

**Option A — whole trip.** A seat is sold origin→destination; it cannot be resold. Enforced by
a unique index on `(tripId, seatId)` with `status in (held, confirmed)` plus a transaction.
Simple, but wastes capacity for long routes.

**Option B — segment-based.** A booking has `fromSeq`/`toSeq`; the same seat may be sold again
on a non-overlapping interval. Needs an interval-conflict check (`from < existingTo AND to >
existingFrom`) inside a transaction with isolation guarantees, and index support for the query.
Correct for real railways, harder to prove.

**Option C — segment-based with coach-level fallback** (no seat numbers). Not proposed; listed
only to make the trade-off explicit.

Do not write schema, indexes or conflict queries until this ADR is accepted.

## Undecided domain questions

- Whether trips are materialized ahead of time or generated on demand (and how far ahead).
- Whether schedules are needed at all for the first release.
- Quotas (general/tatkal/ladies…), waitlist/RAC.
- Fare rules (distance-based, class multipliers, child fares).
- PNR format and generation.
- Passenger data required at booking (name, age, gender, ID?).
- Seat selection by user vs automatic assignment.

See `open-questions.md`.
