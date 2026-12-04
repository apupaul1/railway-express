# 0022. MongoDB Atlas free tier in Mumbai (temporary)

- Status: **Accepted — user-directed 2026-12-04.** Resolves the database part of Q10.
- Date: 2026-12-04
- Related: ADR-0005/0013 (replica set, transactions), ADR-0021 (Vercel serverless), ADR-0020
  (load baseline), Q10 (domains)

## Context

The backend runs on Vercel serverless (ADR-0021), so MongoDB must accept many short-lived
connections from function instances and still provide multi-document transactions. The user chose
the Atlas free tier for now and the Mumbai region.

## Decision

- **Hosting:** MongoDB Atlas, free tier (M0) initially. M0 is a replica set, so transactions and
  the per-segment occupancy guarantee work.
- **Region:** Atlas `ap-south-1` (Mumbai); Vercel functions run in `bom1` (Mumbai). Keeping them
  in the same region avoids cross-region round-trips on every query and transaction.
- **Connections:** one cached `MongoClient` per function instance with a small `maxPoolSize`
  (single digits) and short server-selection/connection timeouts. Monitor Atlas connection usage;
  serverless concurrency can exhaust the free-tier limit.
- **Environments:** separate databases per environment. Local development and integration tests
  use a local single-node replica set (`--replSet rs0`); Atlas M0 is for deployed environments.
- **Backups/SLA:** the free tier has limited backup and no production SLA. This is accepted for
  now, not for launch.

## Upgrade triggers

Move to a paid Atlas tier before production launch, or earlier if any of these occurs:

- storage approaches the free-tier limit (plan for under ~70% used);
- connection usage approaches the free-tier cap under normal concurrency;
- p95 latency misses the NFR-006/007 targets (ADR-0020);
- payments go live (stage 6): backups/PITR are mandatory, so a paid tier is required by then;
- backups, point-in-time recovery or an SLA become a requirement.

The upgrade is a configuration change, not a schema change.

## Consequences

- Cheapest possible start, with a real replica set and transactions.
- Free-tier storage is small; 100k bookings/year plus segment occupancy documents may outgrow it
  within year one. Growth must be watched from the first deploy.
- Connection limits are the more immediate risk under serverless concurrency; the pool must stay
  small and the function concurrency must be capped.
- No production backup guarantee until the tier is upgraded.
- Mumbai keeps database latency low for Bangladesh users and matches the Vercel function region.

## Rejected alternatives

- **Atlas dedicated tier from day one.** Safer for production, but the user chose the free tier
  for now; the upgrade triggers above bound the risk.
- **Self-hosted replica set.** Adds backups, TLS, upgrades and failover to the MVP's operational
  burden.
- **US East or Singapore.** US East adds cross-region latency; Singapore was not chosen.
