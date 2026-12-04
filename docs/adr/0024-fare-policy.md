# 0024. Fare policy: stop-pair matrix, 50% child fare

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q4.
- Date: 2026-12-04
- Related: ADR-0011 (catalog owns fares), ADR-0020 (load baseline), Q5 (payment currency),
  Q11 (fare administration), Q16 (passenger PII)

## Context

FR-022/FR-024 require a server-authoritative price, but the basis was open: distance formula or
price matrix, child fares, rounding, and whether a journey is priced as one through fare or as a
sum of segments. The `fares` collection already anticipated a matrix keyed by
`(trainId, travelClassId, fromStopSeq, toStopSeq, validFrom)`. The booking flow snapshots the
resolved amount per passenger, so the policy can change later without rewriting history.

## Decision

1. **Price source.** Fares come from the `fares` matrix. Each row prices exactly one
   `(train, travelClass, fromStopSeq, toStopSeq)` pair and is valid from `validFrom` (`validTo`
   optional).
2. **Through fare.** A booking's journey is priced by one exact stop-pair row. Fares are **not**
   summed across segments. If no row matches the journey, stop pair, class and service date, the
   booking cannot be created and the API returns `409 FARE_UNAVAILABLE`.
3. **Validity.** The applicable row is the one whose `validFrom <= serviceDate` and whose
   `validTo` is null or `>= serviceDate`. More than one applicable row is a configuration error
   and must fail the request rather than pick arbitrarily.
4. **Child fare.** A passenger aged 3–11 inclusive pays **50% of the adult fare, rounded to the
   nearest whole taka, with a minimum of ৳1**. Age 12+ pays the adult fare. Age is required for
   every passenger and must be an integer 3–120.
5. **Under 3.** Children under 3 are **not bookable** in the MVP; they do not occupy a seat and
   have no booking or fare record. There is no infant/lap passenger type.
6. **Seats.** Every booked passenger occupies exactly one seat. Passenger count equals seat count,
   and the existing one-seat-per-passenger rule is unchanged.
7. **Server authority.** The client sends no prices. The server resolves each passenger's fare,
   computes `totalAmountMinor` as the sum of passenger fares, and stores the per-passenger
   snapshot. Client-supplied amounts are ignored.
8. **No extras.** No taxes, booking fees, promo codes, group discounts or round-trip discounts in
   the MVP. Currency is `BDT` in poisha (minor units); Q18 keeps the operator single-country.
9. **Historical stability.** A later fare change never alters an existing booking; the snapshot on
   the booking is authoritative. Cancellation/refund amounts are governed by D4, not this ADR.

## Consequences

- Pricing is explicit and auditable: an operator can see the exact row that produced an amount.
- The matrix grows with the square of the route's stop count. A 100-stop route has up to 4,950
  ordered pairs per class; not every pair has to be sellable, but every sellable pair needs a row.
  Fare administration (Q11) must support bulk entry or import, and unlisted pairs are simply not
  bookable.
- Child rounding can make a child fare slightly more than exactly half (e.g. ৳101 adult → ৳51
  child); this is intentional and must be shown as a per-passenger line, not recomputed in the UI.
- A missing or duplicated fare row blocks sales for that pair; monitoring should surface
  `FARE_UNAVAILABLE` rates.
- The booking contract requires `age`; forms must collect it and validators must reject ages below
  3 instead of silently pricing them as children.
- Distance-based pricing remains possible later by backfilling the matrix; no booking data changes.

## Rejected alternatives

- **Distance-based formula.** Fewer rows, but needs per-class km rates, a rounding rule and much
  more validation before amounts can be trusted.
- **Sum of per-segment fares.** Makes every intermediate stop a pricing unit and produces amounts
  that do not match a published through fare.
- **Adults only.** Simpler, but the user chose the standard 50% child fare.
- **Free under-3 passengers with a seat.** Breaks the one-seat-per-passenger and revenue
  assumptions; under-3 travel stays outside the system for the MVP.
