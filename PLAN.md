# RouteAI — build proposal (Team of 4)

## Pitch
RouteAI helps travellers plan a day-by-day trip anywhere in Malaysia by answering a short wizard; a Nebius AI model turns those answers into an editable, shareable roadmap with map links, budget and hotel hand-off to Agoda / Trip.com / Booking.com.

## Demo moment
A judge types nothing but a city, dates and a budget, presses Generate, and within seconds sees a real multi-day timeline for that city on their own phone.

## Stack and constraints
- One deliverable file: `index.html` (HTML + CSS + vanilla JS). No framework, no build step, no server.
- AI: Nebius Token Factory, `POST https://api.tokenfactory.nebius.com/v1/chat/completions`, OpenAI-compatible. Called straight from the browser: CORS preflight from this repo returned `access-control-allow-origin: *` with `authorization,content-type` allowed, so no proxy is needed.
- API key: entered by the user in the settings banner, stored in `localStorage` under `routeai.settings`. Never hard-coded, never committed. No key is shipped with the file.
- Model IDs below were read from the live catalog (`tokenfactory.nebius.com/api/public/models_info`) on the day of planning. If a call returns "model not found", re-check the catalog page before debugging anything else.

| Dropdown label | `model` value |
|---|---|
| GPT-OSS 120B (default) | `openai/gpt-oss-120b` |
| DeepSeek V4.1 Flash (fast) | `deepseek-ai/DeepSeek-V4.1-Flash-1017-fast` |
| DeepSeek V4.1 Flash | `deepseek-ai/DeepSeek-V4.1-Flash-1017` |
| Qwen3 30B A3B | `Qwen/Qwen3-30B-A3B-Instruct-2507` |
| Kimi K3 | `moonshotai/Kimi-K3` |
| GLM 5.3 | `zai-org/GLM-5.3` |
| GLM 5.3 Flash | `zai-org/GLM-5.3-Flash` |
| Gemma 3 27B (fallback) | `google/gemma-3-27b-it` |

Reasoning-first entries in the catalog are deliberately excluded: they emit thinking text before the JSON and waste the token budget.

## Data shape (decide this before any screen)
One record drives every screen, saved to `localStorage` under `routeai.trip` and mirrored into the URL hash for sharing:

```json
{
  "tripName": "KL Food Weekend",
  "city": "Kuala Lumpur",
  "state": "Federal Territory of Kuala Lumpur",
  "hotel": { "name": "...", "area": "...", "providerLinks": {} },
  "travellers": { "infant": 0, "child": 1, "teen": 0, "adult": 2, "senior": 0 },
  "dates": { "start": "2026-12-19", "end": "2026-12-21", "dailyStart": "09:00", "dailyEnd": "21:00" },
  "transport": "public transport",
  "pace": "balanced",
  "themes": ["Food", "Culture"],
  "interests": { "nature": 4, "food": 5 },
  "budgetPerPersonPerDay": 250,
  "diet": "halal",
  "muslimFriendly": true,
  "specialRequests": "",
  "model": "openai/gpt-oss-120b",
  "result": {
    "tripTitle": "", "weatherSummary": "", "weatherEmoji": "",
    "totalDistanceKm": 0, "estimatedBudgetTotal": 0,
    "days": [
      { "dayNumber": 1, "dayTitle": "",
        "stops": [ { "name": "", "type": "attraction|meal|rest|transport|hotel|prayer", "emoji": "", "colorGradient": "", "startTime": "", "durationHours": 0, "driveFromPrev": "", "address": "", "description": "", "entryFee": "", "rating": 0, "tags": [], "accessibilityNote": "", "nearestMosque": "", "tip": "" } ] }
    ]
  }
}
```

Rules that come with the shape:
- `muslimFriendly` (default true) selects the traveller-identity mode from the wizard's Step 4 toggle: Muslim traveller or Non-Muslim traveller. When it is true, B's prompt requires halal-certified restaurants only, Subuh-to-Isyak prayer slots as stops of type `prayer`, the nearest mosque or surau per stop in `nearestMosque`, Islamic heritage highlights and no alcohol-serving venues. When false, the prompt uses the full dining and entertainment range.
- Switching the toggle to Muslim sets `diet` to `halal` if it was "none"; switching to Non-Muslim resets it to "none" if it was still `halal`.
- A stop of type `prayer` renders with its own timeline dot colour and an emoji plus label, never colour alone.
- `result` is only written by the AI owner's parser, after validation. Screens read it; nothing mutates it except explicit user edits.
- `googleMapsUrl` is never taken from the model. Links are built from the stop name and city: `https://www.google.com/maps/search/?api=1&query=` + encodeURIComponent(name + ', ' + city).
- Hotel provider links are built from city + dates + traveller count at click time, not stored.
- Weather reads as "Typical weather for these dates", never "live".

## Screens
1. **Plan Trip** — settings banner (API key, model dropdown, Save, Saved status, model badge) and the 5-step wizard: Travellers, Destination, Schedule, Preferences (including the traveller-identity toggle and prayer/halal context for Muslim mode), Review and generate.
2. **Roadmap** — trip banner (title, dates, travellers, transport, city, Share, Edit Inputs, Book hotel), weather banner, stat cards (stops, days, distance, budget, model), day tabs, vertical timeline with numbered dots, colour blocks, connectors between stops, and per-stop card content.
3. **Floating chatbox** — bottom-right assistant with quick-suggestion chips and a typing indicator.

