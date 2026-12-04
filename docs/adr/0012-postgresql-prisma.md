# 0012. PostgreSQL + Prisma replace MongoDB

- Status: **Superseded by ADR-0013 (MongoDB, no ORM).** Accepted 2026-12-03, kept for history.
- Date: 2026-12-03
- Related: ADR-0002 (now accepted as segment-based), `04-database-design.md`

## Context

The original stack selected MongoDB with application-level overlap checks (ADR-0005). The user
directed the database design to use PostgreSQL with Prisma. That changes the approved stack, so
it is recorded here rather than applied silently.

## Decision

- PostgreSQL is the system of record; Prisma is the only data-access layer.
- Seats are sold per journey segment (ADR-0002, option B).
- Overlap is enforced by a PostgreSQL exclusion constraint on
  `(train_run_id, seat_id, int4range(from_stop_seq, to_stop_seq))` for active claims, using
  `btree_gist`.
- At most one `succeeded` payment per booking is enforced by a partial unique index.
- Schema changes go through Prisma migrations; constraints Prisma cannot express (CHECK, EXCLUDE,
  partial/expression indexes) are added as custom SQL inside those migrations.

## Consequences

- The core invariants (no overlapping reservation, one successful payment, unique PNR) become
  database guarantees instead of application discipline. This is a net correctness gain under
  concurrency.
- `prisma db push` is forbidden for shared environments; every migration is reviewed, including
  raw SQL.
- `btree_gist` must be enabled; the exclusion constraint cannot be deferred, so bulk inventory
  operations must be ordered and retried.
- MongoDB-specific statements in `AGENTS.md`, `01-requirements.md`, `03-architecture.md` and
  `conventions.md` are updated to PostgreSQL/Prisma. ADR-0005 and its replica-set requirement no
  longer apply.
- Local development needs a PostgreSQL instance instead of a single-node replica set.

## Rejected alternatives

- **Keep MongoDB and simulate overlap checks**: rejected by the user's direction; also weaker
  (needs transactions plus re-check discipline, no declarative guarantee).
- **PostgreSQL with a hand-written query layer (no Prisma)**: not chosen; Prisma is the agreed
  ORM, with raw SQL reserved for constraints and overlap queries.
- **Add both databases**: rejected as unnecessary infrastructure for this domain.

## Follow-ups

- Choose the Prisma version and UUID generation strategy at Stage 1.
- Confirm the PostgreSQL hosting provider alongside Q10.
