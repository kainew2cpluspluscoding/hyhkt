# Part B — AI itinerary generation: build spec and double-check list

Owner: Member B. Region marker in `index.html`: `/* @owner B: ai */` (script region only).
PLAN.md gives B no style or body region. The loading overlay and error card therefore have to be created from JS inside the `ai` region, with their CSS injected from that same region (a `<style>` element added by B's script). If B would rather have real `ai-styles` and body regions, say so out loud and get A's agreement before the shell is built, because it changes the region map in PLAN.md.
B reads the shared trip object via `getTrip()` and writes `trip.result` via `setTrip(patch)`, only after validation (the one other write, `trip.model` on a fallback switch, is covered under State rules). B does not touch the wizard (A), the roadmap render (C), or the chat and hotel links (D).

## What B builds

1. Prompt builder: turns the trip object into a system + user message for the itinerary.
2. Fetch call to Nebius Token Factory: `POST https://api.tokenfactory.nebius.com/v1/chat/completions` (OpenAI-compatible), called straight from the browser. No proxy.
3. Defensive parser: strips code fences, takes the substring from the first `{` to the last `}`, parses, fills defaults for missing stop fields.
4. Validator: checks the parsed shape before anything is written to `trip.result`.
5. Loading overlay shown during generation.
6. Error card, tagged `[ai]`, with a retry action and a fallback action.
7. Sample itinerary replay: works with no key and no network.
8. Model table (dropdown values) and fallback ladder.
9. `generateItinerary()`: the one public entry point other regions call.

## Request rules

- Endpoint: `https://api.tokenfactory.nebius.com/v1/chat/completions`, header `Authorization: Bearer <key>`, `Content-Type: application/json`.
- Key comes only from `localStorage` `routeai.settings` (set by A's settings banner). Never hard-coded, never committed, never logged, never put in the URL hash or in an error message.
- `max_tokens`: 6000.
- Trip length is `dates.start` to `dates.end` inclusive, capped at 7 days. If the dates span more, generate the first 7 days and tell the user in the UI (not silently).
- Non-streaming request; one response is parsed as a whole.
- Model IDs come from the table below. Read `trip.model`; if empty, use the default.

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

- Reasoning-first models are deliberately excluded: they emit thinking text before the JSON and waste the token budget.
- If a call returns "model not found", re-check the live catalog (`tokenfactory.nebius.com/api/public/models_info`) before debugging anything else.

## Prompt rules

The prompt must include, read from the trip object:

- city and state, number of days (from `dates.start` to `dates.end`, capped at 7)
- daily start and end time
- travellers by group (infant, child, teen, adult, senior), plus explicit senior and kid flags so the model avoids long walks, late nights and unsuitable venues
- transport, pace, themes, interest ratings
- budget per person per day, and the diet (for example halal)
- special requests
- hotel name and area, when set, so Day 1 starts and the last day ends sensibly

The prompt must demand:

- Real places only, in the named city. No invented venues.
- JSON only: no prose, no markdown fences, no thinking text.
- Exactly the `result` shape from PLAN.md (`tripTitle`, `weatherSummary`, `weatherEmoji`, `totalDistanceKm`, `estimatedBudgetTotal`, `days[]` with `stops[]`).
- Stop `type` is one of `attraction | meal | rest | transport | hotel`.
- Weather described as typical for the dates, never as live.
- No `googleMapsUrl` field. Links are built in code by C.
- Stops fit inside the daily start and end times, with a meal at sensible times and `driveFromPrev` for every stop after the first.

## Parsing and validation rules

- Read only `choices[0].message.content`. If it is missing, null or empty (for example when a model spends the whole token budget before answering), treat it as an invalid response.
- Strip code fences, then take the substring from the first `{` to the last `}`, then `JSON.parse`.
- Build `trip.result` from an allowlist: copy only the fields named in the PLAN.md data shape and drop everything else the model sent.
- Missing fields get defaults, never `undefined`: at result level, empty strings for `tripTitle`, `weatherSummary`, `weatherEmoji`; at day level, `dayTitle` as an empty string; at stop level, empty strings for text, `0` for numbers, `[]` for `tags`, a type-based fallback emoji and a default `colorGradient`.
- Numeric fields (`totalDistanceKm`, `estimatedBudgetTotal`, `durationHours`, `rating`) are coerced with `Number()`; anything that is not a finite number becomes `0`. Models often return `"RM 250"` or `"3 hours"` as strings.
- Unknown `type` values become `attraction`.
- Ignore any URL field the model returns. Nothing model-supplied is ever stored as a link.
- Validation passes only if: the parsed value is an object, `days` is a non-empty array, and each day's `stops` is an array. A day with a missing `stops` gets `[]`, and an empty `stops[]` is allowed, because C renders an "Add a stop" state for it. If every day has zero stops, validation fails.
- Day numbers are renumbered 1..n in order; days beyond 7 are dropped.
- On validation failure: do not write to `trip.result`, show the error card, and keep the previous result if one exists.
- Write to `trip.result` through `setTrip` only once, after validation. Never write a half-parsed result.
- Treat all model text as untrusted data. B never inserts it into the page with `innerHTML`; C renders it with `textContent`.

## Inputs you must handle

| Input | Effect |
|---|---|
| No API key saved | Error card "Add your API key in settings" with a "Use sample itinerary" action; no network call |
| Offline / network error | Error card tagged `[ai]` with retry and sample-replay actions |
| 401 / 403 | Error card: key rejected; never print the key |
| 400 / 404 "model not found" | Error card naming the model, suggesting another from the dropdown (the exact status code for an unknown model is unverified, so match on the message as well as the status) |
| 429 / 5xx | Error card with retry; offer the fast DeepSeek Flash model |
| Response is not JSON | Parser attempts fence strip and `{...}` substring; if still invalid, error card, previous result kept |
| Empty or missing `message.content` | Treated as invalid; error card, previous result kept |
| Truncated JSON (token limit) | Treated as invalid; error card suggests fewer days or a faster model |
| Empty `days` or non-array `days` | Validation fails; error card |
| Stop with missing optional fields | Defaults applied, no console errors |
| More than 7 days requested | First 7 generated; UI says so |
| User clicks Generate twice | Second click is ignored while a request is in flight (button disabled, overlay up) |
| User cancels or leaves during generation (Cancel, Escape, page unload) | Request is aborted with `AbortController`; no late write to `trip.result` |

## Loading overlay and error card

- Overlay blocks interaction, shows a progress message and the model name, has a Cancel button, and is announced to screen readers (`role="status"` or `aria-live="polite"`).
- Cancel aborts the request and closes the overlay. The user stays on the Plan page with the wizard state intact. A cancel is not an error: no error card is shown.
- Error card is tagged `[ai]` in its title, shows a plain-language reason, never shows the key or the raw response body, and offers: Retry, Try fast model, Use sample itinerary.
- Colour is never the only signal: the error card has an icon and a text label.

## State rules

- `generateItinerary()` is the only function other regions call. It returns a promise that resolves when `trip.result` is written (or rejects after the error card is shown). PLAN.md lists `renderRoadmap(trip)` in the state API but does not say who calls it after generation. Agree with A and C before building: either B calls it on success, or A's Generate handler does. Do not call it from both.
- B writes `trip.result` and nothing else, except `trip.model` if the fallback ladder switches models (and says so in the UI). PLAN.md does not give B ownership of `trip.model`, and A's settings banner shows the model badge, so confirm with A that a model switch by B updates the badge.
- A successful generation survives a reload (localStorage via `setTrip`).
- Sample replay goes through the same parse, default and validate path as a real response, then writes `trip.result` through `setTrip`, so downstream screens cannot tell the difference.
- The model dropdown UI belongs to A's settings banner, but the model table above is B's. PLAN.md does not say how A gets the list. Agree with A: either A copies the table, or B exposes it as a constant that A reads. Keep the two lists identical.

## Fallback ladder (demo-day)

1. Live Nebius call with the user's key and chosen model.
2. Same call against the fast DeepSeek Flash model (`deepseek-ai/DeepSeek-V4.1-Flash-1017-fast`).
3. Saved sample itinerary replay (no key, no network).

Each step down is visible to the user (a short notice), never silent.

## Sample itinerary

- B commits the sample JSON once, early (before the 12:30 skeleton checkpoint), as frozen data.
- It must match the `result` shape exactly and cover at least two days. It must include at least one meal, one rest and one transport stop.
- The first stop of day 1 has every field populated (C's first acceptance check renders it fully). Other stops leave some optional fields empty or missing so C and D can exercise their defaults.
- After it is committed, nobody regenerates or edits it, including B. C and D build against it so their screens never depend on the network.

## Mobile and accessibility (check on a real 375px viewport)

- Loading overlay and error card fit at 320px with no horizontal scroll.
- Overlay Cancel button and error card buttons are about 44px tall and stack on small widths.
- Error card text is at least 16px; contrast is strong.
- Motion in the overlay (spinner, progress) respects the reduced-motion setting.
- Focus moves to the overlay when it opens and returns to the Generate button when it closes; focus moves to the error card heading when an error appears.
- Escape cancels the overlay.

## Acceptance double-check (run each as stated, pass or fail)

1. With a valid key and the default model, a real generation for a city, dates and budget returns a result that passes validation and renders on the roadmap.
2. Each model in the dropdown table: one call per model returns either a valid result or a clear error card (no blank screen, no crash). Record which ones work.
3. No key saved: Generate shows the missing-key error card and makes no network request (check the Network tab).
4. Wrong key: error card says the key was rejected and the key text appears nowhere on the page or in the console.
5. Go offline and click Generate: error card appears; Retry works once back online.
6. Feed the parser a response wrapped in code fences and prose: JSON is still extracted.
7. Feed the parser truncated JSON: validation fails, the previous `trip.result` is unchanged, error card appears.
8. Feed a stop with only `name`, and another with `rating: "4.5"` and `durationHours: "2 hours"`: defaults and coercion apply, and nothing shows `undefined` or `NaN`.
9. Feed a stop with a model-supplied URL field: the URL is not stored and not rendered anywhere.
10. Request an 8+ day trip: only 7 days are generated and the UI says so.
11. Double-click Generate: exactly one request is sent.
12. Cancel during generation: request is aborted, no error card appears, `trip.result` is unchanged, wizard answers are intact.
13. "Use sample itinerary" works with the network disabled and renders the full roadmap.
14. Reload after a successful generation: the same roadmap is restored.
15. Search the repo, the git history and `index.html` for the actual API key value you used in testing: it appears nowhere. (Do not search for the string `Bearer `; the code legitimately contains it when building the header.)
16. Viewport sweep at 320, 375 and 768px: overlay and error card hold, buttons about 44px, no horizontal scroll.

## Out of scope for B

Wizard, settings banner and storage (A); roadmap rendering, edit mode, share (C); chatbox and hotel links (D). If a hook you need is missing from the state API (`getTrip()`, `setTrip(patch)`, `renderRoadmap(trip)`), ask the owner to add it; do not reach into another region.
