# 06. UI/UX design — Railway Ticket Booking System

Status: **Draft for approval.** Design only. No React components, route handlers, API changes or
schemas are implemented. The API contract in `05-api-specification.yaml` is treated as fixed;
where a screen needs data the contract does not expose, it is listed in §14 rather than invented.

Sources: `01-requirements.md` (roles, FR/NFR, acceptance criteria), `02-domain-model.md`
(segment seats, hold/payment lifecycles), `03-architecture.md` (direct cookie auth, module
boundaries), `05-api-guide.md`, `05-api-specification.yaml`, `conventions.md`, ADR-0002/0007/0012.

Design defaults proposed here are **not approvals**. Business-dependent items remain in
`open-questions.md` and are mapped in §15.

---

## 1. The experience in one paragraph

A passenger searches a dated journey, compares departures and classes, chooses seats (or asks
the system to choose), enters passenger details, and holds the seats by creating a booking. They
then pay on SSLCOMMERZ, return to a page that checks the server, and receive a confirmed booking
with a PNR once verification succeeds. The interface is schedule-first: departure and arrival
times, the route, the class and the total are visible at every step. Colour is used for state,
not decoration. Nothing in the browser may imply that a seat is held, a price is final, or a
payment succeeded before the API says so.

The administrator experience is a small operations console: create reference data, define a
route, publish dated runs with coaches and seats, and confirm the result appears in search.
Admin scope is deliberately narrow because Q11 and fare policy (D2) are unresolved.

---

## 2. Design direction

### 2.1 Principles

| #   | Principle                   | Consequence                                                                                                                                  |
| --- | --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Schedule first**          | Time, duration, route and fare are the largest content on results and trip pages.                                                            |
| 2   | **No false certainty**      | Availability is labelled advisory; seats are held only after booking creation; payment is "confirmed" only after server verification.        |
| 3   | **One decision per screen** | Search → choose train → choose seats → passengers → pay → confirm. No payment fields appear before the total is known.                       |
| 4   | **Server is truth**         | The UI never computes a price, availability count, seat status or booking state. It renders API values and forwards choices.                 |
| 5   | **Recover, do not restart** | Sign-in, seat conflicts, rate limits and network errors preserve the draft and explain the next action.                                      |
| 6   | **Accessible by default**   | Keyboard, screen reader, zoom and 360 px mobile are part of the design, not a later pass.                                                    |
| 7   | **Calm railway**            | Generous whitespace, crisp type, a route-line motif, restrained colour. No gradients-on-everything, no stock photography, no urgency tricks. |

### 2.2 Visual language

Provisional until operator branding is decided (Q18). The palette uses semantic tokens so the
brand can change without redesigning components. Implementation will use shadcn/ui + Tailwind in
stage 7; this document specifies behaviour and visual intent, not component code.

| Token           | Proposed value             | Use                                      |
| --------------- | -------------------------- | ---------------------------------------- |
| `bg`            | `#F6F7F4` warm paper       | Page background                          |
| `surface`       | `#FFFFFF`                  | Cards, sheets, sticky bars               |
| `ink`           | `#12231D` deep green-black | Primary text                             |
| `muted`         | `#5C6B64`                  | Secondary text, metadata                 |
| `primary`       | `#0B6B57` rail green       | Primary actions, selected seats, links   |
| `primaryStrong` | `#075244`                  | Pressed/hover primary                    |
| `accent`        | `#D98A22` signal amber     | Holds, countdown warnings, attention     |
| `success`       | `#16794C`                  | Confirmed, paid                          |
| `danger`        | `#B42318`                  | Definitive failure, destructive warnings |
| `info`          | `#2457A6`                  | Neutral information, review states       |
| `border`        | `#DCE3DE`                  | Dividers, inputs, card edges             |
| `seatFree`      | `#FFFFFF` + border         | Available seat                           |
| `seatTaken`     | `#E6EAE7`                  | Unavailable seat                         |

- **Type:** Inter or Geist; body 16/24, small 14/20, caption 12/16, H1 28/36, H2 22/30, H3 18/26,
  display 32/40. Times and fares use tabular numerals. PNR uses a monospaced face with wide
  tracking.
- **Layout:** 4 px spacing base; 8/12/16/24/32/48 steps; max content 1200 px; reading column
  720 px; checkout is 2 columns (main + 360 px summary) on desktop.
- **Shape:** 12–16 px radii, 1 px borders, minimal shadow. Cards may use a dashed "ticket"
  divider, but never a perforation that hides content from screen readers.
- **Icons:** Lucide via shadcn/ui; icons always accompany a text label for status.
- **Motion:** 150–200 ms ease-out for drawers, step changes and seat selection; honour
  `prefers-reduced-motion`. No confetti, no bouncing.
- **Imagery:** a thin route line with station dots is the recurring motif. No stock train photos
  in the booking path.
- **Dark mode:** not in the MVP; one light theme until branding and accessibility review.

### 2.3 Component inventory (design, not implementation)

These are named so the design can be discussed and tested. No code is implied.

- **Navigation:** app header, mobile tab bar, checkout header, stepper, admin sidebar, breadcrumb.
- **Inputs:** station combobox, date field, traveller stepper, class selector, seat grid, seat
  list (accessible alternative), text field, select, checkbox, drawer/dialog.
- **Display:** trip card, class row, route timeline, fare line, order summary, hold countdown,
  status badge, PNR block, empty state, error panel, request-id footnote, toast.
- **Admin:** data table/card list, publish-run form, coach repeater, seat-label bulk entry,
  review panel.

### 2.4 Content rules

| Rule                                                          | Example                                                                                                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Say what happened, then what to do                            | "Those seats were taken while you were choosing. Pick different seats — your passenger details are safe."          |
| Name the object, not the database                             | "Booking reference (PNR)", not "booking row" or "aggregate".                                                       |
| Never blame the user                                          | "Your session expired", not "You were idle too long."                                                              |
| Never promise what is not verified                            | "Payment received — confirming your booking", not "Payment successful" on return.                                  |
| Use BDT and Asia/Dhaka explicitly where ambiguity is possible | "Fri 4 Dec 2026 · 08:00 (Dhaka)" / "৳1,800 BDT".                                                                   |
| Keep error copy short and safe to display                     | The API guarantees `message` is safe; UI may replace it with friendlier copy, but must keep `requestId` available. |
| Do not expose internal codes as the main message              | Show "Seats no longer available"; keep `SEAT_UNAVAILABLE` in details/support copy.                                 |

---

## 3. Roles, access and entry points

| Role          | Can do in the UI                                                                | Entry              | Cannot do                                                             |
| ------------- | ------------------------------------------------------------------------------- | ------------------ | --------------------------------------------------------------------- |
| Guest         | Search, view trips, view seat maps, start a selection, register/sign in         | `/`                | Create a booking, pay, view bookings, see admin                       |
| Passenger     | Everything a guest can, plus create/pay/view **own** bookings, view account     | `/` or `/bookings` | See another user's booking, access admin                              |
| Administrator | Admin catalog/inventory screens, plus the passenger experience and own bookings | `/admin`           | See all bookings, cancel/refund, manage fares or bookings (Q11/D2/D4) |

Rules:

- Navigation hides what a role cannot use, but this is presentation only. The API enforces every
  operation (NFR-002). A passenger who types `/admin` gets the 403 surface, not a blank page.
- An administrator still sees only their own bookings. There is no "all bookings" screen in the
  MVP because Q11 is unresolved; do not imply one.
- Admin accounts are provisioned outside the public flow (Q24). There is no role-management UI.
- Anonymous users may **view and select** seats, but the selection is not held. Sign-in is
  required at the passenger-details step. This is a deliberate design default (U1), not a
  requirement.

---

## 4. Navigation structure

### 4.1 Passenger

```
Desktop header
┌──────────────────────────────────────────────────────────────────────────┐
│  ◉ Railway     Book a train     My bookings            [Sign in] [Join]  │
└──────────────────────────────────────────────────────────────────────────┘

Signed-in header:  ◉ Railway   Book   My bookings        [Avatar ▾]
Avatar menu: My bookings · Account · Admin (only if role=admin) · Sign out

Mobile
┌──────────────────────────────┐
│ ◉ Railway              [Avatar] │   top bar
├──────────────────────────────┤
│                              │
│          page content        │
│                              │
├──────────────────────────────┤
│  Search      Bookings   Account │   bottom tabs (44 px targets)
└──────────────────────────────┘

Checkout shell (no bottom tabs, reduced header)
┌──────────────────────────────────────────────┐
│ ◉ Railway   Secure checkout      [Back]      │
│ ① Seats ─ ② Passengers ─ ③ Payment ─ ④ Done │
└──────────────────────────────────────────────┘
```

- The header is sticky on long result lists. The mobile tab bar hides while a text input is
  focused and during checkout.
- The logo returns to `/`. "Book a train" returns to `/` with the search form focused.
- The stepper is progress, not navigation: completed steps may be revisited only while the draft
  is editable; the payment and confirmation steps are not clickable.
- The checkout shell suppresses marketing/footer content and sign-out to reduce abandonment.
  "Back" is context-aware and confirms before discarding a selection.

### 4.2 Administrator

```
Desktop                                  Mobile
┌────────────┬──────────────────────┐    ┌──────────────────────┐
│ Railway    │  Stations            │    │ ☰  Admin       [User]│
│ Admin      │  ────────────────    │    ├──────────────────────┤
│            │                      │    │  page content        │
│ Catalog    │   page content       │    │                      │
│  Stations  │                      │    │                      │
│  Trains    │                      │    │                      │
│  Classes   │                      │    └──────────────────────┘
│ Inventory  │                      │    Drawer: Catalog, Inventory,
│  Runs      │                      │            View site, Sign out
│            │                      │
│ View site  │                      │
└────────────┴──────────────────────┘
```

- Admin navigation is a persistent sidebar at ≥1024 px, a drawer below that.
- Breadcrumbs appear on create/edit screens: `Admin / Runs / Publish a run`.
- "View site" opens the passenger home in the same tab; the admin session is unchanged.
- The admin area uses the same header tokens but a denser layout (tables at ≥768 px, cards
  below).

---

## 5. Page and route inventory

Routes are proposed Next.js paths. Query parameters in **bold** are required for that screen.
"API" lists the operations the screen calls, not an implementation plan.

### 5.1 Public and passenger routes

