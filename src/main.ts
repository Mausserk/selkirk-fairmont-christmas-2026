import './style.css';
import {
  HOUSEHOLDS,
  WAKE_VIBES,
  MORNING_MUG_GROUPS,
  CONTINENTAL_GROUPS,
  DIETARY_GROUP,
  type OptionGroup,
} from './data';
import {
  sanitizeInputText,
  checkCooldownAllowed,
  postBreakfastSurvey,
  formatChatSummary,
  resolveWebhookUrl,
  type BreakfastSurveyPayload,
} from './utils/submission';

const STORAGE_KEY = 'selkirk_fairmont_breakfast_2026_v1';

interface AppState {
  householdId: string;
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
  honeypot: string;
}

type MultiKey = OptionGroup['id'];

const VALID_OPTION_MAP: Record<MultiKey, Set<string>> = {
  coffee: new Set(MORNING_MUG_GROUPS[0].options),
  tea: new Set(MORNING_MUG_GROUPS[1].options),
  milk: new Set(MORNING_MUG_GROUPS[2].options),
  juice: new Set(MORNING_MUG_GROUPS[3].options),
  fruit: new Set(CONTINENTAL_GROUPS[0].options),
  yogurt: new Set(CONTINENTAL_GROUPS[1].options),
  bakery: new Set(CONTINENTAL_GROUPS[2].options),
  spreads: new Set(CONTINENTAL_GROUPS[3].options),
  dietary: new Set(DIETARY_GROUP.options),
};

function filterValid(arr: unknown, key: MultiKey): string[] {
  if (!Array.isArray(arr)) return [];
  const valid = VALID_OPTION_MAP[key];
  return arr.filter((v): v is string => typeof v === 'string' && valid.has(v));
}

function loadState(): AppState {
  const empty: AppState = {
    householdId: '',
    respondentName: '',
    wakeVibe: '',
    coffee: [],
    tea: [],
    milk: [],
    juice: [],
    fruit: [],
    yogurt: [],
    bakery: [],
    spreads: [],
    dietary: [],
    notes: '',
    honeypot: '',
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const validHousehold = HOUSEHOLDS.some((h) => h.id === parsed.householdId)
      ? (parsed.householdId as string)
      : '';
    const validWake = WAKE_VIBES.some((w) => w.id === parsed.wakeVibe)
      ? (parsed.wakeVibe as string)
      : '';
    return {
      householdId: validHousehold,
      respondentName: typeof parsed.respondentName === 'string' ? parsed.respondentName : '',
      wakeVibe: validWake,
      coffee: filterValid(parsed.coffee, 'coffee'),
      tea: filterValid(parsed.tea, 'tea'),
      milk: filterValid(parsed.milk, 'milk'),
      juice: filterValid(parsed.juice, 'juice'),
      fruit: filterValid(parsed.fruit, 'fruit'),
      yogurt: filterValid(parsed.yogurt, 'yogurt'),
      bakery: filterValid(parsed.bakery, 'bakery'),
      spreads: filterValid(parsed.spreads, 'spreads'),
      dietary: filterValid(parsed.dietary, 'dietary'),
      notes: typeof parsed.notes === 'string' ? parsed.notes : '',
      honeypot: '',
    };
  } catch {
    return empty;
  }
}

