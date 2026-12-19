# Part C — Roadmap page: build spec and double-check list

Owner: Member C. Region markers in `index.html`: `/* @owner C: roadmap-styles */`, `/* @owner C: roadmap */`.
Everything below reads only the shared trip object via `getTrip()` and the state API in PLAN.md. Nothing in this slice calls the Nebius API, and nothing mutates `trip.result` except the explicit user edits listed here.

## What C builds

1. Trip banner: trip title, dates, traveller counts, transport, city, and the buttons Share, Edit Inputs, Book hotel.
2. Weather banner, labelled "Typical weather for these dates", built from `result.weatherSummary` and `result.weatherEmoji`.
3. Stat cards: total stops, number of days, estimated distance (`result.totalDistanceKm`), estimated budget (`result.estimatedBudgetTotal`), AI model used (`trip.model`).
4. Day tabs, one per `result.days[]` entry; switching tabs changes the visible day only.
5. Vertical timeline of the selected day's stops.
6. Travel connectors between consecutive stops, showing `driveFromPrev`.
7. Edit mode: toggle button that reveals edit, delete, move-up and move-down controls per stop.
8. Edit modal: change a stop's name and notes (description/tip).
9. Add-a-stop modal: name, start time, emoji/type, and an auto-built Google Maps link.
10. Share modal: copy link (URL hash), print / save as PDF, open the full route in Google Maps.

## Rendering rules

- Stop card shows: numbered dot, colour block with emoji and start time, name, tags, duration, rating, entry fee, accessibility note, tip, description, address as a clickable map link.
- Meal stops get a distinct dot colour, and the type is also readable from its emoji and label, never from colour alone. Prayer stops (type `prayer`, present when `trip.muslimFriendly` is true) get their own dot colour, the 🕌 emoji, and a `nearestMosque` note rendered as "🕌 Nearest mosque/surau: …" on every stop that carries one.
- Google Maps links are always built in code as `https://www.google.com/maps/search/?api=1&query=` + encodeURIComponent(stop.name + ', ' + trip.city). Never render a model-supplied URL.
- Every piece of AI text goes in via `textContent` or created elements, never `innerHTML` with model strings.
- Missing fields render as defaults (for example "Free" when entryFee is empty), never as `undefined` on screen.

## Inputs you must handle

| Input | Effect |
|---|---|
| `trip.result` null or empty | Show empty state with "Back to plan" action; never a blank page |
| One day | Day tabs still render as a single tab; no broken layout |
| Day with zero stops | Show that day's title with an "Add a stop" affordance |
| Stops with missing optional fields | Defaults as above; no console errors |
| Stops of type `prayer` (Muslim-friendly mode) | Render with their own dot colour, a 🕌 emoji and label, and the `nearestMosque` note where present |
| Hash link opened cold | Roadmap renders directly from the hash, Plan page skipped |
| Stop with very long name/description | Wraps; no horizontal scroll at 320px |

## State rules

- Edits, deletes, moves and added stops write through `setTrip`, then re-render. The change survives a page reload (localStorage).
- Share copies a URL containing the current trip state; opening that URL restores the same roadmap.
- Print/PDF uses the browser's print dialog with a print stylesheet that hides nav, chatbox and modals.
- "Open full route" opens one Google Maps link covering all stops of the selected day (or the whole trip — pick one, label the button to match, and use it consistently).

## Accessibility and mobile (check each one on a real 375px viewport)

Proof, not assumption: open these screens on a real phone (or 375px device mode) before merging this slice — phone-first is a shared acceptance rule in PLAN.md, not a polish pass at the end.

- No horizontal scroll at 320px.
- Tap targets about 44px, including day tabs, connector labels and modal buttons.
- Below 768px everything is single column; the timeline stays one column and stat cards wrap 2-up, then 1-up, without clipped numbers.
- Day tabs become a horizontally scrollable row below 768px, with scroll-snap and the active day's tab brought into view on switch; they remain reachable and operable with arrow keys, each with an accessible name ("Day 1 – title").
- Trip banner buttons (Share, Edit Inputs, Book hotel) wrap or stack on small widths instead of overflowing or shrinking below 44px.
- Edit/delete/move buttons have visible labels or aria-labels; move-up on the first stop and move-down on the last stop are disabled, not hidden surprises.
- Modals (edit stop, add stop, share) turn into full-screen bottom sheets below 640px, closable with a visible X and the back gesture; focus trap and Escape still work.
- Respect the reduced-motion setting for any timeline or modal animation.
- Stop type is readable without colour (emoji + label).
- Body text at least 16px; contrast strong on gradient colour blocks.
- The sticky nav collapses to its compact bar with safe-area insets (`env(safe-area-inset-*)`), and the timeline's last card clears the floating chatbox launcher, which stays above safe-area insets on notched phones.

## Acceptance double-check (run each as stated, pass or fail)

1. Load the roadmap from the frozen sample itinerary: all five stat cards show plausible numbers, day tabs count equals `result.days.length`, first stop of day 1 renders fully.
2. Click each day tab: only that day's stops change; banner and stats do not re-render wrongly.
3. Toggle edit mode: buttons appear on every stop and disappear on toggle-off; page does not jump.
4. Edit a stop name, then reload the page: the new name persists.
5. Move a meal stop up one position: the connector text updates to the new neighbour pair.
6. Delete the last stop of a day: no orphan connector remains at the bottom of the timeline.
7. Add a stop with a name only: card renders with defaults and a working Google Maps link.
8. Copy share link, open it in a private window: the same roadmap appears without touching the Plan page.
9. Print preview: one continuous document, nav and chatbox hidden, no clipped stop cards.
10. Open every map link on the sample itinerary: each resolves to a Google Maps search for that stop in the trip city.
11. Break the sample deliberately (empty `result`, empty `days`, empty `stops[]`): each time the page shows the empty state, not a crash.
11b. Load the sample in Muslim-friendly mode: the day-1 prayer stop renders with its distinct dot and the nearest-mosque note appears on the stops that carry it.
12. Run the viewport sweep at 320, 375 and 768px: layout holds, stat cards wrap correctly, day tabs scroll-snap with the active day visible, and the banner buttons never shrink below 44px.
13. Confirm the modals on a phone-width viewport: each opens as a full-screen sheet, closes by X and by the back gesture, and keeps focus inside while open.

## Out of scope for C

API keys and generation flow (B), chatbox (D), hotel picker and provider links (D), wizard (A). If a hook you need is missing from the state API, ask A to add it; do not reach into another region.
