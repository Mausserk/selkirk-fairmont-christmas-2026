# Winter Wonderland Wake-Up · Selkirk Fairmont Christmas 2026

Mobile-first zero-cook continental breakfast survey for **Thu Dec 24 – Sun Dec 27, 2026** (`6:00–9:00 AM` at the Fairmont Airbnb — saving fresh warm baking for the `9:00 AM` Huddle & Treat), paired with the live auto-calculating Google Sheet (`XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan`) that rolls family votes into a **Cranbrook / Invermere / Amazon.ca grocery order plan**.

## What's Inside
- **Winter Wonderland Atmosphere**: Custom snowy mountain-sunrise & steaming-mug emblem, gentle falling snowflakes (`prefers-reduced-motion` safe), and warm holiday colors.
- **Morning Christmas Pajama Cast with Live Reactions**: All 12 Selkirk family members in varied Christmas robes, flannel PJs, and festive onesies — tap anyone and they react with a beaming thumbs-up / cheer, and select both parents together (or tap **"Select Whole Crew"**) to unlock an animated mistletoe morning kiss vignette!
- **Illustrated Continental Station Ranker (`#1` → `#6`)**: Hand-inked comic food icons, distinct color ribbons, drag-and-drop, and mobile-friendly `↑ / ↓` buttons across all 6 zero-cook stations.
- **3-State Broad Menu Voting (`✓ Would Eat` / Neutral / `✕ Skip`)**: Coffee, Murchie's tea, hot chocolate, sparkling zero-proof mimosas/juices, and 11 broad night-before/grab-and-go food staples — plus Milk/Dietary quick-check and 2 open-ended morning boxes.

*(Note: All 12 1920s Christmas Golf portraits are archived separately in Google Drive under `Christmas Plans/02_Knowledge_and_Vault/02_Contacts_Vendors_and_Assets/Sonnyside_Christmas_Golf_Portraits/` for Sonnyside Christmas Eve artifacts!)*

## Setup & Deployment

```bash
npm install
npm run build
```

1. Open `XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan` in Google Sheets (`Christmas Plans/03_Artifacts/02_Fairmont_Christmas/02_Trackers_and_Schedules/`).
2. Open **Extensions -> Apps Script**, paste `apps-script/Code.gs`, and deploy as a **Web app** (`Execute as: Me`, `Who has access: Anyone`).
3. Set `DEFAULT_WEBHOOK_URL` in `src/utils/submission.ts` (or pass `?hook=<WEB_APP_URL>`) and redeploy `dist/` to `gh-pages`.
