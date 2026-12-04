# 0021. Vercel serverless backend; Cron for background work

- Status: **Accepted — user-directed 2026-12-04.** Resolves the backend-host part of Q10.
  Supersedes ADR-0009.
- Date: 2026-12-04
- Related: ADR-0005 (MongoDB transactions), ADR-0007 (cookies/CSRF), ADR-0014 (separate
  deployments), ADR-0020 (load baseline), ADR-0023 (`*.vercel.app` domains), Q10 (MongoDB
  hosting/region)

## Context

The user chose Vercel serverless for the Express backend. There is no long-lived process, so the
in-process scheduler and database lease from ADR-0009 cannot run. Serverless also changes
connection pooling, cold-start behaviour and shutdown assumptions. MongoDB still requires a
replica set for transactions (ADR-0005/0013).

## Decision

1. **Deployment.** The backend is its own Vercel project with `backend/` as the Root Directory
   (ADR-0014). A thin serverless entry exports the Express app as the request handler; there is
   no `app.listen` in production. Local development keeps a normal listening server.
2. **Database connection.** One `MongoClient` per function instance, cached across invocations in
   module scope. Never connect per request. Use a small `maxPoolSize` (single digits per
   instance), connection and server-selection timeouts, and TLS. MongoDB is a managed replica set
   (Atlas or equivalent) so transactions work.
3. **Background work.** ADR-0009 is superseded. There is no in-process scheduler and no database
   lease. The hold sweep and other periodic work run as **Vercel Cron** jobs calling an
   authenticated internal endpoint (for example `POST /internal/jobs/hold-sweep`) with a secret
   header. The endpoint is idempotent and uses the same conditional updates as before. Because the
   unique occupancy key remains until the sweep deletes it, an expired-but-unswept hold still
   blocks a claim. The sweep must therefore run within the hold TTL; if the plan cannot do that,
   add lazy reclaim to the claim path before stage 5, or use an external scheduler.
4. **Cron frequency.** The hold sweep must run often enough that an expired hold does not block a
   seat for a user-visible period. If the Vercel plan cannot run minute-level Cron, use an
   external scheduler hitting the same authenticated endpoint. This is a deployment requirement,
   not an optional tuning knob.
5. **Function limits.** Keep transactions and handlers short. Respect the plan's maximum function
   duration and payload size; no long-running batch inside a request. Large sweeps are paged.
6. **Cold starts.** Validate env config at module initialisation and fail the invocation on bad
   config. Connect lazily and keep the bundle small. Cold-start latency is accepted.
7. **Shutdown.** There is no graceful drain. Every write path must be idempotent and safe if an
   invocation is terminated; transactions either commit or abort.
8. **Domains and cookies.** The deployments stay on their own `*.vercel.app` hostnames, which are
   cross-site. The session cookie is therefore `SameSite=None; Secure` and CSRF protection is
   mandatory (ADR-0023). ADR-0007's `SameSite=Lax` preference only returns if custom subdomains of
   one registrable domain are adopted later.

## Consequences

- No scheduler process, no lease, no worker deployment; periodic work is an authenticated HTTP
  endpoint invoked by Cron.
- Connection pools are per function instance, so total Atlas connections scale with concurrency.
  Monitor and cap `maxPoolSize`; serverless concurrency can exhaust a small database tier.
- Cron authentication, retries and idempotency are production-critical.
- Cold starts add latency to the first request per instance.
- The backend cannot rely on in-memory state, timers or graceful shutdown.
- MongoDB hosting, region and tier: Atlas M0 in Mumbai, Vercel functions in `bom1` (ADR-0022).
- Cross-site `*.vercel.app` hostnames make CSRF and third-party-cookie behaviour production risks
  (ADR-0023).

## Rejected alternatives

- **Long-running Node host.** Would keep ADR-0009, but the user chose Vercel serverless.
- **In-process scheduler on Vercel.** Functions are frozen or terminated between requests; timers
  are not reliable.
- **Queue/worker (Redis, BullMQ, SQS).** New infrastructure with no MVP need; Cron covers the
  periodic work.