## Mobile compatibility (phone-first, applies to every slice)
Judges open the demo link on a phone, so every region ships against these rules and no slice counts as done until its screens pass them:
- `<meta name="viewport" content="width=device-width, initial-scale=1">` in A's shell from the first commit; no horizontal scroll at 320px anywhere.
- One column below 768px: wizard steps stack, timeline stays single-column, stat cards wrap 2-up then 1-up, day tabs become a horizontally scrollable row with scroll-snap and the active tab centred.
- Tap targets about 44px: wizard chips and counters, day tabs, connector labels, edit/delete/move buttons, chatbox launcher and send button.
- Inputs at 16px font size or larger so iOS does not zoom on focus; date and time inputs use native pickers, not custom widgets.
- Modals and the share sheet become full-screen bottom sheets below 640px, closable with a visible X and the back gesture; focus trapping still applies.
- Chatbox opens as a near-full-screen panel on small widths, quick-suggestion chips wrap, the input bar stays above the on-screen keyboard.
- Sticky nav collapses to a compact bar with safe-area insets (`viewport-fit=cover`, `env(safe-area-inset-*)`) for notched phones.
- Motion respects the reduced-motion setting; gradients and colour blocks never carry meaning on their own (emoji plus label).
- Print styles still apply: nav, chatbox and modals hidden, stop cards unbroken.
- Proof, not assumption: each owner opens their screens on a real phone (or 375px device mode) before merging; the 12:30 skeleton checkpoint is checked on a phone before it is called live.

## Ownership (vertical slices, one owner each)

| Member | Slice | Owns |
|---|---|---|
| A — Skeleton and wizard | Screens' shell: sticky nav, Plan Trip page, settings banner, all 5 wizard steps including the traveller-identity (Muslim / Non-Muslim) toggle and its diet auto-switching, the trip object and its localStorage/hash read/write | `index.html` regions: `/* @owner A: shell */`, `/* @owner A: wizard */` |
| B — AI | Prompt builder for the itinerary (city, days, travellers, transport, themes, pace, budget, diet, special requests, senior/kid flags, real-places-only, JSON-only), fetch call, defensive parse (strip fences, substring first `{` to last `}`, defaults for missing stop fields, `max_tokens` 6000, trip capped at 7 days), error card, sample itinerary replay, model table above | Region `/* @owner B: ai */` |
| C — Roadmap | Timeline UI, day tabs, stat cards, connectors, edit mode (edit/delete/move modal), share modal, add-a-stop modal, URL-hash share | Region `/* @owner C: roadmap */` |
| D — Chat, hotel, polish | Chatbox with system prompt "You are a Malaysia travel assistant", short-answer limit, trip context, typing indicator; hotel picker in the destination step plus provider deep links (Agoda, Trip.com, Booking.com — verify each URL's parameters against the live site before wiring); phone-width QA pass over all three screens; the 2-minute pitch script | Regions `/* @owner D: chat */`, `/* @owner D: hotel */` |

Each slice can be demoed alone against the shared trip object.

## Not building
Real booking or payment (links only), live weather data, accounts or a backend, anything outside the single HTML file.

## Must / Should / Could
- **Must** (A + B + C): wizard end to end, generate with loading overlay and error card, timeline with day tabs and stat cards, sample-itinerary replay — every Must screen passing the mobile rules above at 375px.
- **Should** (C + D): edit mode, share modal with working hash links, chatbox, hotel picker and provider deep links.
- **Could**: add-a-stop modal, print/PDF, connector polish, growing the city list past the popular ~30, provider-chip refinements.

## Checkpoints (submission closes 15:30)
- 10:45 — scope fixed (this file read by all four; any change to the trip object requires saying so out loud first)
- 12:30 — skeleton live on the public link, every screen reachable with hard-coded sample data and checked on a phone
- 13:50 — core real: a real Nebius generation renders the timeline
- 14:45 — feature freeze; only fixes
- 14:50 — first submission, after a preview and a yes from the team
- 15:20 — final resubmit only if something improved

## Working rules that stop debugging clashes
1. **One region, one owner.** Never edit inside another member's `@owner` comment block, even for a "quick fix". Post the fix to that member instead, or wait for the 30-minute integration slot. Region boundaries in `index.html`:

```
<style>   /* @owner A: shell-styles */ … /* @owner C: roadmap-styles */ … /* @owner D: chat-styles */
<body>    nav (A) | plan page (A) | roadmap page (C) | chatbox (D) | modals (C)
<script>  state + storage/hash (A) | ai (B) | roadmap render + edits + share (C) | chat + hotel links (D)
```

2. **Branches.** One `main` and one branch per member (`a/wizard`, `b/ai`, `c/roadmap`, `d/chat`). A member merges their own branch into `main`. Integrator for the day is A; at each checkpoint A merges remaining branches, resolves nothing inside an owner block without that member present (in person or in chat), and pushes.
3. **Contract first.** Cross-region calls go only through the documented state API (`getTrip()`, `setTrip(patch)`, `generateItinerary()`, `renderRoadmap(trip)`). If a needed hook is missing, ask the owner to add it rather than reaching into their region.
4. **Reproduce before fixing, in your own region.** Read the first error, not the last line. If the fault is in another region, hand it over with the exact error text and the step that produced it; do not both fix it at once. Two people editing the same region is the clash this whole section exists to prevent.
5. **Tag every error card** with the region that raised it (`[ai]`, `[roadmap]` …). When something breaks at 14:00, the tag says whose region to look in, and that person fixes it while the others keep building.
6. **Nobody regenerates the shared sample.** Sample itinerary JSON is committed once by B and treated as frozen data; C and D develop against it, so their screens never depend on the network.
7. **Key hygiene.** Keys live only in the settings banner at demo time. Any key seen in a commit, a screenshot or a paste is revoked and reissued.

## Demo-day fallback ladder
1. Live Nebius call with the user's key.
2. Same call against the fast DeepSeek Flash model.
3. Saved sample itinerary replay (works with no key and no network).
Share and chat degrade to a friendly offline message rather than a silent failure.
