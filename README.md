# Selkirk Fairmont Christmas 2026 — Continental Breakfast Club Survey (v2)

Mobile-first zero-cook continental breakfast survey for **Thu Dec 24 – Sun Dec 27, 2026** (`6:00–9:00 AM` at the Fairmont Airbnb — saving fresh warm baking for the `9:00 AM` Huddle & Treat), paired with the live auto-calculating Google Sheet (`XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan`) that rolls family votes into a **Cranbrook / Invermere / Amazon.ca grocery order plan**.

## What's Inside (v2)
- **Visual 1920s Christmas Golf Character Picker**: All 12 Selkirk family members dressed in festive vintage golf attire, grouped by household with both individual multi-select portraits and 1-tap **"Select Whole Crew"** toggles (zero typing required!).
- **Interactive Station Ranker (`#1` → `#6`)**: Drag-and-drop plus mobile-friendly `↑ / ↓` buttons to rank the 6 zero-cook, night-before continental stations (enhanced Store-Bought Bakery & Spreads Bar, European Alpine Savory Cold Plate, Festive Winter Fruit Salad, Yogurt Parfait & Classic Cereal, Overnight Oats & Kettle Porridge, and Christmas Mimosas & Zero-Proof Bubbly Bar).
- **3-State Broad Menu Voting (`✓ Would Eat` / Neutral / `✕ Skip`)**: Covers coffee, Murchie's tea, hot chocolate, sparkling mimosas/juices, and 11 broad night-before/grab-and-go food staples — plus Milk/Dietary quick-check and 2 open-ended morning boxes.

## Setup & Deployment

```bash
npm install
npm run build
```

1. Open `XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan` in Google Sheets (`Christmas Plans/03_Artifacts/02_Fairmont_Christmas/02_Trackers_and_Schedules/`).
2. Open **Extensions -> Apps Script**, paste `apps-script/Code.gs`, and deploy as a **Web app** (`Execute as: Me`, `Who has access: Anyone`).
3. Set `DEFAULT_WEBHOOK_URL` in `src/utils/submission.ts` (or pass `?hook=<WEB_APP_URL>`) and redeploy `dist/` to `gh-pages`.