| Route                                | Surface            | Access            | Purpose                                                               | API                                                                | Notes                                                                                                                                   |
| ------------------------------------ | ------------------ | ----------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                                  | Marketing + search | Public            | Explain the service, start a search                                   | `GET /stations`, `GET /travel-classes`                             | Search state is local until submitted.                                                                                                  |
| `/search`                            | Results            | Public            | List trips for a journey/date                                         | `GET /trips`                                                       | **from**, **to**, **date** sent to the API; optional `class`. `passengers` is UI state only — the API has no traveller-count parameter. |
| `/trips/[tripId]`                    | Trip detail        | Public            | Stops, classes, fares, availability; choose class and traveller count | `GET /trips/{tripId}`                                              | **from**, **to** sent to the API; `passengers` is UI state only.                                                                        |
| `/trips/[tripId]/seats`              | Seat selection     | Public            | Per-seat availability for the journey/class                           | `GET /trips/{tripId}/seat-map`                                     | **from**, **to**, **travelClassId**; selection in draft.                                                                                |
| `/checkout/[tripId]/passengers`      | Passenger details  | Passenger         | Collect passengers, create the hold                                   | `POST /bookings`, `GET /me`                                        | **from**, **to**, **travelClassId**; auth gate.                                                                                         |
| `/bookings`                          | My bookings        | Passenger         | List own bookings                                                     | `GET /bookings`                                                    | Cursor pagination, status filter.                                                                                                       |
| `/bookings/[bookingId]`              | Booking detail     | Passenger (owner) | Itinerary, passengers, seats, payment state                           | `GET /bookings/{bookingId}`                                        | 404 for another user's booking.                                                                                                         |
| `/bookings/[bookingId]/pay`          | Payment            | Passenger (owner) | Show hold, total, start payment                                       | `GET /bookings/{bookingId}`, `POST /bookings/{bookingId}/payments` | Redirects to SSLCOMMERZ.                                                                                                                |
| `/bookings/[bookingId]/return`       | Gateway return     | Passenger (owner) | Check server state after the gateway                                  | `GET /bookings/{bookingId}`, `GET /payments/{paymentId}`           | Never trusts query-string "success".                                                                                                    |
| `/bookings/[bookingId]/confirmation` | Confirmation       | Passenger (owner) | Success state with PNR and seats                                      | `GET /bookings/{bookingId}`                                        | Only renders confirmed; otherwise redirects to the correct state.                                                                       |
| `/sign-in`                           | Auth               | Public            | Email/password and Google sign-in                                     | BetterAuth sign-in, `GET /me`                                      | Internal `returnTo` only.                                                                                                               |
| `/sign-up`                           | Auth               | Public            | Register                                                              | BetterAuth sign-up, `GET /me`                                      | Non-enumerating errors.                                                                                                                 |
| `/auth/complete`                     | Auth handoff       | Public            | Normalize the session after OAuth                                     | `GET /me`                                                          | Optional; returns to `returnTo` or `/`.                                                                                                 |
| `/account`                           | Account            | Passenger         | Show identity and role                                                | `GET /me`                                                          | Read-only until Q16; sign out.                                                                                                          |
| `/403`                               | Error              | Any               | Authenticated but not allowed                                         | —                                                                  | Offers "Back to search".                                                                                                                |
| `/404`                               | Error              | Any               | Unknown route/resource                                                | —                                                                  | Generic; never confirms existence.                                                                                                      |
| `/error`                             | Error              | Any               | Unexpected client/server failure                                      | —                                                                  | Shows `requestId` when available.                                                                                                       |

### 5.2 Admin routes

| Route                           | Access | Purpose                                        | API                                                                          | Status                                                                |
| ------------------------------- | ------ | ---------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `/admin`                        | Admin  | Setup checklist and recent runs                | `GET /admin/train-runs`                                                      | Ready                                                                 |
| `/admin/stations`               | Admin  | List/search stations; create/edit in a drawer  | `GET /stations`, `POST /admin/stations`, `PATCH /admin/stations/{stationId}` | Ready                                                                 |
| `/admin/travel-classes`         | Admin  | List classes; create in a drawer               | `GET /travel-classes`, `POST /admin/travel-classes`                          | Ready                                                                 |
| `/admin/trains/new`             | Admin  | Create a train                                 | `POST /admin/trains`                                                         | Ready                                                                 |
| `/admin/trains`                 | Admin  | List trains; edit                              | —                                                                            | **Blocked:** no train read endpoint (G1)                              |
| `/admin/trains/[trainId]`       | Admin  | Edit train                                     | `PATCH /admin/trains/{trainId}`                                              | **Blocked:** ID cannot be discovered; edit only in the create session |
| `/admin/trains/[trainId]/route` | Admin  | Replace the active route                       | `PUT /admin/trains/{trainId}/route`                                          | **Blocked:** no route read to prefill (G2)                            |
| `/admin/runs`                   | Admin  | List/filter runs; detail drawer from list data | `GET /admin/train-runs`                                                      | Ready                                                                 |
| `/admin/runs/new`               | Admin  | Publish a run with coaches and seats           | `POST /admin/train-runs`                                                     | Ready, but train selector needs G1                                    |
| `/admin/runs/[runId]`           | Admin  | Run detail                                     | —                                                                            | **Blocked:** no single-run read (G3)                                  |

There is deliberately no route for fares, seat blocks, cancellations, refunds, all-bookings
search, reports or notifications. Those are unresolved or out of scope (§14).

---

## 6. Passenger journeys

### 6.1 Happy path

```mermaid
flowchart LR
    A["Home / search"] --> B["Results"]
    B --> C["Trip detail<br/>class + travellers"]
    C --> D["Seat selection"]
    D --> E{"Signed in?"}
    E -- "no" --> F["Sign in / register"]
    F --> G["Passenger details"]
    E -- "yes" --> G
    G --> H["POST booking<br/>seats held"]
    H --> I["Payment page<br/>hold countdown"]
    I --> J["SSLCOMMERZ"]
    J --> K["Return page<br/>server check"]
    K --> L{"Verified?"}
    L -- "yes" --> M["Confirmation<br/>PNR + seats"]
    L -- "not yet" --> K
    L -- "failed" --> I
    L -- "expired" --> N["Expired<br/>seats released"]
```

The six requested phases map to surfaces as follows:

| Phase                | Surface                         | What the passenger decides                               | What the server decides                       |
| -------------------- | ------------------------------- | -------------------------------------------------------- | --------------------------------------------- |
| 1. Search            | `/` → `/search`                 | Origin, destination, date, class filter, traveller count | Matching runs, fares, advisory availability   |
| 2. Train selection   | `/trips/[tripId]`               | Departure, class, traveller count confirmation           | Stops, journey sequence, fare, availability   |
| 3. Seat selection    | `/trips/[tripId]/seats`         | Seat ids, or "choose for me"                             | Which seats are actually free for the journey |
| 4. Passenger details | `/checkout/[tripId]/passengers` | Names and permitted passenger fields                     | Total, hold expiry, seat assignment           |
| 5. Payment           | `/bookings/[id]/pay` → gateway  | Whether to pay                                           | Amount, gateway session, verification         |
| 6. Confirmation      | `/bookings/[id]/confirmation`   | Nothing                                                  | PNR, confirmed seats, final state             |

### 6.2 Search

**Goal:** get a valid journey and date with as few fields as possible.

- The home page contains one prominent search card. No account is required to search; this is
  stated in small copy.
- Fields: From, To, Date, Class (optional), Travellers (1–6 provisional, D8).
- The From/To controls are type-ahead station comboboxes backed by `GET /stations?q=…`. They
  display `CODE — Station name`, never a free-text station.
- A swap button exchanges From and To; it is disabled when either side is empty.
- The date defaults to today in Asia/Dhaka. There is no invented maximum horizon; if the API
  rejects a date, the form shows the server message and keeps the value for correction.
- Submitting writes the search to `/search?from=…&to=…&date=…&class=…&passengers=…` so the
  result is shareable and survives refresh. `passengers` is UI state carried in the URL; the
  search request itself sends only `from`, `to`, `date` and optional `class`.
- Invalid combinations (same station, missing station, past date) are caught inline before the
  request, but the API remains authoritative.
- Empty/error/loading behaviour is defined in §10.

### 6.3 Results and train selection

**Goal:** compare departures and classes without opening each trip.

Each result card shows:

- Departure → arrival, duration, service date, train number/name.
- Origin and destination station names, with the intermediate route available on the detail page.
- Class rows: class name, fare per passenger, and seats available **for this journey**.
- A sold-out class remains visible but disabled, with "Sold out" text (AC-01.3), not omitted.
- A single primary action: "Select" / "View seats".

Ordering is the API's departure-time order. There is no client-side sort control, because the
contract defines a fixed order. A class filter narrows results using the API `class` parameter;
changing it re-queries rather than filtering already-loaded pages.

**Traveller count** is chosen on the trip detail page (or adjusted in the results header) because
seat selection needs a target count. Changing it after seats are selected prompts:
"Change travellers? Your current seat selection will be cleared." The count never exceeds the
server's maximum; the UI cap is a placeholder until D8 is decided.

**Pagination:** "Load more" appends the next cursor page. The list keeps its scroll position and
announces the number of new results. There is no infinite scroll in the MVP, to keep keyboard and
screen-reader behavior predictable.

### 6.4 Trip detail and class choice

**Goal:** confirm the journey is the right one and choose a class.

- Header: `Dhaka → Bogura`, date, total duration, train identity.
- Route timeline: every stop with its server offsets; origin and destination highlighted;
  intermediate stops de-emphasised. Absolute times are shown for the journey endpoints; until
  the API returns absolute intermediate timestamps, intermediate stops show relative offsets
  rather than client-computed clock times (G17). Overnight arrival shows a `+1 day` marker (Q20).
- Class cards: fare, availability for the selected journey, and a radio selection. A class with
  zero seats is disabled but visible.
- Traveller stepper with the same provisional cap.
- Primary action: "Continue to seats". Secondary: "Back to results".
- The page states: "Availability is updated from the server and can change before your seats are
  held." This is not fine print hidden in a tooltip.

The journey's `fromStopSeq`/`toStopSeq` returned here are retained in the draft and sent with the
booking; the UI never derives sequence numbers from station names.

### 6.5 Seat selection

**Goal:** choose exactly one seat per traveller, or delegate assignment.

Layout:

- Journey/class summary at the top, with a "Change class" link back to the trip page.
- Coach tabs (one coach at a time on mobile) and a seat grid. The API exposes coach code, seat
  label and availability only; the grid renders seats in server order. It does not claim to be a
  physical coach map until layout metadata exists (G5).
