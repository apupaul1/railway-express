# 0009. In-process background jobs, no queue or separate worker

- Status: **Superseded by ADR-0021** (Vercel serverless; Cron replaces in-process jobs).
- Date: 2026-12-03

## Context

Three responsibilities are not request-driven: expiring unpaid holds (FR-049), reconciling
payments whose outcome is unknown (FR-059/PAY-8), and retrying refunds (REF-3). The engineering
brief says to avoid unnecessary infrastructure; there is no approved queue or worker in the stack.

## Decision

- Background work runs inside the API process on a scheduler started with the app.
- A database-backed lease ensures a single active runner across API replicas; the lease is
  renewed and released on shutdown.
- Every job is **idempotent and conditional** (state transition guarded by current state), so a
  duplicated or delayed run cannot corrupt state.
- Jobs are batched with bounded page sizes and never hold a transaction across network calls.
- No Redis, no BullMQ, no separate worker deployment in the MVP.

## Consequences

- At most one runner executes jobs; if the lease holder dies, another instance takes over after
  the lease expires. Job latency therefore has a worst-case delay (acceptable for expiry).
- Long jobs could compete with request traffic; keep batches small and measure.
- When job volume, duration or reliability demands isolation, extract a worker **then**, behind
  the same idempotent job contracts. That would be a new ADR, not a rewrite.

## Rejected alternatives

- **External cron calling an admin endpoint**: requires credentials and operational setup for
  the same in-process work.
- **Queue/worker (Redis, BullMQ, SQS)**: new infrastructure with no MVP need.
