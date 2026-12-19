# RouteAI 🗺️
### AI-powered day trip planner for Malaysia

RouteAI turns a few simple answers into a full, editable day-by-day travel itinerary for anywhere in Malaysia — in seconds, on any phone.

---

## The problem

Planning a trip in Malaysia is fragmented. You search one site for attractions, another for halal food, another for prayer times, and try to stitch it all together manually. Muslim travellers face an extra layer — finding verified halal restaurants and mosques near every stop is tedious and unreliable.

RouteAI solves this in one screen.

---

## What it does

A short wizard asks where you're going, when, how many people, and what you're into. Press **Generate** and a Nebius AI model returns a complete, real day-by-day itinerary — with stops, timings, map links, budget estimate and weather summary — rendered instantly as an interactive roadmap.

**Everything runs in a single HTML file. No app download. No account. No server.**

---

## Key features

### 🕌 Muslim-friendly mode
The standout feature. When a traveller identifies as **Muslim**, the AI automatically:
- Schedules **prayer-time slots** (Subuh, Zohor, Asar, Maghrib, Isyak) into every day
- Recommends only **JAKIM-certified halal** restaurants and cafes
- Includes the **nearest mosque or surau** at every stop
- Highlights **Islamic cultural heritage** — historic mosques, Islamic arts venues, heritage trails
- Excludes alcohol-serving venues entirely

Non-Muslim travellers get the full range of Malaysian dining, nightlife and entertainment.

### 📍 Interactive roadmap
- Day-by-day timeline with colour-coded stop cards
- Interactive map showing all stops for each day
- Travel connectors showing time between stops
- Estimated total budget, distance and number of stops

### ✏️ Fully editable
Travellers can edit any stop, reorder stops, delete stops, or add new ones — all saved locally and shareable via a URL link.

### 🏨 Hotel hand-off
One tap opens a pre-filled search on **Agoda**, **Trip.com** or **Booking.com** with the city, dates and traveller count already filled in.

### 💬 AI travel assistant
A floating chatbox powered by the same AI — answer follow-up questions, suggest alternatives, explain local customs, all with the trip context already loaded.

### 📱 Built phone-first
Judges open demo links on their phones. Every screen is designed and tested at 375px — large tap targets, native date pickers, no horizontal scroll, safe-area insets for notched phones.

---

## Demo

**Live demo:** [https://gilded-syrniki-955fbe.netlify.app/](https://gilded-syrniki-955fbe.netlify.app/)

**To run it locally:**

1. Download or clone this repository
2. Open `index.html` in any browser — no server needed
3. When prompted for an API key, paste the key below:

```
API_KEY=v1.CmIKHHN0YXRpY2tleS1lMDBjczUxN2RidzgxN2I5ZmsSIXNlcnZpY2VhY2NvdW50LWUwMGM0ODB4cnQ5a2FmZ245ZzILCIehmNkGEOv8i1w6CwiBpLCkBxCAkc9FQAJaA2UwMA.AAAAAAAAAAE7ehXkR7QltuzegAMCoFrgRlCWJppCUkCxoHRcek0mDkxoAgvs2__72M21kdd_MS_EDF_rbC4kxCp-2YRmNOsC
```

---

## Example output

A judge enters:
- **City:** Kuala Lumpur
- **Dates:** 2 days
- **Travellers:** 2 adults
- **Identity:** Muslim traveller
- **Budget:** MYR 200/person/day

RouteAI generates a complete 2-day KL itinerary — morning at Masjid Jamek, halal nasi lemak at a JAKIM-certified spot, Zohor prayer break at a nearby surau, afternoon at Merdeka Square, Asar at the National Mosque, dinner at a halal restaurant in Bukit Bintang — all with timings, map links and cost estimates.

---

## Built with

| | |
|---|---|
| **AI** | Nebius Token Factory — GPT-OSS 120B, DeepSeek, Qwen3, Kimi K3, GLM 5.3, Gemma 3 |
| **Map** | Leaflet.js |
| **Stack** | Pure HTML + CSS + vanilla JavaScript — one file, zero dependencies to install |
| **Storage** | Browser localStorage + URL hash (shareable links, no backend) |

---

## Team

A four-person team built this in one day at the Confident Muslim Hackathon.

| Member | Responsibility |
|--------|---------------|
| A | App shell, 5-step wizard, Muslim-friendly mode, trip state |
| B | AI prompt, Nebius API integration, itinerary parser |
| C | Roadmap timeline, interactive map, edit & share modals |
| D | Chat assistant, hotel finder, provider deep links |