- Legend with icon + text: available, selected, unavailable. Colour is never the only signal.
- Selected summary: seat labels, count `2 of 2 selected`, "Clear selection", "Refresh".
- A "List view" toggle renders the same seats as a labelled checkbox list for keyboard and
  screen-reader users.
- Primary action is disabled until exactly the traveller count is selected.
- "Choose seats for me" is shown only if automatic assignment is approved (D5). It submits no
  `seats` array and lets the server assign.

Rules and recovery:

- Selecting beyond the traveller count is blocked with an inline hint; deselect first.
- Availability is advisory (AV-6). If the API later returns `409 SEAT_UNAVAILABLE`, the UI
  refreshes the map, marks the lost seats, preserves passenger data, and asks for a new choice.
  It never silently substitutes seats.
- "Refresh" drops selections that are no longer available and explains which ones changed.
- Changing class or journey clears the selection; changing traveller count trims or clears it
  with confirmation.
- Seats are **not held** on this screen. Copy says: "Your seats are held only when you continue
  and create the booking."

### 6.6 Authentication gate

The gate appears when the passenger continues to details, not before search. This keeps browsing
open and matches the fact that no inventory is held until booking creation.

- Anonymous: a focused sign-in/register panel (page or sheet) with `returnTo` set to the
  checkout route. Google and email/password are both offered.
- After auth, the draft is restored and the seat map is re-fetched. If any selected seat is gone,
  the conflict flow runs before the passenger form is shown.
- OAuth returns through `/auth/complete`, which reads `GET /me` and forwards to the internal
  `returnTo`. Only relative, allow-listed paths are accepted; external URLs are discarded.
- If email verification is required (Q6/A3), the gate becomes "Verify your email to continue",
  with resend behaviour only after that policy exists. Until then, no verification wall is
  invented.
- If the session expires mid-checkout: a modal explains it, preserves the draft or booking id,
  signs the user in, and returns to the same step. After a booking exists, the booking id is the
  recovery anchor; before that, the draft is.

### 6.7 Passenger details and hold creation

**Goal:** collect the minimum passenger data and create the booking atomically.

- One card per traveller, numbered. Full name is required; age, gender and ID number render as
  optional until D11/Q16 decides otherwise. Labels do not promise that optional fields are
  optional forever; the form is data-driven from the contract.
- The signed-in account email is shown as the contact, read-only. No separate contact form is
  invented, and no "confirmation email sent" promise is made (Q14).
- Order summary (sticky on desktop, collapsible on mobile): journey, class, seat labels, fare per
  passenger, estimated total. The total is labelled "Estimated" until the booking response
  returns the server total.
- Before submit, a short notice: "Your seats are held as soon as you continue. Passenger details
  cannot be edited after that in this version." This reflects the absence of a booking-update
  endpoint.
- Primary action: "Reserve seats and continue to payment". It creates the booking, not the
  payment.
- If the user is not signed in, the auth gate runs first and returns here.

Submission behaviour:

1. Generate one `Idempotency-Key` for this booking attempt and retain it across retries.
2. `POST /bookings` with `tripId`, `fromStopSeq`, `toStopSeq`, `travelClassId`, optional `seats`,
   and `passengers`.
3. `201` → navigate to `/bookings/{id}/pay`. The hold clock now starts; the UI uses
   `holdExpiresAt` from the response.
4. `409 SEAT_UNAVAILABLE` → return to seat selection, refresh, keep passengers and draft.
5. `400` → map `details[].path` (`passengers[0].fullName`) to fields; keep all input.
6. `401` → sign-in gate, then resubmit with the **same** key.
7. `409 CONFLICT` → inspect `details[].reason`; for `idempotency_key_reused`, stop and show a
   request-id error rather than silently creating a second hold.
8. `429` / `503` / network → keep the key, show a retry with the server's `Retry-After` when
   present. Do not create a new key for a retry of the same intent.

Double-submit protection: the button enters a pending state immediately, and the idempotency key
makes a second delivery safe even if the first response was lost.

### 6.8 Payment

**Goal:** pay the exact server total without ever handling card data.

- The page reloads the booking from the API, not from the previous screen's state.
- Header: "Seats held for 09:42" (from `holdExpiresAt`) and the booking status. No PNR is shown
  here; a PNR exists only after confirmation.
- Summary: journey, date, class, passengers, seat labels, per-passenger fare, total. No tax,
  fee or child-fare line is invented (D2).
- Primary action: "Pay with SSLCOMMERZ". Copy: "You'll leave Railway and pay on SSLCOMMERZ.
  Your booking is confirmed only after we verify the payment."
- No card, bank or mobile-wallet fields exist in our UI; no card data is stored (FR-061).
- `POST /bookings/{id}/payments` with a payment `Idempotency-Key`, then navigate to the returned
  `redirectUrl`. If the response is `503`, stay on the page and retry with the same key; the hold
  continues.
- `402 PAYMENT_FAILED` → show a definitive failure panel with "Try again" while the hold is
  active. `409 CONFLICT` (`booking_not_payable`) → reload the booking and show its real state.
- If the countdown reaches zero, disable payment and re-fetch. The client clock is advisory; the
  server decides whether the booking is still payable.
- Leaving the page is allowed; the booking remains pending until expiry. The page never says the
  seats are "yours" until the booking is confirmed.

### 6.9 Gateway return and verification

**Goal:** find out what the server knows, without trusting the redirect.

- The return page is keyed by booking id and is reachable only by the owner. It never reads
  `status=success` from the URL as proof.
- On load: fetch the booking; if it is confirmed, show the confirmation. Otherwise fetch the
  latest payment and poll with a short backoff (proposed: immediate, 2 s, 5 s, 10 s, then every
  15 s for up to 60 s). The poll stops on a terminal state or when the user leaves.
- While waiting: "We're checking your payment with SSLCOMMERZ. This can take a moment. Do not
  pay again." A spinner is paired with text; no full-screen blocking overlay.
- The possible outcomes are explicit:

| Server state                                   | Return-page message               | Actions                                               |
| ---------------------------------------------- | --------------------------------- | ----------------------------------------------------- |
| Booking `confirmed`, payment `succeeded`       | "Booking confirmed"               | View confirmation, copy PNR                           |
| Payment `initiated`, booking `pending_payment` | "Still confirming"                | Check again, view booking, wait                       |
| Payment `failed`, booking `pending_payment`    | "Payment was not completed"       | Try again (hold active), view booking                 |
| Booking `expired`                              | "The seat hold expired"           | Search again; if money was captured, show review copy |
| Booking `payment_review`                       | "Payment received — under review" | View booking, support reference; **no retry**         |
| Booking `404`                                  | Generic "Booking not found"       | My bookings                                           |

- After 60 s without a terminal state, the page stops auto-polling and offers "Check again". It
  never converts an unknown outcome into "failed".
- The return URL must carry an opaque booking/payment reference. How SSLCOMMERZ returns that
  reference is Q5/A15 (G9); until decided, this screen cannot be finalized.

### 6.10 Confirmation

**Goal:** give the passenger confidence and the reference they need.

- Only rendered for `confirmed`; any other state redirects to the booking detail or payment page
  with an explanation.
- Content: success mark, "Booking confirmed", PNR in large monospaced type with a Copy button,
  journey and date, class, passenger names, seat labels, total paid, and the booking status.
- Secondary actions: "View booking", "Book another trip". A print stylesheet may exist, but it is
  not described as a valid travel document until Q17/D12 is answered. No PDF/QR is promised.
- If Q14 later approves email/SMS, add "Sent to {masked contact}" only after a delivery
  confirmation exists. Do not show it now.
- The confirmation is also the destination when a passenger revisits a confirmed booking from
  history; it is not a one-time screen.

### 6.11 My bookings and booking detail

**List:**

- Cards, newest first, each showing PNR (if issued), status badge, service date, route, passenger
  count, total and primary action.
- Filter by exact API status with a select: All, Awaiting payment, Confirmed, Expired, Cancelled,
  Completed, Payment under review. There is no synthetic "Upcoming" filter, because the API
  filter accepts one status.
- "Load more" uses the cursor. The page never displays a total count.
- Empty states distinguish "You have no bookings yet" from "No bookings match this status".

**Detail:**

- Status timeline (booked → paid/confirmed → completed), journey, passengers with server-assigned
  seats, payment summary and total.
- Status-specific actions:

| Status            | Actions                                                          |
| ----------------- | ---------------------------------------------------------------- |
| `pending_payment` | Pay now, check payment; countdown; "seats release at {time}"     |
| `confirmed`       | View/copy PNR, print page (pending Q17), book another            |
| `expired`         | Search again; explanation that seats were released               |
| `cancelled`       | View only; no rebook shortcut unless the run is still sellable   |
| `completed`       | View only                                                        |
| `payment_review`  | "Do not pay again"; show support reference and what happens next |

- No cancel or refund button is rendered. Those endpoints do not exist (D4/G7).
- Another user's booking id returns the same generic 404 surface as a nonexistent one (FR-071).

### 6.12 Recovery journeys

| Situation                                | Where it surfaces                         | What the UI does                                                                                       |
| ---------------------------------------- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Seat taken between selection and booking | Passenger submit → `409 SEAT_UNAVAILABLE` | Return to seats, refresh map, mark lost seats, keep passenger data; no auto-substitute                 |
| Double-click / lost response on booking  | Passenger submit                          | Button pending; same idempotency key on retry; one booking                                             |
| Signed out mid-checkout                  | Any protected step                        | Session modal, sign in, return to same step; booking id or draft preserved                             |
| Payment declined definitively            | Pay page / return                         | `402` panel, retry while hold active, countdown visible                                                |
| Payment outcome unknown                  | Return page                               | "Still confirming", poll, manual check; never "failed"                                                 |
| Payment after hold expiry                | Return / booking detail                   | `payment_review` copy, no retry, support reference                                                     |
| Hold expires while on payment page       | Pay page                                  | Countdown reaches zero → disable, re-fetch, expired state                                              |
| Rate limited                             | Any form                                  | Form preserved, `Retry-After` countdown, no parallel retries                                           |
| Dependency unavailable                   | Any fetch                                 | Inline retry panel; for booking/payment, state that the hold is unaffected until server says otherwise |
| Network offline                          | Any screen                                | Persistent offline banner; disable mutations; retry when online                                        |

---

## 7. Administrator journeys

### 7.1 Setup path

