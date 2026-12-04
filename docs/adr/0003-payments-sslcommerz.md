# 0003. Payments via SSLCOMMERZ

- Status: Accepted (gateway choice). Integration details open.
- Date: 2026-12-03
- Deciders: user

## Context

Bookings require online payment. The user selected SSLCOMMERZ as the provider.

## Decision

All payments go through SSLCOMMERZ. The API is the only party that initiates payments and
verifies them. The browser redirect is treated as untrusted UI only.

## Consequences

- Need a server-side "verify/validate" call after redirect and a server-to-server IPN endpoint.
- Gateway transaction id must be stored with a unique index for idempotency (I7).
- Amounts are recomputed server-side; the gateway amount is compared to the stored amount (I4).
- Sandbox credentials required before stage 6.
- Refunds and partial refunds are not designed yet.

## Open follow-ups

- Q5: sandbox credentials, IPN configuration, allowed success/fail/cancel URLs, refund policy.
- Whether payment attempts are retried on the same booking or create a new one.
