# 0001. Modular monolith backend, two deployables

- Status: Accepted
- Date: 2026-12-03
- Deciders: user

## Context

The system is a ticketing product with a small team, one domain, and a hard correctness
requirement around seat inventory. Microservices would add network boundaries and distributed
transactions before any module boundary is proven.

## Options considered

1. Modular monolith API + separate web app (chosen)
2. Single Next.js app with route handlers
3. Microservices per domain

## Decision

One Express API deployment composed of modules with enforced internal boundaries, and one
Next.js deployment. One repository.

## Consequences

- Cross-module changes stay in one transaction and one deploy.
- Module boundaries must be enforced by review and folder rules, not by the network.
- Either deployable can scale independently; the API is the only owner of the database.
- Shared code is a risk: no `packages/shared` until duplication is proven (open question Q12).

## Open follow-ups

- ADR-0006: whether the browser talks to the API directly.
