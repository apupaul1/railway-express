# 0019. Admin bootstrap and role grants via manual database edit

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q24.
- Date: 2026-12-04
- Related: ADR-0011 (modules), ADR-0017 (separate identities), Q11 (admin scope)

## Context

Q24 asked how the first administrator is created and who can grant admin afterwards. The options
were a one-time CLI grant, seeding an admin from environment variables at boot, or a manual
database edit. The user chose the manual database edit: no bootstrap tooling, no default
credentials and no role-management UI in the MVP.

## Decision

- There is **no self-service admin sign-up, no admin role API and no bootstrap seed script**.
- The first admin is created by signing up normally, then inserting one document into
  `userRoles` with the exact BetterAuth user id:

  ```js
  db.userRoles.insertOne({
    _id: "<uuidv7>",
    userId: "<better-auth user id>",
    role: "admin",
    createdAt: new Date()
  })
  ```

- The account is identified by **`userId`, not email**, because ADR-0017 allows an email+password
  account and a Google account with the same email to coexist. Granting by email would be
  ambiguous.
- Later admins are granted and revoked the same way. `UQ { userId, role }` makes a duplicate
  insert fail; `IX { role }` supports admin lookups.
- The runbook is: read the user id from the BetterAuth `user` collection, insert the role, sign
  in, confirm an admin-only endpoint succeeds. Offboarding removes the document.
- Catalog, inventory and booking administration remain separate admin service methods; role
  changes are out-of-band and are not part of the admin HTTP surface.

## Consequences

- The operator needs direct database access. No CLI or UI is built for this.
- There is no audit trail beyond `createdAt`; who made the change is recorded outside the system
  (change log / ticket).
- A typo in `userId` creates an orphan role that grants nothing. The runbook includes verifying
  the admin endpoint after the insert.
- No default admin password exists, so there is nothing to leak.
- If admin management becomes frequent, revisit this with a proper role API in a new ADR.

## Rejected alternatives

- **One-time CLI grant.** Safer and auditable, but the user chose the manual edit.
- **Seed admin from environment variables at boot.** Keeps a bootstrap password in the
  environment and risks default-credential mistakes.
- **Admin UI for role management.** Out of MVP scope; increases the privileged surface.
