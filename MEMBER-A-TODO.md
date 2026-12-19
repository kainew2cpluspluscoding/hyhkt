# Member A — To-Do List

**Slice:** Skeleton and Wizard  
**You own:** `index.html` regions `/* @owner A: shell */` and `/* @owner A: wizard */`  
**Branch:** `a/wizard` → merge into `main` (you are also the day's integrator)

---

## Checkpoints you must hit

| Time | What must be ready |
|------|-------------------|
| 10:45 | Read the plan; flag any change to the trip object out loud before touching it |
| 12:30 | Skeleton live on the public link, every screen reachable with hard-coded sample data, checked on a real phone |
| 13:50 | Core real (support B's AI generation flowing through) |
| 14:45 | Feature freeze — fixes only |
| 14:50 | First submission after team preview and yes |
| 15:20 | Final resubmit only if something improved |

---

## Shell (page structure)

- [ ] Create `index.html` as the single deliverable file — no framework, no build step, no server
- [ ] Add `<meta name="viewport" content="width=device-width, initial-scale=1">` (and `viewport-fit=cover` for notched phones) in the very first commit
- [ ] Build sticky nav — collapses to a compact bar with `env(safe-area-inset-*)` safe-area insets on small screens
- [ ] Set up two page regions: **Plan Trip** page and **Roadmap** page (C owns the roadmap content; you own the shell around it)
- [ ] Add print styles: nav, chatbox and modals hidden, stop cards unbroken

---

## API key setup (replaces Settings banner)

The Settings banner (API key input + model dropdown) has been **removed from the UI**. The key is loaded silently via a gitignored `config.js` file instead.

- [x] ~~Settings banner~~ — removed from the page
- [ ] Create `config.js` locally (gitignored, never committed) with your Nebius API key:
  ```js
  window.ROUTEAI_CONFIG = {
    apiKey: "YOUR_NEBIUS_KEY_HERE",
    model:  "openai/gpt-oss-120b"
  };
  ```
- [ ] `config.example.js` is committed as a template — teammates copy it to `config.js` and fill in their own key
- [ ] On page load, `_restoreSettings()` reads `window.ROUTEAI_CONFIG` and silently saves the key to `localStorage` under `routeai.settings`
- [ ] Member B's `generateItinerary()` reads the key from `localStorage` via `getSettings()` — no changes needed on B's side
- [ ] The AI model is fixed to `openai/gpt-oss-120b` by default (can be changed in `config.js`)
- [ ] If `config.js` is missing, the app still loads — an error only appears when Generate is clicked

> **Share the key with teammates** privately (WhatsApp / Telegram). Never send it over GitHub.

---

## Wizard (5 steps, Plan Trip page)

- [ ] **Step 1 — Travellers:** counters for infant, child, teen, adult, senior
- [ ] **Step 2 — Destination:** city input (C, D fill in hotel; you own the step shell)
- [ ] **Step 3 — Schedule:** start date, end date, daily start time, daily end time — use native date/time pickers (not custom widgets); font ≥ 16px so iOS does not zoom on focus
- [ ] **Step 4 — Preferences:** transport selector, pace selector, themes chips, interests sliders, budget-per-person-per-day input, diet selector, special requests text area
- [ ] **Step 5 — Review and Generate:** summary of all wizard inputs, Generate button that calls `generateItinerary()` (owned by B)

---

## Trip object and state API

- [ ] Define the trip object shape in `localStorage` under `routeai.trip` (see data shape in PLAN.md)
- [ ] Implement `getTrip()` — returns current trip from localStorage
- [ ] Implement `setTrip(patch)` — merges patch into trip and writes back to localStorage + URL hash
- [ ] Mirror trip to URL hash for sharing (C reads it; keep the contract stable)
- [ ] Ensure `result` is only written by B's parser — your state layer must not mutate it except on explicit user edits

---

## Mobile rules (every piece of your slice must pass these)

- [ ] No horizontal scroll at 320px
- [ ] Wizard steps stack to one column below 768px
- [ ] Stat cards wrap 2-up then 1-up on small screens
- [ ] Tap targets ~44px: wizard chips, counters, all interactive elements
- [ ] All inputs 16px font or larger (prevents iOS auto-zoom)
- [ ] Modals become full-screen bottom sheets below 640px with a visible X button, closable with back gesture, focus-trapped
- [ ] Sticky nav has safe-area insets (`env(safe-area-inset-*)`)
- [ ] Motion respects `prefers-reduced-motion`
- [ ] Gradients and colour blocks never carry meaning alone — always pair with emoji + label
- [ ] **Open on a real phone (or 375px device mode) and verify before merging**
- [ ] **Check the 12:30 skeleton on a phone before calling it live**

---

## Muslim / Non-Muslim traveller identity (new feature)

This feature lives entirely inside your wizard slice (Step 4) and the shared trip object.

### What it does
When a user selects **Muslim traveller**, the AI (Member B) must generate a Muslim-friendly itinerary. When they select **Non-Muslim traveller**, the AI generates a broad Malaysian itinerary with no restrictions.

### UI — Step 4 addition (already built in `index.html`)

- [ ] Two large selectable cards placed before the Diet field, inside a `radiogroup`:
  - **🕌 Muslim traveller** — default selected (green highlight). Feature pills: Mosques & surau · Halal-verified food · Prayer-time slots · Islamic heritage · Alcohol-free stops.
  - **🌏 Non-Muslim traveller** — switches to full dining and entertainment variety.
- [ ] Green info banner below the cards (visible only when Muslim is selected) explaining what the AI will produce: JAKIM-certified halal restaurants, Subuh-to-Isyak prayer slots, nearest mosque/surau per stop, Islamic heritage highlights, no alcohol-serving venues.
- [ ] Tap targets ≥ 44px; cards stack to full width on mobile; readable at 320px.
- [ ] Switching to Muslim → diet field auto-sets to `halal` (if it was on "No restriction").
- [ ] Switching to Non-Muslim → diet field resets to "No restriction" (if it was still on `halal`).

### Trip object change

- [ ] Add `muslimFriendly: true` to `TRIP_DEFAULTS` (defaults to Muslim-on).
- [ ] Persist `muslimFriendly` via `setTrip()` → saved to `localStorage` and URL hash.
- [ ] Restore toggle state correctly on page reload and when a share link is opened.

### Review step (Step 5)

- [ ] Add row `☪️ Muslim-friendly` to the review table.
  - Muslim on → `☪️ Yes — halal dining, prayer slots, mosques & Islamic heritage`
  - Muslim off → `🌏 No — full dining & entertainment variety`

### Contract for Member B (AI prompt builder)

When `trip.muslimFriendly === true`, B's prompt **must** include:
- Only halal-certified restaurants (JAKIM / state authority certified where possible)
- Prayer-time-aware scheduling: Subuh, Zohor, Asar, Maghrib, Isyak slots built into the day
- Nearest mosque or surau listed at every stop
- Islamic cultural & heritage highlights (historic mosques, Islamic arts venues, heritage trails)
- No alcohol-serving venues included

When `trip.muslimFriendly === false`, B uses the full range of Malaysian dining and entertainment.

### Mobile rules (same as the rest of your slice)

- [ ] Cards no horizontal scroll at 320px; full-width on small screens.
- [ ] `prefers-reduced-motion` respected for any card selection animation.
- [ ] Colour is never the only indicator — emoji + label always present on the cards.

---

## Integration duties (you are the day integrator)

- [ ] At each checkpoint, merge remaining branches into `main`
- [ ] Resolve merge conflicts only outside `@owner` blocks, or with the relevant member present
- [ ] Never edit inside another member's `@owner` block — post the fix to that member instead
- [ ] Push after each integration

---

## Working rules to keep in mind

- Cross-region calls go only through `getTrip()`, `setTrip(patch)`, `generateItinerary()`, `renderRoadmap(trip)` — do not reach into other members' regions directly
- If you need a hook that B, C, or D hasn't exposed yet, ask them to add it
- Tag any error cards you raise with `[shell]` or `[wizard]`
- Never commit an API key; revoke and reissue any key that appears in a commit or screenshot
