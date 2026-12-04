# 0020. MVP load and data-volume baseline

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q23.
- Date: 2026-12-04
- Related: NFR-006, NFR-007, Q10 (hosting), A14 (rate-limit numbers)

## Context

NFR-006 (search latency) and NFR-007 (booking latency) need a load target to mean anything, and
rate limits and database sizing need an expected volume. There is no traffic data yet, so the
user chose a conservative launch baseline rather than a growth or deferred target.

## Decision

The MVP is designed and tested against this baseline:

| Dimension              | Target                                  |
| ---------------------- | --------------------------------------- |
| Peak concurrent users  | ~100                                    |
| Search throughput      | ~10 searches/sec at peak                |
| Train runs             | ~20 per day                             |
| Bookings               | ~100,000 per year                       |
| Operational data       | under ~5 GB in year one                 |

Latency targets:

- trip search p95 ≤ 800 ms;
- availability p95 ≤ 400 ms;
- booking creation p95 ≤ 1.5 s, excluding the gateway round-trip.

Sizing consequences: one API instance is sufficient at launch, with horizontal scale-out
possible; the MongoDB replica set can start on a small managed tier; the connection pool is sized
for ~100 concurrent users, not ~1,000.

The baseline is revisited when a dimension is exceeded for a sustained period, or when real
traffic shows the assumptions are wrong. Per-endpoint rate-limit numbers remain open under A14;
this baseline informs them but does not set them.

## Consequences

- Load tests and capacity checks target ~100 concurrent users and ~10 searches/sec.
- The design does not pre-build for the growth tier (no sharding, read replicas or cache).
- Occupancy growth must still be validated against this baseline; a fully sold long run can hold
  many segment documents even at 20 runs/day.
- If launch traffic is much lower, the baseline is safe but over-provisioned; if it is much
  higher, sizing is revisited before launch.

## Rejected alternatives

- **Growth baseline (~1,000 concurrent, ~1M bookings/year).** More headroom, but drives
  premature database and connection-pool sizing.
- **No numbers.** Leaves NFR-006/007, rate limits and load tests unverifiable.