```mermaid
flowchart LR
    A["Sign in"] --> B{"Role admin?"}
    B -- "no" --> C["403 / back to search"]
    B -- "yes" --> D["/admin"]
    D --> E["Stations"]
    E --> F["Travel classes"]
    F --> G["Train"]
    G --> H["Route stops"]
    H --> I["Publish run<br/>coaches + seats"]
    I --> J["Runs list"]
    J --> K["Verify in search"]
```

The intended first-run sequence is: create at least two stations, create travel classes, create a
train, replace its route, then publish a dated run. The admin overview shows this as a checklist
with links, not as invented metrics.

### 7.2 Catalog management

**Stations (`/admin/stations`)**

- Search and filter by active state using the public station list; this is acceptable read data.
- Create drawer: code and name. Code is uppercase, 2–10 characters, immutable after creation
  because the update contract does not accept it.
- Edit drawer: name and active. Deactivating hides the station from default public lists but does
  not delete historical references.
- Duplicate code returns `409`; map it to the code field, not a generic banner.

**Travel classes (`/admin/travel-classes`)**

- List is the public class list; create drawer only. There is no update/delete endpoint; do not
  show disabled controls that imply one.
- Code and name; code is immutable.

**Trains (`/admin/trains/new`, `/admin/trains`)**

- Create: number and name. The `201` response is the only reliable way to obtain the train id.
- The list/edit screen is **blocked** by G1: there is no read endpoint. Until the API adds it, the
  UI must not fake a list. The create-success panel can offer "Set route now" for the newly
  created id, making a one-sitting setup possible.
- Deactivation uses `PATCH active=false`; there is no delete.

**Route (`/admin/trains/[trainId]/route`)**

- Ordered stop editor: add stop, station combobox, arrival offset, departure offset, distance.
  Array order is the sequence; there is no separate `seq` input.
- Validation: at least 2 stops; offsets are non-negative integers; arrival/departure order is
  coherent; distance is optional/non-negative; repeated stations are allowed but warned (D14);
  the API's 2–100 stop bound is enforced.
- The PUT replaces the active route. The screen is **blocked** by G2 for editing an existing
  route because there is no read endpoint to prefill it. Creating a route immediately after
  train creation is the only complete flow today.
- Already published runs are unaffected; copy says so explicitly.

### 7.3 Publishing a run

`/admin/runs/new` is a three-part form on one page, with a review panel.

1. **Run details:** train, service date, departure, arrival, optional sales close. The train
   selector needs G1; until then the flow can only use the train just created in the same
   session. Times are entered in Asia/Dhaka and shown with the zone. When only times are entered,
   an arrival earlier than departure is treated as next day and displayed with `+1 day`
   (proposed until Q20).
2. **Coaches and seats:** add 1–30 coaches. Each coach has a code (1–10 chars), a travel class
   code, and 1–200 seats. Seat labels are 1–20 chars and unique within the coach. A bulk entry
   helper accepts comma/range syntax (for example `1A-1F, 2A-2F`) and serialises to explicit
   `{ label }` objects; it never sends the shorthand.
3. **Review:** counts of coaches and seats, class distribution, service date/time, and a warning
   that fares are not managed here (D2/G6). Publishing requires a valid route for the train; if
   the API rejects the run, show "Set the train's route first" with a link when the id is
   available. Publish sends one `POST /admin/train-runs`.

After success: show a persistent summary (run id, date, coach/seat counts, status `scheduled`),
a link to the runs list, and a link to search for the same date if the route's endpoints are
known. Do not show a fake "sales are live" message if fares are unresolved.

**Runs list (`/admin/runs`)**

- Filters: service date, status. The API also accepts `trainId`, but the filter stays hidden
  until G1 provides a train list to populate it.
- Order is service date descending, then departure ascending, as the API defines.
- Each row/card opens a drawer built from the list response; there is no single-run read endpoint
  (G3). No edit, cancel or status-change controls exist.

### 7.4 Operational boundaries

The admin UI does **not** provide booking search, cancellation, refunds, fare editing, seat
blocking, run cancellation, reports or role management. Those are unresolved or out of MVP
scope (Q11/D2/D4/D15). The UI must not show placeholder buttons for them.

---

## 8. Wireframes

Low fidelity. Labels are placeholders; example values are illustrative, not invented requirements.

### 8.1 Home and search

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway      Book a train     My bookings              Sign in  [Join]  │
├────────────────────────────────────────────────────────────────────────────┤
│                                                                            │
│   Travel across the country, seat by seat.                                 │
│   Current availability. Secure payment. One clear booking reference.        │
│                                                                            │
│   ┌────────────────────────────────────────────────────────────────────┐   │
│   │  From                    To                     Date                │   │
│   │  [ Dhaka (DHA)      ▾ ] ⇄ [ Bogura (BOG)     ▾ ] [ Fri 4 Dec  ▾ ]  │   │
│   │                                                                    │   │
│   │  Class [ Any class ▾ ]      Travellers [ −  2  + ]                 │   │
│   │                                                                    │   │
│   │  [ Search trains  → ]                                              │   │
│   │  No account needed to search.                                      │   │
│   └────────────────────────────────────────────────────────────────────┘   │
│                                                                            │
│   ── route line ──●──────────●──────────●──────────●──────────●─────────   │
│   Search → choose a train → choose seats → pay → confirmed                 │
│                                                                            │
└────────────────────────────────────────────────────────────────────────────┘
```

Mobile: the card stacks From, swap, To, date, class, travellers; the search button is full
width and sticky above the keyboard only while the form is focused. The route line becomes a
short 5-step caption or is hidden.

### 8.2 Results

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway   Book   My bookings                              [Avatar ▾]     │
├────────────────────────────────────────────────────────────────────────────┤
│ Dhaka → Bogura · Fri 4 Dec · 2 travellers              [Edit search]       │
│ Class: [ All ] [ Shovon ] [ AC Seat ] [ Sleeper ]       (server-filtered)  │
├────────────────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ 08:00  ──────────────────────────────────────────────  14:30           │ │
│ │ Dhaka                                                   Bogura         │ │
│ │ Drutajan Express · #701 · 6h 30m · Fri 4 Dec                            │ │
│ │                                                                        │ │
│ │ ○ Shovon      ৳450 / person    12 seats left                           │ │
│ │ ● AC Seat     ৳900 / person     3 seats left                           │ │
│ │ ○ Sleeper     ৳1,400 / person   Sold out                               │ │
│ │                                                [ Select this train → ] │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ 16:15  ──────────────────────────────────────────────  22:40           │ │
│ │ ...                                                                    │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│                            [ Load more ]                                  │
└────────────────────────────────────────────────────────────────────────────┘
```

The selected class is visually obvious but the action is per trip. On mobile, each class row
becomes a compact line with fare and availability; the CTA is full width.

### 8.3 Trip detail and class choice

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ← Back to results                                                          │
│ Dhaka → Bogura · Fri 4 Dec 2026 · 6h 30m             Drutajan Express #701 │
├────────────────────────────────────────────────────────────────────────────┤
│ 08:00 ● Dhaka                                                             │
│ +1h05 ● Biman                                                             │
│ +3h20 ● Tangail                                                           │
│ +4h45 ● Jamalpur                                                          │
│ 14:30 ● Bogura                                        [timeline +1 day]   │
├────────────────────────────────────────────────────────────────────────────┤
│ Choose a class                                                             │
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ ○ Shovon         ৳450 / person      12 seats available                 │ │
│ │ ● AC Seat        ৳900 / person       3 seats available                 │ │
│ │ ○ Sleeper        ৳1,400 / person     Sold out                          │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│ Travellers  [ −  2  + ]                                                    │
│ Availability is updated from the server and can change before you book.    │
│                                              [ Continue to seats → ]       │
└────────────────────────────────────────────────────────────────────────────┘
```

The timeline is a definition list for assistive tech, not a decorative SVG-only graphic. Each
stop exposes station and its server offsets; absolute times are shown for the journey endpoints
until G17 closes.

### 8.4 Seat selection

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway   Secure checkout                                [Back]         │
│ ① Seats ─ ② Passengers ─ ③ Payment ─ ④ Confirmed                         │
├────────────────────────────────────────────────────────────────────────────┤
│ Dhaka → Bogura · Fri 4 Dec · AC Seat · 2 travellers        [Change class]  │
│                                                                            │
│ [ Coach A ] [ Coach B ] [ Coach C ]                    12 of 40 available   │
│ Legend:  ○ Available    ◆ Selected    ✕ Unavailable       [ List view ]    │
│                                                                            │
│        ┌──────────────────── Coach B ────────────────────┐                 │
│        │  01 ○   02 ○   03 ✕  │ aisle │  04 ○   05 ◆     │                 │
│        │  06 ○   07 ○   08 ✕  │       │  09 ○   10 ○     │                 │
│        │  11 ○   12 ○   13 ○  │       │  14 ○   15 ○     │                 │
│        └──────────────────────────────────────────────────┘                 │
│                                                                            │
│ Selected: B-05, B-09   (2 of 2)              [Clear]  [Refresh]            │
│ Seats are held only when you continue and create the booking.              │
│                                                                            │
│ [ Back ]                                        [ Continue to passengers → ]│
└────────────────────────────────────────────────────────────────────────────┘
```

Mobile: coach tabs become a horizontally scrollable segmented control; the grid shows one coach
at a time. The selected summary and CTA sit in a sticky bottom bar above the safe area. The list
view is a table with checkbox, coach, label, status.

