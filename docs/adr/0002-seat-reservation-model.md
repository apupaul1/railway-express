# 0002. Seat reservation model

- Status: **Accepted — segment-based (option B), user-directed 2026-12-03.** The enforcement
  mechanism in the Decision section is amended by ADR-0013 (MongoDB per-segment occupancy key).
- Date: 2026-12-03
- Related: invariant I1 in `domain-model.md`; storage in `04-database-design.md`

## Context

Rule 7 requires that duplicate and *overlapping* seat reservations be impossible. "Overlapping"
only matters if a seat can be sold more than once on different parts of the same route. The
choice determines the schema, the index strategy and the conflict check.

## Options

**A. Whole-trip sale.** Booking covers the seat from origin to destination.
Conflict check: none needed beyond existence. Enforcement: unique partial index on
`(tripId, seatId)` where status ∈ {held, confirmed}, plus a transaction. Simplest and easiest
to prove correct; loses capacity on long routes and cannot express partial journeys well.

**B. Segment-based resale.** Reservation stores `fromSeq`/`toSeq`. Same seat may be sold again
when intervals do not overlap. Enforcement: inside a transaction, query active reservations for
`(tripId, seatId)` with `fromSeq < requestedTo AND toSeq > requestedFrom`; rely on transaction
isolation/retry plus an index on `(tripId, seatId, status)`. Requires a documented concurrency
proof and tests under parallel attempts. Behaviour under MongoDB's default read concern must be
verified explicitly (snapshot vs. write conflicts on the same documents).

## Decision

**Option B — segment-based resale.** A reservation stores a half-open stop interval
`[fromSeq, toSeq)`, and two active claims on the same `(TrainRun, Seat)` may coexist when their
intervals do not overlap. Enforcement is a single database exclusion constraint (PostgreSQL,
`04-database-design.md` §3.6), not an application check.

Option A remains expressible without a schema change: every journey becomes `[0, n-1)`.

## Consequences

- Same seat, non-overlapping journeys: allowed (e.g. `[0,2)` and `[2,4)`).
- Same seat, overlapping journeys: impossible, enforced by the database under concurrency.
- A seat's availability depends on the journey; "seats left" is always journey-scoped.
- Turnaround buffer between adjacent journeys is still policy (Q21): with no buffer, `[0,2)` and
  `[2,4)` may be sold back-to-back.

## Follow-ups

- Q21: turnaround/cleaning buffer.
- Confirm boarding/alighting at intermediate stations is in scope (it now is, by construction).
