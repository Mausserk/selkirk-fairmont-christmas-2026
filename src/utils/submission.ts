export interface BreakfastSurveyPayload {
  schemaVersion: 'v2';
  submittedAtIso: string;
  submissionId: string;
  households: string[];
  selectedPeople: string[];
  peopleCount: number;
  wakeVibe: string;
  stationRanking: string[];
  rankCustomized: boolean;
  wouldEatDrinks: string[];
  wouldEatFood: string[];
  hardPassItems: string[];
  milk: string[];
  dietary: string[];
  realisticMorning: string;
  skipsAndBrands: string;
}

const LAST_SUBMIT_KEY = 'xmas_fairmont_breakfast_last_submit_ts';
const COOLDOWN_MS = 3500;

/**
 * Paste your deployed Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
 * from XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan once deployed.
 */
const DEFAULT_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbxjHY4MMuov6VlWdNOuCDqm9CKjr1fQVxgjn1HjDGAxdeS3Lwo_7Ui4q_k4faDNCD0Nkw/exec';

/**
 * Strips control characters and guards against spreadsheet formula injection.
 */
export function sanitizeInputText(raw: string, maxLen = 500): string {
  const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  const safePrefix = /^[=+\-@]/.test(cleaned) ? `'${cleaned}` : cleaned;
  return safePrefix.slice(0, maxLen);
}

export function checkCooldownAllowed(): boolean {
  try {
    const prev = Number(window.localStorage.getItem(LAST_SUBMIT_KEY) || '0');
    const now = Date.now();
    if (now - prev < COOLDOWN_MS) {
      return false;
    }
    window.localStorage.setItem(LAST_SUBMIT_KEY, String(now));
    return true;
  } catch {
    return true;
  }
}

export function resolveWebhookUrl(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const hookParam = params.get('hook') || '';
    if (hookParam.startsWith('https://script.google.com/macros/s/')) {
      return hookParam;
    }
  } catch {
    // Ignore URL parse errors
  }
  const envHook = import.meta.env.VITE_APPS_SCRIPT_WEBHOOK_URL;
  if (typeof envHook === 'string' && envHook.startsWith('https://script.google.com/macros/s/')) {
    return envHook;
  }
  if (DEFAULT_WEBHOOK_URL.startsWith('https://script.google.com/macros/s/')) {
    return DEFAULT_WEBHOOK_URL;
  }
  return '';
}

export function formatChatSummary(payload: BreakfastSurveyPayload): string {
  const who = payload.selectedPeople.join(', ');
  const lines: string[] = [
    `Fairmont Continental Breakfast Picks — ${who} (${payload.peopleCount} ${payload.peopleCount === 1 ? 'person' : 'people'})`,
    `Wake-up window: ${payload.wakeVibe || 'Not specified'}`,
  ];

  if (payload.stationRanking.length > 0) {
    const ranked = payload.stationRanking.map((s, idx) => `${idx + 1}. ${s}`).join(' -> ');
    lines.push(`Station Rank${payload.rankCustomized ? '' : ' (default order)'}: ${ranked}`);
  }

  const pushSection = (label: string, items: string[]) => {
    if (items.length > 0) {
      lines.push(`${label}: ${items.join(', ')}`);
    }
  };

  pushSection('Would Eat — Drinks', payload.wouldEatDrinks);
  pushSection('Would Eat — Food', payload.wouldEatFood);
  pushSection('Zero Interest / Skip', payload.hardPassItems);
  pushSection('Milk & Cream', payload.milk);
  pushSection('Dietary / Kid Flags', payload.dietary);

  if (payload.realisticMorning) {
    lines.push(`Realistic 6-9 AM Morning: ${payload.realisticMorning}`);
  }
  if (payload.skipsAndBrands) {
    lines.push(`Skips / Brands / Kid Notes: ${payload.skipsAndBrands}`);
  }
  return lines.join('\n');
}

export async function postBreakfastSurvey(
  payload: BreakfastSurveyPayload
): Promise<{ delivered: boolean; configured: boolean; note: string }> {
  const webhookUrl = resolveWebhookUrl();
  if (!webhookUrl) {
    return {
      delivered: false,
      configured: false,
      note: 'Google Sheet auto-sync is not linked yet. Your picks are ready below — tap "Copy Summary for Family Chat" to text them straight to Markus!',
    };
  }

  try {
    await window.fetch(webhookUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify(payload),
    });
    return {
      delivered: true,
      configured: true,
      note: 'Sent to Markus & Tricia’s Fairmont Breakfast Sheet! Your picks automatically roll into the Cranbrook & Invermere grocery plan. You can update and resubmit anytime if you think of something else.',
    };
  } catch {
    return {
      delivered: false,
      configured: true,
      note: 'Hit a brief connection hiccup reaching the Sheet. Your picks are safely preserved — please tap Submit again or tap "Copy Summary" to send directly to Markus.',
    };
  }
}