### 8.5 Passenger details

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway   Secure checkout                                [Back]         │
│ ① Seats ─ ② Passengers ─ ③ Payment ─ ④ Confirmed                         │
├──────────────────────────────────────────────────────────────┬─────────────┤
│ Passenger 1                                                  │ Your trip   │
│ ┌──────────────────────────────────────────────────────────┐ │ Dhaka → Bogura
│ │ Full name *  [........................................]  │ │ Fri 4 Dec   │
│ │ Age          [......]   Gender [ Not specified ▾ ]       │ │ AC Seat     │
│ │ ID number    [........................................]  │ │ Seats B-05, B-09
│ └──────────────────────────────────────────────────────────┘ │ 2 passengers│
│ Passenger 2                                                  │             │
│ ┌──────────────────────────────────────────────────────────┐ │ Fare   ৳900 │
│ │ Full name *  [........................................]  │ │ × 2         │
│ │ Age          [......]   Gender [ Not specified ▾ ]       │ │ ─────────── │
│ │ ID number    [........................................]  │ │ Est. ৳1,800 │
│ └──────────────────────────────────────────────────────────┘ │             │
│ Signed in as passenger@example.com                           │ Seats are   │
│                                                              │ not held yet│
│ Your seats are held when you continue. Details cannot be     │             │
│ edited after that in this version.                           │ [Reserve &  │
│                                                              │  continue →]│
│ [ Back ]                                                     │             │
└──────────────────────────────────────────────────────────────┴─────────────┘
```

Mobile: the summary becomes a collapsible "Trip and total" panel above the first passenger, with
the total and CTA in a sticky bottom bar.

### 8.6 Payment

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway   Secure checkout                                [Back]         │
│ ① Seats ─ ② Passengers ─ ③ Payment ─ ④ Confirmed                         │
├──────────────────────────────────────────────────────────────┬─────────────┤
│ Seats held for  09:42                                        │ Status       │
│ ┌──────────────────────────────────────────────────────────┐ │ Awaiting     │
│ │ Dhaka → Bogura · Fri 4 Dec · AC Seat                     │ │ payment      │
│ │ 2 passengers · Seats B-05, B-09                          │ │              │
│ │                                                          │ │ Total        │
│ │ Total                                                    │ │ ৳1,800 BDT   │
│ │ ৳1,800 BDT                                               │ │              │
│ │                                                          │ │ [Pay with   │
│ │ [ Pay with SSLCOMMERZ → ]                                │ │  SSLCOMMERZ]│
│ │ You'll leave Railway and pay on SSLCOMMERZ. Your booking │ │              │
│ │ is confirmed only after we verify the payment.           │ │              │
│ └──────────────────────────────────────────────────────────┘ │              │
│                                                              │              │
│ Need to change something? Let the hold expire and start again.│              │
└──────────────────────────────────────────────────────────────┴──────────────┘
```

The countdown turns amber at 2 minutes and red at 30 seconds, with a text announcement at those
thresholds (not every second). The primary button is disabled at zero after a re-fetch.

### 8.7 Confirmation

```
┌────────────────────────────────────────────────────────────────────────────┐
│ ◉ Railway                                                                  │
├────────────────────────────────────────────────────────────────────────────┤
│                              ✓                                             │
│                     Booking confirmed                                      │
│                                                                            │
│   Booking reference (PNR)                                                  │
│   ┌──────────────────────────────────────┐  [ Copy ]                       │
│   │  R7K2Q9                              │                                 │
│   └──────────────────────────────────────┘                                 │
│                                                                            │
│   Dhaka → Bogura · Fri 4 Dec 2026 · AC Seat                                │
│   08:00 → 14:30 · Drutajan Express #701                                    │
│                                                                            │
│   Passenger        Seat                                                     │
│   Ayesha Rahman    B-05                                                     │
│   Karim Rahman     B-09                                                     │
│                                                                            │
│   Total paid        ৳1,800 BDT                                             │
│                                                                            │
│   [ View booking ]                    [ Book another trip ]                 │
│                                                                            │
│   Print this page (travel-document status pending Q17).                    │
└────────────────────────────────────────────────────────────────────────────┘
```

The confirmation is celebratory but restrained: one check mark, one accent rule, no confetti.
The PNR is selectable text and the copy button announces success via a live region.

### 8.8 My bookings and detail

```
┌────────────────────────────────────────────────────────────────────────────┐
│ My bookings                                                     [Filter ▾] │
├────────────────────────────────────────────────────────────────────────────┤
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ R7K2Q9 · Confirmed                         Fri 4 Dec · 08:00          │ │
│ │ Dhaka → Bogura · AC Seat · 2 passengers                  ৳1,800 BDT    │ │
│ │                                                    [ View booking → ]  │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│ ┌────────────────────────────────────────────────────────────────────────┐ │
│ │ — · Awaiting payment · 09:42 left          Fri 12 Dec · 16:15         │ │
│ │ Dhaka → Chattogram · Shovon · 1 passenger                ৳650 BDT      │ │
│ │                                          [ Pay now ]  [ View ]         │ │
│ └────────────────────────────────────────────────────────────────────────┘ │
│                            [ Load more ]                                   │
└────────────────────────────────────────────────────────────────────────────┘
```

Detail page: status badge and timeline at the top, route and passenger/seat table, payment
summary, then status-specific actions. On mobile, the passenger table becomes stacked rows with
"Passenger" and "Seat" labels.

### 8.9 Admin: publish a run

```
┌────────────┬───────────────────────────────────────────────────────────────┐
│ Railway    │ Admin / Runs / Publish                                        │
│ Admin      │                                                               │
│ Catalog    │ Publish a run                                                 │
│  Stations  │ ┌───────────────────────────────────────────────────────────┐ │
│  Trains    │ │ Train        [ Drutajan Express #701 ▾ ]  (needs G1)      │ │
│  Classes   │ │ Service date [ Fri 4 Dec 2026 ]                           │ │
│ Inventory  │ │ Departure    [ 08:00 ]   Arrival [ 14:30 ]  (+1 day ☐)    │ │
│  Runs      │ │ Sales close  [ optional ]                                 │ │
│            │ └───────────────────────────────────────────────────────────┘ │
│ View site  │                                                               │
│            │ Coaches                                        [ + Add coach ]│
│            │ ┌───────────────────────────────────────────────────────────┐ │
│            │ │ Coach A · Shovon · 40 seats                     [ Edit ]  │ │
│            │ │ Seats: 1A–1F, 2A–2F, ...                    [ Remove ]    │ │
│            │ └───────────────────────────────────────────────────────────┘ │
│            │ ┌───────────────────────────────────────────────────────────┐ │
│            │ │ Coach B · AC Seat · 32 seats                     [ Edit ] │ │
│            │ └───────────────────────────────────────────────────────────┘ │
│            │                                                               │
│            │ Review: 2 coaches · 72 seats · 1 class                         │
│            │ Fares are not managed in this screen (D2).                    │
│            │                                         [ Publish run → ]     │
└────────────┴───────────────────────────────────────────────────────────────┘
```

The mobile layout stacks run details, coaches and review. Coach editing opens a full-screen sheet
with the seat-label bulk field and a live count.

---

## 9. Forms and validation

### 9.1 General behaviour

- Validate on blur, and on change after the first submit attempt. Do not flash errors while the
  user is still typing the first time.
- Keep the submit button enabled unless a request is in flight (or a required async choice, such
  as a station, is unresolved). Pressing submit reveals errors and focuses the first invalid
  field.
- Show the error under the field, linked with `aria-describedby`; add a summary at the top when
  there are three or more errors or when the error is form-level.
- Preserve every value after a server error. Never clear a form on `400`, `409`, `429` or `503`.
- Map `error.details[].path` (`passengers[0].fullName`, `seats[0]`) to the corresponding field.
  Unknown paths become a form-level message with the request id.
- The API is authoritative; client rules are a fast, polite subset. A client-valid form may still
  be rejected.
- Disable double submission by putting the form in a pending state; for booking and payment,
  reuse the same idempotency key on retry.

### 9.2 Search form

| Field      | Control          | Required | Client rules                              | Server response                      |
| ---------- | ---------------- | :------: | ----------------------------------------- | ------------------------------------ |
| From       | Station combobox |   Yes    | Must select a station; cannot equal To    | `VALIDATION_FAILED` if unknown/equal |
| To         | Station combobox |   Yes    | Must select a station; cannot equal From  | same                                 |
| Date       | Date picker      |   Yes    | Valid date; not before today (Asia/Dhaka) | Rejects invalid/past/horizon dates   |
| Class      | Select           |    No    | One of `GET /travel-classes`              | `VALIDATION_FAILED` if unknown       |
| Travellers | Stepper          |   Yes    | Integer 1–6 provisional (D8)              | Server maximum enforced              |

Station search is debounced (about 250 ms), requires at least one character, and announces
"Searching stations", "No stations found" and the result count. Typing free text without choosing
a result is an error, not a silent code.

### 9.3 Auth forms

| Field              | Rules                                                                                      |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Email              | Required; valid address; ≤254 characters; trimmed; case-insensitive comparison server-side |
| Password (sign-up) | Required; 8–128 characters provisional (Q6); show/hide toggle; strength hint, not a score  |
| Confirm password   | Required; must match; client-only check                                                    |
| Name               | Optional; ≤100 characters                                                                  |
| Google             | Button starts the BetterAuth social flow; no password fields shown                         |

- Sign-in errors are generic: "Email or password is incorrect." Sign-up with an existing email
  must not reveal that the email exists (FR-017); use the same neutral surface.
- Rate limits show a countdown and preserve the email, never the password.
- Legal/terms copy is not invented; it appears only after Q18 provides it.
- `returnTo` must be a relative internal path. External or protocol-relative URLs are discarded.

### 9.4 Seat selection rules

| Rule                               | Behaviour                                                                            |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| Exactly one seat per traveller     | CTA disabled until counts match; helper text states the gap                          |
| No duplicate seats                 | Clicking a selected seat deselects it; duplicates are impossible in the model        |
| Available for the whole journey    | The API already filters by journey; the UI labels the journey above the map          |
| Availability can change            | Refresh re-fetches; lost selections are removed with a notice                        |
| Unavailable seats                  | Not focusable as options; exposed as "unavailable" in the list view                  |
| Manual selection not approved (D5) | Hide the map; use "Choose seats for me" and show the server assignment after booking |
| Seat labels                        | Render as returned; never parse numbers or infer window/aisle without metadata (G5)  |
| Coach layout                       | Server order in an ordered grid; no claim of physical accuracy                       |

### 9.5 Passenger form

| Field     | Required | Rules                                      | Notes                                                 |
| --------- | :------: | ------------------------------------------ | ----------------------------------------------------- |
| Full name |   Yes    | Trimmed; 1–200 characters; Unicode allowed | "As it should appear on the ticket"                   |
| Age       |    No    | Integer 0–120 if present                   | D11 decides whether it becomes required               |
| Gender    |    No    | `male`, `female`, `other`, or unset        | D11                                                   |
| ID number |    No    | ≤64 characters                             | Mask in summaries after booking; never place in a URL |

- One card per traveller, count fixed by the seat step. No add/remove passenger control here;
  go back to change the count.
- Duplicate names are allowed. Do not merge passengers.
- The contact email comes from `GET /me` and is read-only.
- The form does not ask for seat-to-passenger assignment: the booking contract accepts a seat
  set, not a mapping (G8). The confirmation shows the server's assignment.
- On `400`, map field paths and keep the user on the page. On `409 SEAT_UNAVAILABLE`, leave the
  page only after preserving the passenger data and explaining the seat conflict.

### 9.6 Payment form