function saveState(state: AppState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function countSelections(state: AppState): number {
  return (
    state.coffee.length +
    state.tea.length +
    state.milk.length +
    state.juice.length +
    state.fruit.length +
    state.yogurt.length +
    state.bakery.length +
    state.spreads.length
  );
}

function mountApp(): void {
  const root = document.getElementById('app');
  if (!root) return;

  const state = loadState();
  let lastPayload: BreakfastSurveyPayload | null = null;
  let lastResult: { delivered: boolean; configured: boolean; note: string } | null = null;
  let validationMsg = '';
  let isSubmitting = false;

  const shell = el('main', 'page-shell');

  // --- HERO HEADER ---
  const hero = el('header', 'hero-card');
  const heroTop = el('div', 'hero-top');
  const crestImg = el('img', 'hero-crest');
  crestImg.src = './assets/sonnyside-crest.png';
  crestImg.alt = 'Sonnyside Alpine Club Crest';
  heroTop.appendChild(crestImg);

  const heroText = el('div', 'hero-text');
  heroText.appendChild(
    el('span', 'eyebrow-badge', 'Selkirk Fairmont Christmas · Thu Dec 24 – Sun Dec 27, 2026')
  );
  heroText.appendChild(el('h1', 'hero-title', 'Continental Breakfast Picks'));
  heroText.appendChild(
    el(
      'p',
      'hero-subtitle',
      'Take 60 seconds to tap what your crew actually drinks and eats between 6:00 and 9:00 AM at the Airbnb. Warm treats (9–10 AM) are covered separately — this guides Markus & Tricia’s Cranbrook & Invermere grocery order!'
    )
  );
  heroTop.appendChild(heroText);
  hero.appendChild(heroTop);

  const infoStrip = el('div', 'hero-info-strip');
  const pill1 = el('span', 'info-pill', '☕ 6–9 AM Grab-and-Go Basics');
  const pill2 = el('span', 'info-pill', '🌾 Dedicated Gluten-Free Zone');
  const pill3 = el('span', 'info-pill', '🛒 Feeds the Grocery Order');
  infoStrip.append(pill1, pill2, pill3);
  hero.appendChild(infoStrip);
  shell.appendChild(hero);

  // --- LIVE PROGRESS & SAVE PILL ---
  const statusBar = el('div', 'sticky-progress');
  const progressText = el('span', 'progress-label');
  const savedBadge = el('span', 'saved-badge', 'Draft auto-saved ✓');
  statusBar.append(progressText, savedBadge);
  shell.appendChild(statusBar);

  function updateProgressBar(): void {
    const picked = countSelections(state);
    const household = HOUSEHOLDS.find((h) => h.id === state.householdId);
    const who = household ? household.label : 'Pick your household below';
    progressText.textContent = `${who} · ${picked} ${picked === 1 ? 'item' : 'items'} selected`;
  }

  // --- FORM ---
  const form = el('form', 'survey-form');
  form.noValidate = true;

  // STEP 1: HOUSEHOLD PICKER
  const step1 = el('section', 'survey-section');
  step1.appendChild(el('span', 'step-kicker', 'Step 1 of 4'));
  step1.appendChild(el('h2', 'section-title', 'Who’s checking in?'));
  step1.appendChild(
    el(
      'p',
      'section-sub',
      'Tap your household card (one per family works great, or submit individually if you prefer).'
    )
  );

  const householdGrid = el('div', 'household-grid');
  const householdBtns = new Map<string, HTMLButtonElement>();

  HOUSEHOLDS.forEach((h) => {
    const btn = el('button', 'household-card');
    btn.type = 'button';
    btn.setAttribute('aria-pressed', String(state.householdId === h.id));

    const imgWrap = el('div', 'household-img-wrap');
    const img = el('img', 'household-img');
    img.src = h.imageSrc;
    img.alt = `${h.label} family portrait`;
    imgWrap.appendChild(img);

    const meta = el('div', 'household-meta');
    meta.appendChild(el('span', 'household-name', h.label));
    meta.appendChild(el('span', 'household-members', h.members));
    meta.appendChild(el('span', 'household-badge', h.badge));

    btn.append(imgWrap, meta);

    btn.addEventListener('click', () => {
      state.householdId = h.id;
      if (h.defaultDietary) {
        h.defaultDietary.forEach((flag) => {
          if (!state.dietary.includes(flag)) {
            state.dietary.push(flag);
          }
        });
        syncChipGroup('dietary');
      }
      syncHouseholds();
      saveState(state);
      updateProgressBar();
      validationMsg = '';
      renderFeedback();
    });

    householdBtns.set(h.id, btn);
    householdGrid.appendChild(btn);
  });

  function syncHouseholds(): void {
    householdBtns.forEach((btn, id) => {
      const active = state.householdId === id;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  step1.appendChild(householdGrid);

  // Optional individual name + Wake-up window
  const subRow = el('div', 'step1-extras');
  const nameField = el('div', 'field-group');
  const nameLabel = el('label', 'field-label', 'Optional: Your first name (if submitting separately)');
  nameLabel.htmlFor = 'respondent-name';
  const nameInput = el('input', 'text-input');
  nameInput.id = 'respondent-name';
  nameInput.type = 'text';
  nameInput.maxLength = 60;
  nameInput.placeholder = 'e.g. Brenda, Gerry, Roxy…';
  nameInput.value = state.respondentName;
  nameInput.addEventListener('input', () => {
    state.respondentName = nameInput.value;
    saveState(state);
  });
  nameField.append(nameLabel, nameInput);
  subRow.appendChild(nameField);

  const wakeField = el('div', 'field-group');
  wakeField.appendChild(el('span', 'field-label', 'Usual morning wake-up vibe (helps us time the first coffee pot!)'));
  const wakeGrid = el('div', 'wake-grid');
  const wakeBtns = new Map<string, HTMLButtonElement>();
  WAKE_VIBES.forEach((w) => {
    const wb = el('button', 'wake-btn');
    wb.type = 'button';
    wb.appendChild(el('strong', 'wake-title', w.label));
    wb.appendChild(el('span', 'wake-window', w.window));
    wb.addEventListener('click', () => {
      state.wakeVibe = w.id;
      syncWake();
      saveState(state);
    });
    wakeBtns.set(w.id, wb);
    wakeGrid.appendChild(wb);
  });
  function syncWake(): void {
    wakeBtns.forEach((wb, id) => {
      const active = state.wakeVibe === id;
      wb.classList.toggle('is-selected', active);
      wb.setAttribute('aria-pressed', String(active));
    });
  }
  wakeField.appendChild(wakeGrid);
  subRow.appendChild(wakeField);
  step1.appendChild(subRow);
  form.appendChild(step1);

  // CHIP GROUP FACTORY
  const chipRegistry = new Map<MultiKey, Map<string, HTMLButtonElement>>();

  function syncChipGroup(key: MultiKey): void {
    const map = chipRegistry.get(key);
    if (!map) return;
    const selectedSet = new Set(state[key]);
    map.forEach((btn, label) => {
      const active = selectedSet.has(label);
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function buildOptionBlock(group: OptionGroup): HTMLElement {
    const wrap = el('div', 'option-block');
    const head = el('div', 'option-block-head');
    head.appendChild(el('h3', 'option-group-title', group.title));
    head.appendChild(el('p', 'option-group-sub', group.subtitle));
    wrap.appendChild(head);

    const grid = el('div', 'chip-grid');
    const btnMap = new Map<string, HTMLButtonElement>();

    group.options.forEach((optLabel) => {
      const chip = el('button', 'choice-chip');
      chip.type = 'button';
      const check = el('span', 'chip-check', '✓');
      check.setAttribute('aria-hidden', 'true');
      const txt = el('span', 'chip-label', optLabel);
      chip.append(check, txt);

      chip.addEventListener('click', () => {
        const list = state[group.id];
        const idx = list.indexOf(optLabel);
        if (idx >= 0) {
          list.splice(idx, 1);
        } else {
          list.push(optLabel);
        }
        syncChipGroup(group.id);
        saveState(state);
        updateProgressBar();
      });

      btnMap.set(optLabel, chip);
      grid.appendChild(chip);
    });

    chipRegistry.set(group.id, btnMap);
    wrap.appendChild(grid);
    return wrap;
  }

  // STEP 2: MORNING MUG
  const step2 = el('section', 'survey-section');
  step2.appendChild(el('span', 'step-kicker', 'Step 2 of 4'));
  step2.appendChild(el('h2', 'section-title', 'Morning Mug & Dairy'));
  step2.appendChild(
    el('p', 'section-sub', 'Tap everything you want stocked for coffee, tea, milk, creamers & juice.')
  );
  MORNING_MUG_GROUPS.forEach((g) => step2.appendChild(buildOptionBlock(g)));
  form.appendChild(step2);

  // STEP 3: CONTINENTAL STAPLES
  const step3 = el('section', 'survey-section');
  step3.appendChild(el('span', 'step-kicker', 'Step 3 of 4'));
  step3.appendChild(el('h2', 'section-title', 'Continental Breakfast Table'));
  step3.appendChild(
    el(
      'p',
      'section-sub',
      'Only tap what your crew will genuinely reach for — anything with 0 votes stays off the list so we avoid holiday food waste!'
    )
  );
  CONTINENTAL_GROUPS.forEach((g) => step3.appendChild(buildOptionBlock(g)));
  form.appendChild(step3);

  // STEP 4: DIETARY, KIDS & NOTES
  const step4 = el('section', 'survey-section');
  step4.appendChild(el('span', 'step-kicker', 'Step 4 of 4'));
  step4.appendChild(el('h2', 'section-title', 'Dietary Notes & Specific Requests'));
  step4.appendChild(buildOptionBlock(DIETARY_GROUP));

  const notesGroup = el('div', 'field-group notes-field');
  const notesLabel = el(
    'label',
    'field-label',
    'Specific brands, coffee beans, kid favorites, or "please skip" notes'
  );
  notesLabel.htmlFor = 'breakfast-notes';
  const notesInput = el('textarea', 'textarea-input');
  notesInput.id = 'breakfast-notes';
  notesInput.rows = 3;
  notesInput.maxLength = 400;
  notesInput.placeholder =
    'e.g. "Wesley loves Cheerios + strawberries", "Oatley or Earth’s Own barista oat milk", "Medium-dark coffee roast", "No pulp OJ please!"';
  notesInput.value = state.notes;
  notesInput.addEventListener('input', () => {
    state.notes = notesInput.value;
    saveState(state);
  });
  notesGroup.append(notesLabel, notesInput);
  step4.appendChild(notesGroup);

  // Anti-bot honeypot (visually hidden, off-tab-order)
  const trapWrap = el('div', 'hp-field');
  trapWrap.setAttribute('aria-hidden', 'true');
  const trapInput = el('input');
  trapInput.type = 'text';
  trapInput.name = 'website_url';
  trapInput.tabIndex = -1;
  trapInput.autocomplete = 'off';
  trapInput.maxLength = 120;
  trapInput.addEventListener('input', () => {
    state.honeypot = trapInput.value;
  });
  trapWrap.appendChild(trapInput);
  step4.appendChild(trapWrap);

  // Submit controls & feedback container
  const submitWrap = el('div', 'submit-wrap');
  const submitBtn = el('button', 'primary-submit-btn', 'Send Our Breakfast Picks');
  submitBtn.type = 'submit';

  const secondaryCopyBtn = el('button', 'secondary-btn', 'Copy Summary Text');
  secondaryCopyBtn.type = 'button';

  const btnRow = el('div', 'action-btn-row');
  btnRow.append(submitBtn, secondaryCopyBtn);
  submitWrap.appendChild(btnRow);

  const feedbackBox = el('div', 'feedback-region');
  feedbackBox.setAttribute('role', 'status');
  feedbackBox.setAttribute('aria-live', 'polite');
  submitWrap.appendChild(feedbackBox);

  step4.appendChild(submitWrap);
  form.appendChild(step4);
  shell.appendChild(form);

  // Footer note
  const footer = el('footer', 'page-footer');
  footer.appendChild(
    el(
      'p',
      'footer-copy',
      'Selkirk Fairmont Christmas 2026 · Continental Basics hosted by Markus & Tricia (Thu Dec 24 – Sun Dec 27 · 6–9 AM)'
    )
  );
  shell.appendChild(footer);
  root.appendChild(shell);

  function buildPayload(): BreakfastSurveyPayload | null {
    const household = HOUSEHOLDS.find((h) => h.id === state.householdId);
    if (!household) {
      validationMsg = 'Please tap your household card in Step 1 before submitting!';
      return null;
    }
    const wakeObj = WAKE_VIBES.find((w) => w.id === state.wakeVibe);
    return {
      schemaVersion: 'v1',
      submittedAtIso: new Date().toISOString(),
      submissionId: `fb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      householdId: household.id,
      householdLabel: household.label,
      respondentName: sanitizeInputText(state.respondentName, 60),
      wakeVibe: wakeObj ? `${wakeObj.label} (${wakeObj.window})` : 'Not specified',
      coffee: [...state.coffee],
      tea: [...state.tea],
      milk: [...state.milk],
      juice: [...state.juice],
      fruit: [...state.fruit],
      yogurt: [...state.yogurt],
      bakery: [...state.bakery],
      spreads: [...state.spreads],
      dietary: [...state.dietary],
      notes: sanitizeInputText(state.notes, 400),
    };
  }

  function renderFeedback(): void {
    feedbackBox.replaceChildren();
    if (validationMsg) {
      const alert = el('div', 'status-card is-error');
      alert.appendChild(el('strong', 'status-title', 'One quick thing:'));
      alert.appendChild(el('p', 'status-body', validationMsg));
      feedbackBox.appendChild(alert);
      return;
    }
    if (!lastResult || !lastPayload) return;

    const card = el(
      'div',
      `status-card ${lastResult.delivered ? 'is-success' : 'is-warning'}`
    );
    const title = lastResult.delivered
      ? `Thanks, ${lastPayload.householdLabel}! Picks Sent ✓`
      : lastResult.configured
        ? 'Connection Hiccup — Picks Still Safe'
        : 'Preview Ready — Copy Summary or Link Sheet';

    card.appendChild(el('strong', 'status-title', title));
    card.appendChild(el('p', 'status-body', lastResult.note));

    const summaryText = formatChatSummary(lastPayload);
    const pre = el('pre', 'summary-preview', summaryText);
    card.appendChild(pre);

    const copyReceiptBtn = el('button', 'copy-receipt-btn', 'Copy Summary for Family Chat');
    copyReceiptBtn.type = 'button';
    copyReceiptBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(summaryText);
        copyReceiptBtn.textContent = 'Copied to Clipboard ✓';
      } catch {
        copyReceiptBtn.textContent = 'Select & copy the text box above';
      }
    });
    card.appendChild(copyReceiptBtn);
    feedbackBox.appendChild(card);
  }

  secondaryCopyBtn.addEventListener('click', async () => {
    const payload = buildPayload();
    if (!payload) {
      renderFeedback();
      return;
    }
    const text = formatChatSummary(payload);
    try {
      await navigator.clipboard.writeText(text);
      secondaryCopyBtn.textContent = 'Copied ✓';
      window.setTimeout(() => {
        secondaryCopyBtn.textContent = 'Copy Summary Text';
      }, 2400);
    } catch {
      lastPayload = payload;
      lastResult = {
        delivered: false,
        configured: Boolean(resolveWebhookUrl()),
        note: 'Here is your formatted summary — tap and hold to copy for the family group chat!',
      };
      renderFeedback();
    }
  });

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (isSubmitting) return;
    if (state.honeypot.trim().length > 0) return;

    validationMsg = '';
    const payload = buildPayload();
    if (!payload) {
      renderFeedback();
      step1.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    if (!checkCooldownAllowed()) {
      validationMsg = 'Just submitted a moment ago — wait 3 seconds before resubmitting.';
      renderFeedback();
      return;
    }

    isSubmitting = true;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending Picks…';

    const result = await postBreakfastSurvey(payload);
    lastPayload = payload;
    lastResult = result;
    isSubmitting = false;
    submitBtn.disabled = false;
    submitBtn.textContent = result.delivered ? 'Update & Resend Picks' : 'Send Our Breakfast Picks';
    renderFeedback();
    feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  // Initial sync
  syncHouseholds();
  syncWake();
  (Object.keys(VALID_OPTION_MAP) as MultiKey[]).forEach((k) => syncChipGroup(k));
  updateProgressBar();
}

mountApp();
