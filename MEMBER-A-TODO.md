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

## Settings banner (top of Plan Trip page)

- [ ] API key input field — stored in `localStorage` under `routeai.settings`, never hard-coded or committed
- [ ] Model dropdown with these options (label → `model` value):

  | Label | Value |
  |-------|-------|
  | GPT-OSS 120B (default) | `openai/gpt-oss-120b` |
  | DeepSeek V4.1 Flash (fast) | `deepseek-ai/DeepSeek-V4.1-Flash-1017-fast` |
  | DeepSeek V4.1 Flash | `deepseek-ai/DeepSeek-V4.1-Flash-1017` |
  | Qwen3 30B A3B | `Qwen/Qwen3-30B-A3B-Instruct-2507` |
  | Kimi K3 | `moonshotai/Kimi-K3` |
  | GLM 5.3 | `zai-org/GLM-5.3` |
  | GLM 5.3 Flash | `zai-org/GLM-5.3-Flash` |
  | Gemma 3 27B (fallback) | `google/gemma-3-27b-it` |

- [ ] Save button
- [ ] "Saved" status indicator
- [ ] Model badge (shows currently selected model)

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
