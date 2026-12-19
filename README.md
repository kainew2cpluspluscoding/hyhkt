# RouteAI 🗺️

> AI-powered day-by-day trip planner for Malaysia — built for the Confident Muslim hackathon.

A judge types a city, dates and a budget, presses **Generate**, and within seconds sees a real multi-day itinerary on their phone — with an interactive map, stat cards, an editable timeline, a floating travel assistant, and full **Muslim-friendly mode** (halal dining, prayer-time slots, mosques & Islamic heritage).

---

## Live demo

Open `index.html` directly in any browser. No server, no install, no build step.

```
c:\Users\User\orca\hyhkt\index.html
```

> **Requires** a `config.js` file in the same folder with your Nebius API key (see [Setup](#setup) below).

---

## Features

### ✏️ Plan Trip wizard (5 steps)
| Step | What you fill in |
|------|-----------------|
| 1 — Travellers | Counters for infant, child, teen, adult, senior |
| 2 — Destination | City, state, trip name, hotel name & area |
| 3 — Schedule | Start / end date, daily start / end time |
| 4 — Preferences | Transport, pace, themes, interest sliders, budget, diet, Muslim / Non-Muslim identity |
| 5 — Review & Generate | Full summary + Generate button |

### 🕌 Muslim-friendly mode
Selecting **Muslim traveller** tells the AI to:
- Include only **JAKIM / state-authority certified halal** restaurants
- Build **prayer-time slots** (Subuh, Zohor, Asar, Maghrib, Isyak) into every day
- List the **nearest mosque or surau** at each stop
- Highlight **Islamic cultural & heritage** sites (historic mosques, Islamic arts venues, heritage trails)
- Exclude alcohol-serving venues entirely

Selecting **Non-Muslim traveller** unlocks the full range of Malaysian dining, nightlife and entertainment.

### 📍 Roadmap page
- Trip banner with title, dates, travellers, transport and city
- Typical weather summary
- Stat cards: total stops · days · distance · budget · AI model used
- Day tabs (horizontally scrollable on mobile, scroll-snap)
- Vertical timeline with colour-coded stop cards, travel connectors and numbered dots
- Interactive **Leaflet map** showing all stops for the selected day
- **Edit mode** — edit, delete, move-up, move-down per stop
- **Add-a-stop** modal
- **Share modal** — copy URL hash link, print / save as PDF, open full route in Google Maps

### 💬 Floating chat assistant
- Bottom-right chatbox with quick-suggestion chips
- System prompt: *"You are a Malaysia travel assistant"*
- Short-answer limit, trip context awareness, typing indicator
- Near-full-screen panel on small screens

### 🏨 Hotel finder
- Hotel name + area input in the Destination step
- One-click deep links to **Agoda**, **Trip.com** and **Booking.com** pre-filled with city, dates and traveller count

### 📱 Phone-first
Every screen is built and tested at 375px. No horizontal scroll at 320px. 44px tap targets throughout. Native date/time pickers. iOS zoom prevented (16px+ inputs). Reduced-motion respected.

---

## Stack

| Layer | Technology |
|-------|-----------|
| Deliverable | Single `index.html` — HTML + CSS + vanilla JS |
| AI | [Nebius Token Factory](https://tokenfactory.nebius.com) — OpenAI-compatible `POST /v1/chat/completions` |
| Map | [Leaflet 1.9.4](https://leafletjs.com) via CDN |
| Fonts | [Inter](https://fonts.google.com/specimen/Inter) via Google Fonts |
| Storage | `localStorage` (`routeai.trip`, `routeai.settings`) + URL hash for sharing |
| Hosting | None — open the file locally or deploy to any static host (GitHub Pages, Netlify, etc.) |

### AI models available

| Label | Model ID |
|-------|----------|
| GPT-OSS 120B *(default)* | `openai/gpt-oss-120b` |
| DeepSeek V4.1 Flash (fast) | `deepseek-ai/DeepSeek-V4.1-Flash-1017-fast` |
| DeepSeek V4.1 Flash | `deepseek-ai/DeepSeek-V4.1-Flash-1017` |
| Qwen3 30B A3B | `Qwen/Qwen3-30B-A3B-Instruct-2507` |
| Kimi K3 | `moonshotai/Kimi-K3` |
| GLM 5.3 | `zai-org/GLM-5.3` |
| GLM 5.3 Flash | `zai-org/GLM-5.3-Flash` |
| Gemma 3 27B *(fallback)* | `google/gemma-3-27b-it` |

---

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/kainew2cpluspluscoding/hyhkt.git
cd hyhkt
```

### 2. Create your local config file

```bash
# Windows
copy config.example.js config.js

# Mac / Linux
cp config.example.js config.js
```

### 3. Add your Nebius API key

Open `config.js` and replace the placeholder:

```js
window.ROUTEAI_CONFIG = {
  apiKey: "PASTE_YOUR_NEBIUS_API_KEY_HERE",
  model:  "openai/gpt-oss-120b"
};
```

Get a free key at [tokenfactory.nebius.com](https://tokenfactory.nebius.com).

> `config.js` is in `.gitignore` — it will **never** be committed or pushed. Keep your key out of GitHub, screenshots and chat pastes.

### 4. Open the website

Double-click `index.html`, or open it with your browser:

```bash
# Windows
start index.html

# Mac
open index.html
```

No server needed. The page loads, reads `config.js`, silently stores the key in `localStorage`, and you're ready to generate.

---

## Project structure

```
hyhkt/
├── index.html          # The entire app — HTML, CSS, JS
├── config.js           # YOUR LOCAL KEY (gitignored — never committed)
├── config.example.js   # Template — copy to config.js and fill in key
├── .gitignore          # Keeps config.js out of Git
├── PLAN.md             # Team build plan — stack, data shape, ownership, checkpoints
├── ROADMAP-C.md        # Member C detailed spec (Roadmap page)
└── MEMBER-A-TODO.md    # Member A task checklist
```

### Code regions inside `index.html`

Each section is marked with `@owner` comments so team members never edit each other's code:

| Region | Owner | Covers |
|--------|-------|--------|
| `@owner A: shell` | Member A | Sticky nav, page containers, print styles |
| `@owner A: wizard` | Member A | 5-step wizard, trip object, `getTrip()` / `setTrip()`, state API |
| `@owner B: ai` | Member B | Prompt builder, Nebius fetch, JSON parser, error card, sample replay |
| `@owner C: roadmap` | Member C | Timeline, day tabs, stat cards, map, edit/share/add-stop modals |
| `@owner D: chat` | Member D | Floating chatbox, quick chips, typing indicator |
| `@owner D: hotel` | Member D | Hotel picker, Agoda / Trip.com / Booking.com deep links |

---

## State API

All cross-region communication goes through these functions only — never reach into another owner's region directly:

```js
getTrip()           // Returns the current trip object from localStorage
setTrip(patch)      // Deep-merges patch into trip, saves to localStorage + URL hash
generateItinerary() // Owned by B — builds prompt, calls Nebius, parses result
renderRoadmap(trip) // Owned by C — renders the full roadmap from a trip object
```

### Trip object shape (stored under `routeai.trip`)

```json
{
  "tripName": "KL Food Weekend",
  "city": "Kuala Lumpur",
  "state": "Federal Territory of Kuala Lumpur",
  "hotel": { "name": "", "area": "", "providerLinks": {} },
  "travellers": { "infant": 0, "child": 0, "teen": 0, "adult": 2, "senior": 0 },
  "dates": { "start": "2026-12-19", "end": "2026-12-21", "dailyStart": "09:00", "dailyEnd": "21:00" },
  "transport": "public transport",
  "pace": "balanced",
  "themes": ["Food", "Culture"],
  "interests": { "nature": 3, "food": 5, "culture": 4, "adventure": 2 },
  "budgetPerPersonPerDay": 250,
  "diet": "halal",
  "muslimFriendly": true,
  "specialRequests": "",
  "model": "openai/gpt-oss-120b",
  "result": { ... }
}
```

> `result` is written **only** by Member B's parser after validation. All other regions read it; none mutate it except explicit user edits through Member C's edit modal.

---

## Demo-day fallback ladder

If the live Nebius call fails:

1. Retry with **DeepSeek V4.1 Flash (fast)** — faster and cheaper
2. Load the **frozen sample itinerary** — works with no key and no network
3. Chat and share degrade to a friendly offline message rather than a silent failure

---

## Team

| Member | Slice |
|--------|-------|
| A | Skeleton, wizard, trip state API, Muslim-friendly feature |
| B | AI prompt builder, Nebius fetch, JSON parser |
| C | Roadmap timeline, map, edit / share modals |
| D | Chat assistant, hotel finder, provider deep links |

---

## Key rules

- **One region, one owner.** Never edit inside another member's `@owner` block.
- **Never commit a key.** Any key seen in a commit, screenshot or paste must be revoked immediately.
- **Google Maps links are always code-built** — `https://www.google.com/maps/search/?api=1&query=` + `encodeURIComponent(stopName + ', ' + city)`. Never use a URL from the AI model.
- **No live weather.** Weather reads as "Typical weather for these dates", never real-time data.
- Trips are capped at **7 days** (AI token limit).
