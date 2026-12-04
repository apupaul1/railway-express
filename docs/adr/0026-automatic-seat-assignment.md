# 0026. Automatic seat assignment only

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q13.
- Date: 2026-12-04
- Related: ADR-0002 (segment seats), ADR-0025 (booking limits), Q21 (seat blocking), Q25
  (mixed class), `05-api-specification.yaml`

## Context

The passenger could choose seats, let the server assign them, or both. The seat model stores
coaches and an ordered seat list but has **no row/column/type layout metadata**, so a true coach
map cannot be rendered. Manual selection would also need a seat picker and a rule for partial
availability. The user chose automatic assignment for the MVP.

## Decision

1. **No seat selection.** The passenger chooses the journey, class and number of travellers
   (1–6). The server assigns one seat per passenger.
2. **Contract.** `POST /api/v1/bookings` does not accept a `seats` field; unknown fields are
   rejected (ADR-0015). The response still returns the assigned seats (`SeatReservation` with
   coach code, seat label and seat id). The seat-map endpoint and its schemas are removed from
   the MVP contract; class-level availability counts remain.
3. **Assignment rule.** Within the booking's class and journey, the service picks available seats
   in a deterministic order: coach order as stored on the run, then seat order as stored in that
   coach. It prefers to fill one coach before using the next, so a booking is usually seated
   together. There is no guarantee of togetherness and no window/aisle/berth preference.
4. **Transaction.** Candidate selection happens inside the same transaction as the claim. A
   duplicate key or write conflict aborts and retries the whole transaction with fresh
   availability, bounded (for example three attempts). After the bound, the request fails with
   `409 SEAT_UNAVAILABLE`; it never retries forever.
5. **Count invariant.** The number of assigned seats equals the number of passengers. Partial
   assignment is impossible: the transaction either claims all seats or none.
6. **Out of MVP.** Seat preferences, seat maps, seat blocking by passengers, and manual
   re-seating. Seat blocking for maintenance remains Q21.

## Consequences

- Checkout is simpler and works with the current data model; no fake coach layout is shown.
- Passengers cannot pick a window or a specific berth. This must be stated in the UI and support
  copy; it is a product limitation, not an error.
- The assignment order depends on stored coach/seat order, so admin seat entry order becomes
  meaningful. The UI/import must present seats in the intended order.
- Because the first available seats are chosen deterministically, concurrent bookings contend for
  the same seats; bounded retries absorb this, and the unique occupancy index remains the final
  guarantee.
- Removing the seat-map endpoint reduces the contract surface and the frontend work.
- Adding manual selection later means restoring a seat-map read and an optional `seats` field; the
  claim algorithm already supports explicit seats.

## Rejected alternatives

- **Manual selection required.** Needs a seat picker and layout data the model does not have.
- **Both manual and automatic.** Best UX but doubles the checkout paths and needs an allocation
  policy for the automatic branch.
- **Random assignment.** Non-deterministic and untestable; no benefit over ordered assignment.