| Control             | Behaviour                                                                               |
| ------------------- | --------------------------------------------------------------------------------------- |
| Pay with SSLCOMMERZ | Disabled while initiating, when the hold is expired, or when the booking is not payable |
| Retry               | Reuses the same payment idempotency key after `503`/network failure                     |
| Amount              | Read-only, from the booking; no client-editable price                                   |
| Card fields         | None. Payment entry happens on the gateway                                              |
| Return              | No "success" flag is trusted; the return page reads the API                             |

The payment page has no promo code, tip, insurance or saved-card controls; none exist in the
contract.

### 9.7 Admin forms

| Form         | Fields and rules                                                                                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Station      | `code` 2–10 uppercase alphanumeric, unique, immutable; `name` 1–200; `active` toggle                                                                                    |
| Train        | `number` 1–20, unique, immutable; `name` 1–200; `active` toggle                                                                                                         |
| Travel class | `code` 2–20 uppercase alphanumeric/`_`/`-`, unique; `name` 1–100; no edit                                                                                               |
| Route        | 2–100 stops in order; station must exist; arrival/departure offsets non-negative integers; departure order coherent; distance optional ≥0; repeated station warns (D14) |
| Run details  | train required; service date; departure and arrival date-times in Asia/Dhaka; optional sales close before departure; arrival may be next day                            |
| Coach        | code 1–10, unique within run; class code must exist; 1–200 seats                                                                                                        |
| Seat         | label 1–20, unique within coach; bulk entry expands to explicit objects                                                                                                 |
| Review       | Shows counts, class distribution, date/time and the D2 fare warning before submit                                                                                       |

Admin error mapping:

- `409` duplicate station/train/class/run → field-level message where the field is known;
  otherwise a banner with the request id.
- `400` route/run validation → map to the stop/coach/seat row; keep the whole draft.
- `403` → replace the page with the 403 surface; do not leave a partially usable form.
- `429`/`503` → preserve the form; retry with `Retry-After`.

### 9.8 Error-to-UI mapping

