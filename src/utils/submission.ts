export interface BreakfastSurveyPayload {
  schemaVersion: 'v1';
  submittedAtIso: string;
  submissionId: string;
  householdId: string;
  householdLabel: string;
  respondentName: string;
  wakeVibe: string;
  coffee: string[];
  tea: string[];
  milk: string[];
  juice: string[];
  fruit: string[];
  yogurt: string[];
  bakery: string[];
  spreads: string[];
  dietary: string[];
  notes: string;
}

const LAST_SUBMIT_KEY = 'xmas_fairmont_breakfast_last_submit_ts';
const COOLDOWN_MS = 3500;

/**
 * Paste your deployed Google Apps Script Web App URL (https://script.google.com/macros/s/.../exec)
 * from XMAS_T03_Fairmont_Continental_Breakfast_and_Grocery_Plan once deployed.
 */
const DEFAULT_WEBHOOK_URL = '';

/**
 * Strips control characters and guards against spreadsheet formula injection.
 */
export function sanitizeInputText(raw: string, maxLen = 400): string {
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
  const lines: string[] = [
    `Fairmont Continental Breakfast Picks — ${payload.householdLabel}${payload.respondentName ? ` (${payload.respondentName})` : ''}`,
    `Wake-up window: ${payload.wakeVibe || 'Not specified'}`,
  ];
  const pushSection = (label: string, items: string[]) => {
    if (items.length > 0) {
      lines.push(`${label}: ${items.join(', ')}`);
    }
  };
  pushSection('Coffee', payload.coffee);
  pushSection('Tea', payload.tea);
  pushSection('Milk/Cream', payload.milk);
  pushSection('Juice', payload.juice);
  pushSection('Fruit', payload.fruit);
  pushSection('Yogurt/Grains', payload.yogurt);
  pushSection('Bakery/Toast', payload.bakery);
  pushSection('Spreads/Protein', payload.spreads);
  pushSection('Dietary Flags', payload.dietary);
  if (payload.notes) {
    lines.push(`Notes: ${payload.notes}`);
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
      note: 'Google Sheet auto-sync is not linked yet. Your picks are ready below — tap "Copy Summary for Family Chat" to text them directly to Markus, or check back once Markus connects the live Sheet link!',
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
