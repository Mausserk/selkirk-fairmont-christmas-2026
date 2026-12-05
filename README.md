# Selkirk Fairmont Christmas 2026 — Continental Breakfast Survey

Mobile-first 60-second continental breakfast survey for **Thu Dec 24 – Sun Dec 27, 2026** (`6:00–9:00 AM` at the Fairmont Airbnb), paired with the live auto-calculating Google Sheet (`XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan`) that rolls household votes directly into a **Cranbrook / Invermere / Amazon.ca grocery order plan**.

## Setup & Deployment

```bash
npm install
npm run build
```

1. Open `XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan` in Google Sheets (`Christmas Plans/03_Artifacts/02_Fairmont_Christmas/02_Trackers_and_Schedules/`).
2. Open **Extensions -> Apps Script**, paste `apps-script/Code.gs`, and deploy as a **Web app** (`Execute as: Me`, `Who has access: Anyone`).
3. Set `DEFAULT_WEBHOOK_URL` in `src/utils/submission.ts` (or pass `?hook=<WEB_APP_URL>`) and redeploy `dist/` to `gh-pages`.
