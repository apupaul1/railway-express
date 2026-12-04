# 0011. Module boundaries and in-process communication

- Status: **Accepted — user-directed 2026-12-04.**
- Date: 2026-12-03

## Context

ADR-0001 chose a modular monolith but left enforcement to convention. Seat reservation touches
inventory, bookings and payments, so undirected module coupling would quickly recreate a
distributed-transaction problem inside one process.

## Decision

Modules: `auth`, `users`, `catalog`, `inventory`, `booking`, `payment`, `admin`.

Internal file layout is governed by ADR-0018 (flat `routes`/`controller`/`service`/`model`);
this ADR governs boundaries between modules.

1. **Data ownership.** Each module owns its collections. No module reads or writes another
   module's collections, models or repositories.
2. **Public surface.** A module exposes services and read DTOs only. Types from `*.model.ts`
   are not exported across modules.
3. **Dependency direction.** One-way, acyclic:
   `admin → {booking, inventory, catalog}`, `payment → booking`,
   `booking → {inventory, catalog}`, `inventory → catalog`, `auth → users`.
   Nothing depends on `admin`.
4. **Communication.** Synchronous in-process calls through the public service. No event bus,
   mediator or message broker in the MVP.
5. **Cross-module transaction.** When an invariant spans modules (booking + seat claims), the
   use case passes one unit-of-work/transaction context explicitly to the called services.
   Participants never open a nested transaction.
6. **Post-commit effects** (email, audit) run after commit and are best-effort. Anything that
   must not be lost (money-affecting) is persisted as state, not queued in memory; durable
   outbox is deferred until a concrete requirement appears.
7. **Shared kernel** is limited to primitives: `Money`, `Clock`, ids, `Principal`, error base
   types. No shared business rules.

## Consequences

- Modules are extractable later, but only if boundaries stayed honest.
- Circular imports are a defect; enforce with lint/review.
- Some cross-module read composition happens in the caller (`admin`, search endpoints), at the
  cost of an extra service call — accepted over shared collections.

## Rejected alternatives

- **Shared collections / "just query it"**: destroys ownership and makes module extraction
  impossible.
- **Domain events for all cross-module flow**: harder to trace and to keep transactional in a
  monolith; revisit only with a concrete asynchronous requirement.
