# 0013. MongoDB with the native driver replaces PostgreSQL + Prisma

- Status: **Accepted — user-directed 2026-12-03.** Supersedes ADR-0012 and re-adopts the
  replica-set requirement of ADR-0005. Amends the enforcement mechanism stated in ADR-0002.
- Date: 2026-12-03
- Related: ADR-0002 (segment-based seats), ADR-0005 (transactions + replica set),
  `04-database-design.md`

## Context

ADR-0012 moved the system of record from MongoDB to PostgreSQL + Prisma. The user has now
fixed the approved stack as Next.js/TypeScript, shadcn/ui + Tailwind CSS, Express/TypeScript,
**MongoDB**, BetterAuth, SSLCOMMERZ, with **no ORM and no Prisma**. The change is recorded here
rather than applied silently.

The hard constraint is unchanged: duplicate and overlapping seat reservations must be
impossible (AGENTS.md rule 7). PostgreSQL enforced that with an exclusion constraint over
`int4range(from_stop_seq, to_stop_seq)`. MongoDB has no range-exclusion constraint, so the
mechanism has to be replaced without weakening the guarantee.

## Options considered

- **Keep PostgreSQL + Prisma.** Rejected: contradicts the user's explicit stack decision.
- **MongoDB with a read-then-write overlap check.** Rejected: the guarantee would depend on
  application discipline and transaction retries, which is "unlikely" rather than "impossible".
- **MongoDB with a per-seat document holding an array of occupied segments, updated with a
  conditional `$nin`/`$addToSet`.** Workable and compact, but the proof rests on one
  single-document update per seat and needs extra care when releasing or partially releasing a
  booking. Harder to explain and audit than a unique key.
- **MongoDB with one document per (run, seat, segment), unique by `_id`.** Chosen: the database
  rejects a second active claim for the same seat and segment with a duplicate-key error. The
  decomposition of a journey into segments makes the exclusion check an equality check.
- **MongoDB with an ODM (Mongoose).** Rejected: the user asked for no ORM; the official
  `mongodb` driver is sufficient and keeps the domain free of schema-builder types.

## Decision

- MongoDB is the system of record. Data access uses the official `mongodb` driver; there is no
  ORM, ODM or Prisma. Collection access lives in `*.model.ts`; the internal layout is ADR-0018.
- A seat claim is stored as one document per **journey segment**: `_id` is
  `"<trainRunId>:<seatId>:<segmentSeq>"` and is unique by construction. A journey
  `[fromStopSeq, toStopSeq)` inserts segments `fromStopSeq … toStopSeq-1` inside a transaction.
  A second claim on any of those keys fails with duplicate key (`11000`); the whole booking
  transaction aborts, so no partial seat set is committed.
- Booking creation, payment confirmation, expiry and cancellation use multi-document
  transactions. MongoDB therefore runs as a **replica set**: Atlas (or another managed
  replica set) in deployed environments, a single-node replica set locally and in CI.
- At most one `succeeded` payment per booking is enforced by a partial unique index on
  `payments {bookingId}` where `status = "succeeded"`. PNR uniqueness is a partial unique index
  on non-null `pnr`.
- Cross-collection references (foreign keys) do not exist. Integrity comes from immutable
  snapshots (a run embeds its stops and inventory), collection-level `$jsonSchema` validators,
  unique indexes, and use-case checks inside the transaction.
- Indexes and validators are created by versioned, reviewed migration scripts run by the
  deployment pipeline. There is no schema auto-sync.
- ADR-0005's replica-set requirement is back in force. ADR-0002's segment model is unchanged;
  only its stated enforcement mechanism is replaced by the per-segment occupancy key above.

## Consequences

- The core invariant remains a database guarantee under concurrency, with a different error
  shape: duplicate key rather than a PostgreSQL exclusion violation. Both map to
  `409 SEAT_UNAVAILABLE`.
- Claim writes multiply by journey length: a booking of *s* seats over *k* segments inserts
  *s × k* occupancy documents (bounded by the route's maximum of 100 stops and the seat limit).
  Occupancy rows are deleted when a hold expires or is released; they are not kept as history.
- Availability is a set difference: seats in the run/class minus the distinct seats occupied
  for the requested segments. It is advisory, as before (AV-6).
- Local development and CI need a replica set, not a standalone `mongod`.
- There is no ORM to generate types or migrations. Document mapping is hand-written and
  covered by repository tests; the cost is more boilerplate, the benefit is full control of
  queries and indexes.
- Read models (trip search, run lists) must avoid returning the full embedded inventory;
  projections are part of the design.
- `04-database-design.md` is rewritten; `01-requirements.md`, `03-architecture.md`,
  `conventions.md`, `README.md`, `roadmap.md` and `AGENTS.md` are updated in the same change.

## Rejected alternatives

- **Re-introduce an ORM/ODM "just for mapping".** Rejected by the explicit no-ORM decision.
- **Application-level overlap checks only.** Rejected by rule 7.
- **Per-seat occupancy arrays instead of per-segment documents.** Not chosen; see Options.
- **Two databases (MongoDB + PostgreSQL).** Rejected as unnecessary infrastructure.

## Follow-ups

- Choose the driver version and a UUIDv7 generation approach at stage 1.
- MongoDB hosting/topology: Atlas M0 in Mumbai for now (ADR-0022), paid tier before payments.
- Decide a retention/archival policy for released occupancy documents at stage 5.
- Confirm that the 100-stop route bound and 30 × 200 coach/seat bound keep run documents well
  below the 16 MB document limit (they do; see `04-database-design.md` §9).
