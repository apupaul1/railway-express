# 0005. MongoDB transactions and replica set

- Status: **Re-adopted by ADR-0013.** Was superseded by ADR-0012, which ADR-0013 in turn
  supersedes; the replica-set requirement applies again.
- Date: 2026-12-03

## Context

Booking, payment confirmation and cancellation each touch several documents. Rule 6 requires
transactions for these. MongoDB multi-document transactions require a replica set (or sharded
cluster); a standalone `mongod` cannot run them.

## Decision

- MongoDB is always run as a replica set: Atlas in deployed environments, a single-node replica
  set locally (`--replSet rs0` + `rs.initiate()`).
- Transactions are opened in the service layer via a transaction context; models call
  `withTransaction` (internal layout per ADR-0018).
- Retry on `TransientTransactionError` / `UnknownTransactionCommitResult` with a bounded retry
  policy; never retry business rejections.
- Single-document writes do not use transactions.
- Integration tests run against a real replica set.

## Consequences

- Local setup has one extra step; CI must provide a replica set.
- Transaction scope must be short and must not contain network calls (no SSLCOMMERZ request
  inside a transaction). Payment is verified first, then the confirmation transaction runs.
- Write conflicts surface as retries, not as silent double bookings; concurrency tests are
  mandatory for stage 5.

## Rejected alternatives

- Standalone Mongo + application-level locks: no durability guarantee on crash.
- Optimistic versioning alone: workable but more code paths to prove; revisit only if
  transaction contention is measured to be a problem.
