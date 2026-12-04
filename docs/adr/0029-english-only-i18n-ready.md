# 0029. English-only interface, i18n-ready

- Status: **Accepted — user-directed 2026-12-04.** Resolves Q15.
- Date: 2026-12-04
- Related: ADR-0023 (deployment), ADR-0024 (BDT fares), Q18 (operator identity/branding)

## Context

Q15 asked whether the MVP ships English only or English + Bangla. The product serves Bangladesh, so
Bangla is a plausible future requirement, but translating every screen, error message and
acceptance scenario doubles copy work at launch. The choice determines routing, formatting and how
strings are authored in the web app (stage 7).

## Decision

1. **One locale at launch: English (`en`).** No language switch, no locale-prefixed routes, no
   `Accept-Language` negotiation.
2. **Copy is externalised from the start.** User-facing strings live in message files keyed by
   identifier; components never hard-code sentences. Adding `bn` later is a translation and
   routing change, not a component rewrite.
3. **Formatting is fixed and explicit.** Dates and times render in Asia/Dhaka, money in BDT with
   the `৳` symbol and tabular numerals, and the locale tag is `en-BD` where a locale is required.
   Server values are the source of truth; the UI never re-computes times or amounts.
4. **API messages stay English.** Error `message` values are safe, English, and displayable; the
   UI may replace them with its own keyed copy while keeping `requestId`.
5. **No translated API content.** Station and class names come from the catalog as single strings.
   The MVP stores one name per entity; bilingual names are a future catalog change, not a UI
   concern.
6. **Right-to-left is out of scope.** Bangla is left-to-right; no RTL layout work is planned.

## Consequences

- Launch scope stays small: one copy deck to review, one set of acceptance scenarios.
- Because strings are keyed from day one, a later Bangla launch needs translation review and a
  locale route, but no logic changes.
- Station/class names will read as the operator entered them; if Bangla names are needed, the
  catalog needs an additive bilingual field with its own migration and admin input.
- `৳` and tabular numerals must be available in the chosen font; a fallback font is required for
  the currency glyph.
- Error copy in Bangla, if added later, must keep `requestId` visible.

## Rejected alternatives

- **English + Bangla at launch.** Better local fit, but doubles copy, review and test work for an
  MVP that is still defining its core flows.
- **Bangla primary.** Largest translation surface, and the team's contracts and docs are English.
- **No externalised strings.** Would force a component rewrite when a second language is added.