| API code            | UI treatment                                                                          | Primary action                        |
| ------------------- | ------------------------------------------------------------------------------------- | ------------------------------------- |
| `VALIDATION_FAILED` | Field errors + summary; request id in details                                         | Fix highlighted fields                |
| `UNAUTHENTICATED`   | Session-expired modal/page; preserve draft/booking                                    | Sign in again                         |
| `FORBIDDEN`         | 403 surface; no data shown                                                            | Back to search                        |
| `NOT_FOUND`         | Generic not-found surface (also for another user's booking)                           | My bookings                           |
| `CONFLICT`          | Status-specific banner; `details.reason` selects copy                                 | Reload the resource                   |
| `SEAT_UNAVAILABLE`  | Seat conflict panel; refresh map; mark lost seats                                     | Choose different seats                |
| `PAYMENT_FAILED`    | Payment failed panel; show whether the booking is still payable and its hold deadline | Try again if payable, or view booking |
| `RATE_LIMITED`      | "Too many attempts" with `Retry-After` countdown                                      | Wait; form preserved                  |
| `INTERNAL` (500)    | Generic failure with request id; retry only when safe                                 | Retry / back                          |
| `INTERNAL` (503)    | Dependency-unavailable panel; `Retry-After` if present                                | Retry later                           |

Copy examples:

- `SEAT_UNAVAILABLE`: "Those seats were taken while you were choosing. Pick different seats —
  your passenger details are safe."
- `PAYMENT_FAILED`: "The payment was not completed. Your booking is still awaiting payment;
  check the hold time before trying again."
- `RATE_LIMITED`: "Too many attempts. Try again in 42 seconds."
- `INTERNAL`: "Something went wrong on our side. Quote reference {requestId} if you contact
  support."

---

## 10. States

### 10.1 Status language

| Booking status    | Badge                       | Meaning for the passenger                                    | Primary action                  |
| ----------------- | --------------------------- | ------------------------------------------------------------ | ------------------------------- |
| `pending_payment` | Awaiting payment (amber)    | Seats held until `holdExpiresAt`; not confirmed              | Pay now / check payment         |
| `confirmed`       | Confirmed (green)           | Paid, verified, PNR issued                                   | View/copy PNR, book another     |
| `expired`         | Expired (neutral)           | Hold lapsed, seats released                                  | Search again                    |
| `cancelled`       | Cancelled (neutral)         | Booking released; no online cancellation exists in MVP       | View only                       |
| `completed`       | Completed (neutral)         | Travel finished                                              | View only                       |
| `payment_review`  | Payment under review (info) | Money captured but confirmation unresolved; do not pay again | View booking, support reference |

| Payment status | Badge               | Meaning                                          | Action                   |
| -------------- | ------------------- | ------------------------------------------------ | ------------------------ |
| `initiated`    | Payment started     | Gateway session exists; outcome unknown          | Check status             |
| `succeeded`    | Paid                | Verified; booking should confirm                 | View booking             |
| `failed`       | Payment failed      | Definitive failure; booking may still be payable | Try again if hold active |
| `abandoned`    | No payment received | No outcome within the window                     | Try again / expire       |
| `refunded`     | Refunded            | Returned (deferred feature)                      | View only                |

| Reservation status     | Display                                                      |
| ---------------------- | ------------------------------------------------------------ |
| `held`                 | "Held" with a small clock; only while the booking is pending |
| `confirmed`            | "Confirmed"                                                  |
| `released` / `expired` | Not shown as active; the booking state explains why          |

`blocked` is never exposed by the API and is never invented in the UI; the seat simply renders as
unavailable.

### 10.2 Page state matrix

| Surface        | Loading                                            | Empty                                                        | Error                                                  | Success / next              |
| -------------- | -------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------ | --------------------------- |
| Home search    | Classes/stations load inline; no full-page spinner | Station query: "No stations found"                           | Inline banner; the form remains usable if classes fail | Submit → results            |
| Results        | 3 skeleton cards; header keeps the search summary  | "No trains match this route and date." Offer edit date/route | Inline retry panel; keep filters                       | Results list; load more     |
| Trip detail    | Skeleton header + timeline + class rows            | "No classes are configured for this trip."                   | 404 surface for unknown trip; retry for transient      | Continue to seats           |
| Seat map       | Skeleton coach grid; summary visible               | "No seats are configured in this class."                     | Retry panel; stale-selection notice                    | Continue when count matches |
| Passenger      | `GET /me` skeleton for the contact                 | Not applicable (1..N passengers)                             | Field errors, seat conflict, session expiry            | Booking created → pay       |
| Pay            | Booking skeleton                                   | Not applicable                                               | Not payable, expired, initiation failure               | Redirect to gateway         |
| Return         | "Checking your payment" with progress              | Not applicable                                               | Pending/unknown, failed, expired, review, 404          | Confirmation                |
| Confirmation   | Short skeleton while re-fetching                   | Not applicable                                               | Non-confirmed state redirects with explanation         | PNR + itinerary             |
| Bookings       | Skeleton cards                                     | No bookings vs no filter matches                             | Retry panel; 401 → sign-in                             | Cards; load more            |
| Booking detail | Skeleton header + sections                         | Not applicable                                               | 404 for missing/not-owned; retry                       | Status actions              |
| Admin lists    | Skeleton rows/cards                                | "No stations yet" + create CTA                               | 403 surface; retry                                     | Drawer detail or create     |
| Admin forms    | Pending submit state                               | Not applicable                                               | Field errors, 409 duplicate, 429/503                   | Success summary + next step |

### 10.3 Loading behaviour

- Skeletons match the final layout to avoid shifts. Do not show a full-page spinner for a section
  that can skeletonize.
- Buttons show a spinner and keep their label width; the page remains scrollable.
- Navigation between search → trip → seats uses the app router with a top progress bar; the
  previous screen remains visible until the new one is ready where possible.
- Never optimistically mark a seat as held, a payment as successful, or a booking as confirmed.
  Seat selection is local only; everything else waits for the server.
- Long lists append with "Load more", preserving scroll and focus.

### 10.4 Empty states

| State                   | Copy                                                              | Action                        |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------- |
| No trips for route/date | "No trains found for this journey on {date}."                     | Edit search; try the next day |
| Sold-out class          | "Sold out for this journey" (class still visible)                 | Choose another class          |
| No seats selected       | "Select 2 seats to continue."                                     | Focus the seat grid/list      |
| No bookings             | "You haven't booked a trip yet."                                  | Search trains                 |
| No bookings for filter  | "No bookings match this status."                                  | Clear filter                  |
| No admin records        | "No stations yet." / "No classes yet." / "No runs published yet." | Create the first one          |
| No stations in combobox | "No stations match '{query}'."                                    | Check spelling; clear query   |

### 10.5 Success states

- **Booking created:** immediate navigation to payment with a brief "Seats held" confirmation;
  the countdown is the persistent success signal.
- **Payment initiated:** navigate to the gateway; no success claim before return.
- **Payment confirmed:** confirmation page; PNR is the hero; copy action announces success.
- **Admin create/publish:** persistent success panel with the new id and a next-step link; a toast
  alone is not sufficient for a record-creating action.
- **Copy PNR:** button changes to "Copied" for a few seconds and announces via a live region.

### 10.6 Countdown and polling

- The hold countdown is derived from `holdExpiresAt` and rendered as `mm:ss` (or `h:mm:ss` for
  long holds). It is advisory: at zero, re-fetch the booking before changing the UI.
- Warn at 2 minutes (amber) and 30 seconds (red). Announce those thresholds with
  `aria-live="polite"`; do not announce every tick.
- While the tab is hidden, pause visual ticking; on visibility change, re-fetch and recompute.
- Payment return polling: immediate, 2 s, 5 s, 10 s, then every 15 s for up to 60 s (proposed).
  Stop on terminal state, navigation or sign-out.
- Never extend a hold in the browser. There is no extension endpoint (G13); if it expires, the
  passenger starts again.

### 10.7 Banner and toast rules

- **Inline banner:** persistent, tied to the section, used for seat conflicts, payment state,
  validation summaries and dependency failures.
- **Toast:** transient confirmation for copy, save, or a background refresh; never the only
  signal for a booking or payment outcome.
- **Modal:** only for session expiry, destructive confirmation (clear selection, discard draft)
  and the mobile station picker. Not for routine errors.
- Toasts pause on hover/focus and are dismissible; they never contain PII.

---

## 11. Responsive layout

### 11.1 Breakpoints

| Name | Width        | Layout                                                                      |
| ---- | ------------ | --------------------------------------------------------------------------- |
| `xs` | 360–639 px   | Single column; bottom tabs; sticky CTA; one coach at a time                 |
| `sm` | 640–767 px   | Single column; wider cards; two-up class rows where space allows            |
| `md` | 768–1023 px  | Single-column checkout with the summary above the form; admin tables appear |
| `lg` | 1024–1279 px | Persistent admin sidebar; 2-column checkout with sticky summary             |
| `xl` | ≥1280 px     | Max 1200 px content; wider seat grid; no further density changes            |

### 11.2 Surface rules

| Surface     | Mobile                                                 | Tablet                                  | Desktop                                   |
| ----------- | ------------------------------------------------------ | --------------------------------------- | ----------------------------------------- |
| Header      | Logo + avatar; bottom tabs                             | Full links, no bottom tabs              | Full links                                |
| Search      | Stacked fields; full-width button                      | 2×2 grid                                | One row                                   |
| Results     | Stacked cards; class rows compact                      | Cards with side-by-side times           | Cards with full class table               |
| Trip detail | Timeline collapses to key stops + "Show all"           | Full timeline                           | Two-column: timeline + class panel        |
| Seat map    | One coach; horizontal coach tabs; sticky selection bar | Two coaches if they fit; list toggle    | Full coach grid + summary rail            |
| Passenger   | Sticky total/CTA; summary collapsible                  | Single column, summary on top           | 2 columns, sticky summary                 |
| Payment     | Full-width total and CTA                               | Single column                           | 2 columns                                 |
| Bookings    | Cards; status filter full width                        | Cards                                   | Cards or 2-column grid                    |
| Admin       | Drawer nav; forms stack; tables become cards           | Tables with horizontal scroll if needed | Sidebar + tables; coach editor side sheet |
| Dialogs     | Full-screen sheet                                      | Centered dialog                         | Centered dialog                           |

### 11.3 Mobile specifics

- Minimum touch target 44×44 px; seat hit area at least 44×44 px, with visible focus.
- Input font size at least 16 px to avoid iOS zoom.
- Sticky primary action respects `env(safe-area-inset-bottom)` and never covers the last field.
- The seat grid may scroll horizontally only inside its container; the page itself never scrolls
  sideways.
- The station combobox opens a full-height sheet with a search field, recent/selected state and a
  clear action. It traps focus and restores it on close.
- Long PNRs wrap or scroll inside a bordered block; the copy button remains reachable.
- Tables (admin runs, passenger/seat summary) become definition-list cards with labels, not
  shrunken columns.

### 11.4 Desktop specifics

- Checkout summary is sticky below the header and stops before the footer.
- The seat map uses the available width for one or two coaches, with the selected summary in a
  right rail. Do not stretch seats beyond a comfortable 56 px.
- Admin tables use sticky headers within a bounded scroll area; row actions remain visible.
- Hover is supplementary only; every action is reachable by keyboard and touch.

---

## 12. Accessibility

Target: WCAG 2.1 AA (NFR-012 proposed; treat as the design bar unless rejected).

### 12.1 Structure and navigation

- One `<main>` landmark per page; header/nav/footer landmarks; a skip link to the main content.
- A single `<h1>` per page; headings descend in order. The checkout stepper has an accessible
  name and `aria-current="step"`.
- Focus moves to the new page heading after navigation; on validation failure it moves to the
  summary or first invalid field.
- The mobile drawer traps focus, closes on Escape and restores focus to the trigger.
- Breadcrumbs use a labelled navigation landmark.

### 12.2 Forms

- Every control has a persistent visible label; placeholders are never the only label.
- Required fields are marked in text and with `aria-required`; errors are linked with
  `aria-describedby` and announced.
- Error summaries list links to each invalid field. Success is announced with a status role.
- Group passenger cards with `fieldset`/`legend` (or an equivalent accessible group) and include
  the traveller number in the group name.
- Autocomplete tokens are used for email, name and password fields.

### 12.3 Seat selection

- The grid is a labelled group, not a canvas. Each seat is a button with an accessible name:
  "Coach B, seat 05, available" / "selected" / "unavailable".
- Arrow-key movement between seats, Space/Enter to toggle, Home/End to jump within a row, and a
  visible focus ring. The list view is an equivalent path for screen-reader and switch users.
- The legend is text, not colour alone. Selected and unavailable seats also differ by border,
  icon or fill pattern.
- Changing coach announces the coach name and available count.
- The sticky summary announces selection changes politely, not on every keystroke.

### 12.4 Time, status and motion

- Countdown thresholds are announced; the ticking seconds are not a live region.
- Payment-state changes use `role="status"` with concise text; errors use `role="alert"` sparingly.
- Honour `prefers-reduced-motion`; no parallax, no animated route drawing that blocks content.
- Auto-advancing carousels do not exist. No content flashes more than three times per second.
- The PNR copy action is keyboard reachable and announces "Copied".

### 12.5 Visual and cognitive

- Text contrast ≥4.5:1; large text ≥3:1; focus indicators ≥3:1 against adjacent colours.
- Content remains usable at 200% zoom and 320 px reflow without loss of function.
- Plain-language copy, short sentences, no idioms in error states. Define "PNR" on first use:
  "Booking reference (PNR)".
- Timeouts are essential to inventory, so they cannot be extended arbitrarily; warn clearly,
  show the deadline, and offer a straightforward restart. This is the honest compromise for a
  hold-based system.
- No drag-only interactions; no colour-only status; no icon-only buttons without an accessible
  name.

---

## 13. Security and privacy in the interface

| Concern                | UI rule                                                                                                                                                                                                                                                                                     |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Session                | Cookie-based, `HttpOnly`; the UI never reads or stores the session token. Sign-out clears drafts and returns home.                                                                                                                                                                          |
| CSRF                   | Unsafe requests include the double-submit header via the API client; a CSRF failure is shown as a session/security error, not retried blindly.                                                                                                                                              |
| Authorization          | Route guards and hidden nav are UX only. A 403/404 from the API always wins.                                                                                                                                                                                                                |
| Another user's booking | Same generic 404 surface as a missing booking. Never show "this belongs to someone else".                                                                                                                                                                                                   |
| PII in URLs            | Never. URLs carry trip/booking ids and station codes only. Passenger names, ID numbers and emails stay in the request body/draft.                                                                                                                                                           |
| Draft storage          | Journey, class, seats and pre-booking form values may persist in `sessionStorage` for the tab. Passenger fields are cleared as soon as the booking is created; the booking id becomes the anchor. Cleared on confirmation, sign-out or expiry. No PII in `localStorage`, analytics or logs. |
| ID number              | Mask in summaries after booking (for example `••••1234`); full value only in the editable pre-booking form.                                                                                                                                                                                 |
| Payment                | No card fields, no card storage, no gateway secrets in the web app. The browser leaves for SSLCOMMERZ.                                                                                                                                                                                      |
| Error details          | Show safe messages and `requestId`; never show stack traces, SQL, gateway payloads or internal ids beyond booking/payment references.                                                                                                                                                       |
| Admin data             | Admin screens never display passenger PII; the MVP has no all-bookings view.                                                                                                                                                                                                                |
| Analytics              | If added later, no passenger names, emails, ID numbers, PNRs or free-text fields. Not in this design.                                                                                                                                                                                       |
| Open redirect          | `returnTo` accepts only internal relative paths; external URLs are dropped.                                                                                                                                                                                                                 |
| Copy/share             | Copying a PNR is explicit; the app never auto-shares or puts a PNR in a social preview.                                                                                                                                                                                                     |

---

## 14. Contract gaps (do not fake them)

These are places where the UI would need data or operations the API contract does not provide.
The UI must degrade honestly or the API must be extended through a reviewed contract change. No
endpoint is invented here.

| #   | Gap                                                                                                | Impact                                                                                    | Current UI response                                                                         | Resolution                                            |
| --- | -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| G1  | No `GET /admin/trains` or single-train read                                                        | Cannot list trains, discover ids for edit, or populate a train selector later             | Create-only flow; after `201`, offer "Set route now"; no fake list                          | Add admin train read endpoint(s)                      |
| G2  | No `GET` for a train's active route                                                                | Cannot prefill the route editor after the create session                                  | Route creation immediately after train creation; otherwise blocked                          | Add route read                                        |
| G3  | No `GET /admin/train-runs/{id}`                                                                    | No standalone run detail                                                                  | Drawer built from the list row; no edit/cancel                                              | Add run read if needed                                |
| G4  | No run update/cancel/status endpoint                                                               | No schedule changes or cancellations                                                      | Do not show controls; operator handles outside the app                                      | D4/D15 + API                                          |
| G5  | Seat map has no row/column/type/layout metadata; `seatType` is accepted on create but not returned | Cannot render a true coach map or window/aisle labels                                     | Ordered grid by coach and server order; list view; no layout claims                         | Add layout/type fields to seat DTO                    |
| G6  | No fare administration or fare read surface                                                        | Admin cannot configure prices; run publish may not produce sellable fares                 | No fare fields; warn that fares are not managed here (D2)                                   | D2 + admin fare contract                              |
| G7  | No cancellation/refund endpoints                                                                   | No cancel button, no refund status screen                                                 | View-only history; expired/confirmed copy; no dead buttons                                  | D4 + API                                              |
| G8  | `CreateBookingRequest` accepts a seat set, not passenger→seat mapping                              | Cannot let a passenger choose which traveller gets which seat                             | Collect passengers separately; show server assignment after booking                         | Add mapping or accept server assignment as policy     |
| G9  | Payment return URL/reference is decided by Q5/A15                                                  | The return page cannot know which booking to check if the gateway returns no reference    | Prefer `/bookings/{id}/return`; do not build a success-query page; mark blocked             | Q5/A15 + server-configured return URL                 |
| G10 | No ticket artifact/QR and no PNR-only lookup                                                       | Cannot offer a downloadable ticket or guest lookup                                        | Confirmation shows PNR/itinerary; print is not called a valid ticket                        | Q17/D12                                               |
| G11 | No admin all-bookings search                                                                       | No support/ops booking lookup                                                             | Admin sees own bookings only                                                                | Q11                                                   |
| G12 | No payment history endpoint                                                                        | Only `latestPayment` is available on a booking                                            | Show the latest payment; no history table                                                   | Add read model if needed                              |
| G13 | No hold extension endpoint                                                                         | A slow passenger cannot extend the hold                                                   | Show the deadline; at zero, re-fetch and restart                                            | D3/Q7 if extension is desired                         |
| G14 | No profile update endpoint                                                                         | Account screen is read-only                                                               | Show email/name/role; no edit form                                                          | Q16                                                   |
| G15 | No notification/delivery status                                                                    | Cannot promise "email sent"                                                               | No email claim; confirmation is in-app only                                                 | Q14/D18                                               |
| G16 | No seat blocking/maintenance endpoint                                                              | Admin cannot block a seat                                                                 | No blocking UI                                                                              | D15                                                   |
| G17 | Route stops expose offsets, not absolute intermediate timestamps                                   | Absolute intermediate clock times would require client arithmetic across the service date | Show endpoints as absolute times and intermediate stops as offsets; no computed clock times | Add absolute stop times, or approve offset arithmetic |

Additional contract observations that shape the UI:

- A booking cannot be edited after creation. The passenger step therefore warns before submit,
  and the payment page offers no "edit" action.
- A trip detail request requires `from` and `to`; all trip deep links must carry both. A bare
  `/trips/{id}` link is invalid.
- The seat map requires `travelClassId`; the draft must retain the class chosen on the trip page.
- There is no total count on list responses; the UI shows "Load more", never "1–20 of 143".
- `SEAT_UNAVAILABLE` is a normal business outcome, not a crash; it has a dedicated recovery path.
- Intermediate route stops carry offsets only; absolute stop times would need either API support
  or approved client arithmetic (G17).

---

## 15. Unresolved UX decisions

These must be resolved before the relevant screen is considered final. Proposed defaults are
design intent, not approvals.

| #   | Decision                                                              | Proposed default                                                                                      | Maps to            |
| --- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------ |
| U1  | Where the auth gate sits in the booking flow                          | After seat selection, before passenger details; draft preserved                                       | — (design default) |
| U2  | Manual seat selection, automatic assignment, or both                  | Show manual selection and "Choose seats for me" behind a flag; do not ship both until D5              | Q13, D5, A5        |
| U3  | Maximum travellers per booking                                        | UI stepper 1–6 provisional; server remains authoritative                                              | Q7, D8, A6         |
| U4  | Hold TTL and sales cutoff copy                                        | Render only server `holdExpiresAt`; no invented duration                                              | Q7, D3             |
| U5  | Required passenger fields, PII, retention                             | Full name required; age/gender/ID optional until D11                                                  | Q16, D11, A4       |
| U6  | Fare breakdown, child fares, taxes, rounding                          | Show per-passenger fare and server total; no invented lines                                           | Q4, D2, A8         |
| U7  | Mixed-class bookings                                                  | One class per booking; do not offer mixed class                                                       | Q25, A7            |
| U8  | Cancellation/refund UX                                                | No UI; view-only states                                                                               | Q7, D4, A9         |
| U9  | Ticket artifact, print validity, PNR-only lookup                      | In-app confirmation only; print labelled pending                                                      | Q17, D12, A11      |
| U10 | Email/SMS confirmation                                                | No delivery promise; in-app confirmation                                                              | Q14, D18           |
| U11 | Language and formatting                                               | English only, `en` locale, BDT/Asia/Dhaka; copy externalised                                          | Q15                |
| U12 | Operator branding, legal copy, support contacts                       | Neutral "Railway" placeholder; no invented legal text                                                 | Q18                |
| U13 | Email verification gate                                               | No wall until Q6/A3 decides; then gate before booking                                                 | Q6, A3             |
| U14 | Session lifetime and mid-checkout expiry UX                           | Modal + sign-in + return to step; server decides session                                              | Q6, A2             |
| U15 | Overnight/service-date presentation                                   | Show `+1 day` from API timestamps; do not split the run                                               | Q20, A17           |
| U16 | Admin UI scope vs seed/API-only operations                            | Build only the pages supported by endpoints; mark the rest blocked                                    | Q11, Q24, A10      |
| U17 | Rate-limit numbers and copy                                           | Use `Retry-After`; never publish invented numbers                                                     | Q23, A14           |
| U18 | Payment return URL and reference                                      | Prefer booking-id return route; block until Q5/A15 confirms                                           | Q5, A15            |
| U19 | Saved travellers / repeat booking                                     | Not in MVP; no "save passenger" control                                                               | Q16                |
| U20 | Auth endpoint shape and BetterAuth error normalization                | Use the documented `/auth/*` paths; map library errors to the standard envelope where possible        | Q6, A1, A16        |
| U21 | Idempotency-key requirement and retention                             | Treat booking creation and payment initiation as requiring a key; assume 24 h retention until changed | D16, A12           |
| U22 | Cursor pagination and no total counts                                 | Use `nextCursor` and "Load more"; do not show totals                                                  | A13                |
| U23 | Late/duplicate capture: who acts, SLA, and what the passenger is told | Show "payment under review", no retry, and a reference; do not invent an SLA                          | Q19, D13           |

---

## 16. UX acceptance scenarios

These are design-level scenarios; they become e2e tests when the web app is implemented (stage 7).
They complement, not replace, the API and domain tests.

| ID    | Given / when / then                                                                                                                                   | Reference           |
| ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| UX-01 | Given a guest, when they enter the same origin and destination, then an inline error appears and no request is sent; the API also rejects it          | FR-034, AC-01.2     |
| UX-02 | Given a sold-out class, when results render, then the class is visible and marked sold out, not omitted                                               | AC-01.3             |
| UX-03 | Given a guest with selected seats, when they continue, then sign-in appears, the draft survives, and the seat map is revalidated                      | FR-040, U1          |
| UX-04 | Given two users select the same seat, when the second creates the booking, then they see a seat-conflict recovery and no partial booking              | FR-045/046, AC-04.1 |
| UX-05 | Given a double-click on "Reserve seats", then only one booking exists and the UI shows one payment page                                               | E12, D16            |
| UX-06 | Given a payment whose IPN is delayed, when the return page loads, then it shows "still confirming" and later confirms without a second payment        | FR-058/059, AC-06.1 |
| UX-07 | Given a crafted return URL with `status=success`, then no confirmation is shown unless the API reports `confirmed`                                    | AC-07.1             |
| UX-08 | Given a definitive payment failure, then the booking remains pending, the hold countdown is visible, and retry is offered while active                | FR-062              |
| UX-09 | Given a hold that expires on the payment page, then the CTA disables, the booking re-fetches, and the expired state explains that seats were released | FR-048/049, AC-05.1 |
| UX-10 | Given a payment after expiry, then the booking shows `payment_review`, no retry, and a support reference                                              | E5, D13             |
| UX-11 | Given another user's booking id, then the UI shows the same 404 surface as a missing booking                                                          | FR-071, AC-09.2     |
| UX-12 | Given a passenger opening `/admin`, then a 403 surface appears and no admin data is rendered                                                          | FR-001/003, AC-10.2 |
| UX-13 | Given a `429`, then the form is preserved and a `Retry-After` countdown is shown                                                                      | A14                 |
| UX-14 | Given a `503` during payment initiation, then retry uses the same idempotency key and the hold is not lost                                            | API guide §8        |
| UX-15 | Given a 360 px viewport and keyboard only, then search, seat selection, passenger details and payment are completable                                 | NFR-012/013         |
| UX-16 | Given a countdown crossing 2 minutes and 30 seconds, then the visual warning changes and the thresholds are announced without per-second noise        | NFR-012             |
| UX-17 | Given a duplicate station code, then the admin form shows a field-level conflict and keeps the rest of the form                                       | FR-020              |
| UX-18 | Given an unexpected `500`, then a safe message with `requestId` is shown; no stack trace or internal detail appears                                   | NFR-009             |

---

## 17. Traceability

| Requirements                                       | UI surfaces                                                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-010…FR-018 (accounts)                           | `/sign-in`, `/sign-up`, `/auth/complete`, `/account`, auth gate                                                                                         |
| FR-020…FR-025 (catalog/inventory admin)            | `/admin/stations`, `/admin/trains/new`, `/admin/trains/[id]/route`, `/admin/travel-classes`, `/admin/runs/new` (FR-025 may move admin to API/seed, Q11) |
| FR-030…FR-034 (search/availability)                | `/`, `/search`, `/trips/[id]`, `/trips/[id]/seats`                                                                                                      |
| FR-040…FR-050 (booking/hold/PNR), excluding FR-051 | `/checkout/[tripId]/passengers`, `/bookings/[id]/pay`, `/bookings/[id]/confirmation`                                                                    |
| FR-055…FR-063 (payment), excluding FR-063          | `/bookings/[id]/pay`, `/bookings/[id]/return`, confirmation                                                                                             |
| FR-070…FR-073 (post-booking)                       | `/bookings`, `/bookings/[id]`, confirmation (ticket artifact deferred)                                                                                  |
| NFR-002/003 (authz/validation)                     | 403/404 surfaces; field error mapping; server-authoritative copy                                                                                        |
| NFR-009 (observability)                            | Request-id on error surfaces                                                                                                                            |
| NFR-011 (privacy)                                  | §13                                                                                                                                                     |
| NFR-012 (accessibility)                            | §12                                                                                                                                                     |
| NFR-013 (responsiveness)                           | §11                                                                                                                                                     |
| NFR-014 (OpenAPI)                                  | API calls are derived from `05-api-specification.yaml`; no undocumented endpoint used                                                                   |

---

## 18. Out of scope and next steps

**Explicitly out of scope for this design:**

- Cancellation, refunds, waitlist/RAC, quotas and no-show handling (Q7/D4).
- PDF/QR tickets, PNR-only lookup, wallet passes (Q17/D12).
- Admin all-bookings search, reports, analytics dashboards (Q11).
- Fare configuration, tax/fee breakdown, child fares (Q4/D2).
- Seat blocking/maintenance, turnaround buffers, re-seating (D15).
- Saved travellers, saved cards, loyalty, notifications and language switching (Q14/Q15/Q16).
- Dark mode, native apps, offline booking.
- React components, route handlers, data fetching code, tests or API changes. This document is
  design only.

**Before stage 7:**

1. Approve the experience and resolve U1, U2, U3, U5, U9, U12, U16, U18 and U20–U23.
2. Decide whether the MVP admin experience is a UI or an API/seed flow (Q11/FR-025). If it is a
   UI, add the missing admin read endpoints (G1–G3) before building the screens.
3. Decide whether a realistic coach map is required. If yes, add seat layout metadata (G5);
   otherwise ship the ordered grid and list view described here.
4. Confirm the payment return reference with SSLCOMMERZ (G9).
5. Revisit §14 after each API change; remove gaps that close, and never add a screen that depends
   on an undocumented endpoint.

The web app is roadmap stage 7. This design informs that stage but does not authorise starting it,
and it does not permit skipping the API stages that precede it.
