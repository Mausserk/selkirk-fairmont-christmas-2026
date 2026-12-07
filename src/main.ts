import './style.css';
import {
  HOUSEHOLDS,
  ALL_MEMBERS,
  WAKE_VIBES,
  CONTINENTAL_STATIONS,
  BROAD_MENU_ITEMS,
  MILK_GROUP,
  DIETARY_GROUP,
  type VoteChoice,
  type OptionGroup,
  type BroadMenuItem,
} from './data';
import {
  sanitizeInputText,
  checkCooldownAllowed,
  postBreakfastSurvey,
  formatChatSummary,
  resolveWebhookUrl,
  type BreakfastSurveyPayload,
} from './utils/submission';

const STORAGE_KEY = 'selkirk_fairmont_breakfast_2026_v2';

interface AppState {
  selectedMemberIds: string[];
  wakeVibe: string;
  stationOrder: string[];
  rankCustomized: boolean;
  votes: Record<string, VoteChoice>;
  milk: string[];
  dietary: string[];
  realisticMorning: string;
  skipsAndBrands: string;
  honeypot: string;
}

const VALID_MEMBER_IDS = new Set(ALL_MEMBERS.map((m) => m.id));
const DEFAULT_STATION_ORDER = CONTINENTAL_STATIONS.map((s) => s.id);
const VALID_STATION_IDS = new Set(DEFAULT_STATION_ORDER);
const VALID_MENU_IDS = new Set(BROAD_MENU_ITEMS.map((i) => i.id));
const VALID_MILK = new Set(MILK_GROUP.options);
const VALID_DIETARY = new Set(DIETARY_GROUP.options);

function normalizeStationOrder(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [...DEFAULT_STATION_ORDER];
  const seen = new Set<string>();
  const clean: string[] = [];
  raw.forEach((id) => {
    if (typeof id === 'string' && VALID_STATION_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      clean.push(id);
    }
  });
  DEFAULT_STATION_ORDER.forEach((id) => {
    if (!seen.has(id)) clean.push(id);
  });
  return clean;
}

function loadState(): AppState {
  const empty: AppState = {
    selectedMemberIds: [],
    wakeVibe: '',
    stationOrder: [...DEFAULT_STATION_ORDER],
    rankCustomized: false,
    votes: {},
    milk: [],
    dietary: [],
    realisticMorning: '',
    skipsAndBrands: '',
    honeypot: '',
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const selectedMemberIds = Array.isArray(parsed.selectedMemberIds)
      ? Array.from(
          new Set(
            parsed.selectedMemberIds.filter(
              (id): id is string => typeof id === 'string' && VALID_MEMBER_IDS.has(id)
            )
          )
        )
      : [];
    const wakeVibe = WAKE_VIBES.some((w) => w.id === parsed.wakeVibe)
      ? (parsed.wakeVibe as string)
      : '';
    const votes: Record<string, VoteChoice> = {};
    if (parsed.votes && typeof parsed.votes === 'object') {
      Object.entries(parsed.votes).forEach(([k, v]) => {
        if (VALID_MENU_IDS.has(k) && (v === 'yes' || v === 'no')) {
          votes[k] = v;
        }
      });
    }
    const milk = Array.isArray(parsed.milk)
      ? parsed.milk.filter((v): v is string => typeof v === 'string' && VALID_MILK.has(v))
      : [];
    const dietary = Array.isArray(parsed.dietary)
      ? parsed.dietary.filter((v): v is string => typeof v === 'string' && VALID_DIETARY.has(v))
      : [];

    return {
      selectedMemberIds,
      wakeVibe,
      stationOrder: normalizeStationOrder(parsed.stationOrder),
      rankCustomized: Boolean(parsed.rankCustomized),
      votes,
      milk,
      dietary,
      realisticMorning: typeof parsed.realisticMorning === 'string' ? parsed.realisticMorning : '',
      skipsAndBrands: typeof parsed.skipsAndBrands === 'string' ? parsed.skipsAndBrands : '',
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

function buildSnowfallLayer(): HTMLElement {
  const layer = el('div', 'snowfall-layer');
  layer.setAttribute('aria-hidden', 'true');
  const glyphs = ['❄', '❅', '❆', '•'];
  const count = 28;
  for (let i = 0; i < count; i++) {
    const flake = el('span', 'snowflake', glyphs[i % glyphs.length]);
    const leftPct = ((i * 37 + 11) % 98) + 1;
    const sizePx = i % 4 === 3 ? 11 : 12 + ((i * 5) % 11);
    const durSec = 10 + ((i * 3.7) % 12);
    const delaySec = -((i * 1.9) % 18);
    const driftPx = ((i % 2 === 0 ? 1 : -1) * (16 + ((i * 7) % 28)));
    const opacity = 0.34 + ((i * 13) % 40) / 100;

    flake.style.left = `${leftPct}%`;
    flake.style.fontSize = `${sizePx}px`;
    flake.style.setProperty('--snow-dur', `${durSec.toFixed(1)}s`);
    flake.style.setProperty('--snow-delay', `${delaySec.toFixed(1)}s`);
    flake.style.setProperty('--snow-drift', `${driftPx}px`);
    flake.style.setProperty('--snow-opacity', opacity.toFixed(2));
    layer.appendChild(flake);
  }
  return layer;
}

function preloadReactionAssets(): void {
  const urls: string[] = [];
  ALL_MEMBERS.forEach((m) => urls.push(m.happyImageSrc));
  HOUSEHOLDS.forEach((h) => urls.push(h.kissImageSrc));
  urls.forEach((src) => {
    const img = new Image();
    img.src = src;
  });
}

function mountApp(): void {
  const root = document.getElementById('app');
  if (!root) return;

  const state = loadState();
  let lastPayload: BreakfastSurveyPayload | null = null;
  let lastResult: { delivered: boolean; configured: boolean; note: string } | null = null;
  let validationMsg = '';
  let isSubmitting = false;

  // Gentle falling snowflakes backdrop
  root.appendChild(buildSnowfallLayer());

  // Preload happy & couple-kiss images so reactions swap with zero flicker
  preloadReactionAssets();

  const shell = el('main', 'page-shell');

  // --- HERO HEADER: WINTER WONDERLAND WAKE-UP ---
  const hero = el('header', 'hero-card');
  const heroTop = el('div', 'hero-top');
  const emblemImg = el('img', 'hero-crest');
  emblemImg.src = './assets/winter-wakeup-emblem.png';
  emblemImg.alt = 'Winter Wonderland Wake-Up snowy sunrise and steaming holiday mug emblem';
  heroTop.appendChild(emblemImg);

  const heroText = el('div', 'hero-text');
  heroText.appendChild(
    el('span', 'eyebrow-badge', 'Selkirk Fairmont Christmas · Thu Dec 24 – Sun Dec 27, 2026')
  );
  heroText.appendChild(el('h1', 'hero-title', 'Winter Wonderland Wake-Up'));
  heroText.appendChild(
    el(
      'p',
      'hero-subtitle',
      'How would you love to start your day? Markus wants to make sure we’re putting our best foot forward when we wake up together — share your morning picks below, and he’ll do his best to keep things smooth as silk!'
    )
  );
  heroTop.appendChild(heroText);
  hero.appendChild(heroTop);

  const infoStrip = el('div', 'hero-info-strip');
  infoStrip.append(
    el('span', 'info-pill', '☕ 6–9 AM Pre-Made & Grab-and-Go'),
    el('span', 'info-pill', '🌾 Dedicated Gluten-Free Zone'),
    el('span', 'info-pill', '🥐 Warm Huddle Treats @ 9 AM')
  );
  hero.appendChild(infoStrip);
  shell.appendChild(hero);

  // --- STICKY PROGRESS PILL ---
  const statusBar = el('div', 'sticky-progress');
  const progressText = el('span', 'progress-label');
  const savedBadge = el('span', 'saved-badge', 'Draft auto-saved ✓');
  statusBar.append(progressText, savedBadge);
  shell.appendChild(statusBar);

  function getSelectedMembers() {
    const idSet = new Set(state.selectedMemberIds);
    return ALL_MEMBERS.filter((m) => idSet.has(m.id));
  }

  function updateProgressBar(): void {
    const chosen = getSelectedMembers();
    const yesCount = Object.values(state.votes).filter((v) => v === 'yes').length;
    const noCount = Object.values(state.votes).filter((v) => v === 'no').length;

    let whoText = 'Step 1: Tap who you’re answering for';
    if (chosen.length === 1) {
      whoText = `Answering for ${chosen[0].name}`;
    } else if (chosen.length > 1 && chosen.length <= 3) {
      whoText = `Answering for ${chosen.map((m) => m.name).join(', ')}`;
    } else if (chosen.length > 3) {
      whoText = `Answering for ${chosen.length} people (${chosen
        .slice(0, 2)
        .map((m) => m.name)
        .join(', ')} +${chosen.length - 2})`;
    }

    const voteBits: string[] = [];
    if (yesCount > 0) voteBits.push(`${yesCount} would eat`);
    if (noCount > 0) voteBits.push(`${noCount} skip`);
    if (state.rankCustomized) voteBits.push('ranked ✓');

    progressText.textContent =
      voteBits.length > 0 ? `${whoText} · ${voteBits.join(' · ')}` : whoText;
  }

  // --- FORM ---
  const form = el('form', 'survey-form');
  form.noValidate = true;

  // =========================================================================
  // STEP 1: VISUAL MORNING PAJAMA MULTI-SELECT + REACTIONS + PARENTS KISSING!
  // =========================================================================
  const step1 = el('section', 'survey-section');
  step1.appendChild(el('span', 'step-kicker', 'Step 1 of 5'));
  step1.appendChild(el('h2', 'section-title', 'Who’s waking up with us?'));
  step1.appendChild(
    el(
      'p',
      'section-sub',
      'Tap as many sleepy pajama faces as you’re answering for — pick just yourself, a couple people, or tap "Select Whole Crew" on your household. Zero typing needed!'
    )
  );

  const selectionSummaryRow = el('div', 'selection-summary-row');
  const selectionSummaryText = el('span', 'selection-summary-text');
  const clearSelectionBtn = el('button', 'clear-selection-btn', 'Clear Picks');
  clearSelectionBtn.type = 'button';
  clearSelectionBtn.addEventListener('click', () => {
    state.selectedMemberIds = [];
    syncMemberPickers();
    saveState(state);
    updateProgressBar();
  });
  selectionSummaryRow.append(selectionSummaryText, clearSelectionBtn);
  step1.appendChild(selectionSummaryRow);

  const householdGrid = el('div', 'household-grid');
  const memberRefs = new Map<
    string,
    { btn: HTMLButtonElement; img: HTMLImageElement; normalSrc: string; happySrc: string; name: string }
  >();
  const householdAllBtns = new Map<string, HTMLButtonElement>();
  const householdCards = new Map<string, HTMLElement>();
  const householdKissBtns = new Map<string, HTMLButtonElement>();

  function applyDefaultDietaryForMember(memberId: string): void {
    const member = ALL_MEMBERS.find((m) => m.id === memberId);
    if (!member?.defaultDietary) return;
    let changed = false;
    member.defaultDietary.forEach((flag) => {
      if (!state.dietary.includes(flag)) {
        state.dietary.push(flag);
        changed = true;
      }
    });
    if (changed) {
      syncChipGroup('dietary');
    }
  }

  function triggerPopReaction(btn: HTMLButtonElement): void {
    btn.classList.remove('is-popping');
    void btn.offsetWidth;
    btn.classList.add('is-popping');
  }

  HOUSEHOLDS.forEach((household) => {
    const card = el('div', 'household-group-card');
    householdCards.set(household.id, card);

    const head = el('div', 'household-group-head');
    const titleWrap = el('div', 'household-title-wrap');
    titleWrap.appendChild(el('h3', 'household-group-title', household.label));
    titleWrap.appendChild(el('span', 'household-group-badge', household.badge));

    const selectAllBtn = el('button', 'household-all-btn', household.selectAllLabel);
    selectAllBtn.type = 'button';
    selectAllBtn.addEventListener('click', () => {
      const memberIds = household.members.map((m) => m.id);
      const allSelected = memberIds.every((id) => state.selectedMemberIds.includes(id));
      if (allSelected) {
        state.selectedMemberIds = state.selectedMemberIds.filter((id) => !memberIds.includes(id));
      } else {
        memberIds.forEach((id) => {
          if (!state.selectedMemberIds.includes(id)) {
            state.selectedMemberIds.push(id);
            applyDefaultDietaryForMember(id);
            const ref = memberRefs.get(id);
            if (ref) triggerPopReaction(ref.btn);
          }
        });
      }
      validationMsg = '';
      renderFeedback();
      syncMemberPickers();
      saveState(state);
      updateProgressBar();
    });
    householdAllBtns.set(household.id, selectAllBtn);
    head.append(titleWrap, selectAllBtn);
    card.appendChild(head);

    const membersGrid = el('div', 'member-grid');

    // Combined 2-column Mistletoe Kiss Tile (replaces BOTH parent tiles in-place when both are selected!)
    const [p1Id, p2Id] = household.parentIds;
    const p1 = household.members.find((m) => m.id === p1Id);
    const p2 = household.members.find((m) => m.id === p2Id);
    const coupleLabel = p1 && p2 ? `${p1.name} & ${p2.name}` : household.label;

    const kissTile = el('button', 'member-tile couple-kiss-tile is-selected');
    kissTile.type = 'button';
    kissTile.hidden = true;
    kissTile.setAttribute('aria-pressed', 'true');
    kissTile.setAttribute(
      'aria-label',
      `${coupleLabel} selected together under the mistletoe. Tap to deselect both parents.`
    );

    const kissFrame = el('div', 'member-portrait-frame couple-kiss-frame');
    const kissImg = el('img', 'member-portrait-img couple-kiss-img');
    kissImg.src = household.kissImageSrc;
    kissImg.alt = household.kissAlt;
    kissFrame.appendChild(kissImg);

    const heartsOverlay = el('div', 'kiss-hearts');
    heartsOverlay.setAttribute('aria-hidden', 'true');
    heartsOverlay.append(
      el('span', 'kiss-heart h1', '♥'),
      el('span', 'kiss-heart h2', '♥'),
      el('span', 'kiss-heart h3', '♥')
    );
    kissFrame.appendChild(heartsOverlay);

    const kissCheckBadge = el('span', 'member-check-badge', '✓');
    kissCheckBadge.setAttribute('aria-hidden', 'true');
    kissFrame.appendChild(kissCheckBadge);

    const kissNameBlock = el('div', 'member-name-block');
    kissNameBlock.appendChild(el('span', 'member-name', `${coupleLabel} ♥`));
    kissNameBlock.appendChild(el('span', 'member-tag', 'Under the Mistletoe · Tap to unselect'));

    kissTile.append(kissFrame, kissNameBlock);
    kissTile.addEventListener('click', () => {
      state.selectedMemberIds = state.selectedMemberIds.filter(
        (id) => id !== p1Id && id !== p2Id
      );
      validationMsg = '';
      renderFeedback();
      syncMemberPickers();
      saveState(state);
      updateProgressBar();
    });

    householdKissBtns.set(household.id, kissTile);
    membersGrid.appendChild(kissTile);

    household.members.forEach((member) => {
      const btn = el('button', 'member-tile');
      btn.type = 'button';
      btn.setAttribute('aria-pressed', 'false');

      const portraitFrame = el('div', 'member-portrait-frame');
      const img = el('img', 'member-portrait-img');
      img.src = member.imageSrc;
      img.alt = `${member.name} in cozy morning Christmas pajamas`;
      img.loading = 'eager';
      portraitFrame.appendChild(img);

      const checkBadge = el('span', 'member-check-badge', '✓');
      checkBadge.setAttribute('aria-hidden', 'true');
      portraitFrame.appendChild(checkBadge);

      const nameBlock = el('div', 'member-name-block');
      nameBlock.appendChild(el('span', 'member-name', member.name));
      if (member.tag) {
        nameBlock.appendChild(el('span', 'member-tag', member.tag));
      }

      btn.append(portraitFrame, nameBlock);

      btn.addEventListener('click', () => {
        const idx = state.selectedMemberIds.indexOf(member.id);
        if (idx >= 0) {
          state.selectedMemberIds.splice(idx, 1);
        } else {
          state.selectedMemberIds.push(member.id);
          applyDefaultDietaryForMember(member.id);
          triggerPopReaction(btn);
        }
        validationMsg = '';
        renderFeedback();
        syncMemberPickers();
        saveState(state);
        updateProgressBar();
      });

      memberRefs.set(member.id, {
        btn,
        img,
        normalSrc: member.imageSrc,
        happySrc: member.happyImageSrc,
        name: member.name,
      });
      membersGrid.appendChild(btn);
    });

    card.appendChild(membersGrid);
    householdGrid.appendChild(card);
  });

  function syncMemberPickers(): void {
    const selectedSet = new Set(state.selectedMemberIds);
    const mergedParentIds = new Set<string>();

    HOUSEHOLDS.forEach((h) => {
      const allBtn = householdAllBtns.get(h.id);
      const card = householdCards.get(h.id);
      const kissBtn = householdKissBtns.get(h.id);
      const count = h.members.filter((m) => selectedSet.has(m.id)).length;
      const allSelected = count === h.members.length;
      const someSelected = count > 0;
      const bothParentsSelected = h.parentIds.every((pid) => selectedSet.has(pid));

      if (bothParentsSelected) {
        h.parentIds.forEach((pid) => mergedParentIds.add(pid));
      }

      if (allBtn) {
        allBtn.classList.toggle('is-all-selected', allSelected);
        allBtn.setAttribute('aria-pressed', String(allSelected));
        allBtn.textContent = allSelected
          ? `✓ All ${h.members.length} Selected`
          : `${h.selectAllLabel} (${h.members.length})`;
      }
      if (card) {
        card.classList.toggle('has-selection', someSelected);
        card.classList.toggle('has-kiss', bothParentsSelected);
      }
      if (kissBtn) {
        const wasHidden = kissBtn.hidden;
        kissBtn.hidden = !bothParentsSelected;
        if (bothParentsSelected && wasHidden) {
          triggerPopReaction(kissBtn);
        }
      }
    });

    memberRefs.forEach((ref, id) => {
      const active = selectedSet.has(id);
      const isMerged = mergedParentIds.has(id);
      ref.btn.hidden = isMerged;
      ref.btn.classList.toggle('is-selected', active);
      ref.btn.setAttribute('aria-pressed', String(active));
      const targetSrc = active ? ref.happySrc : ref.normalSrc;
      if (ref.img.getAttribute('src') !== targetSrc) {
        ref.img.src = targetSrc;
      }
      ref.img.alt = active
        ? `${ref.name} cheering happily in Christmas pajamas`
        : `${ref.name} in cozy morning Christmas pajamas`;
    });

    const chosen = getSelectedMembers();
    if (chosen.length === 0) {
      selectionSummaryText.textContent = 'No one selected yet — tap any pajama portrait below!';
      clearSelectionBtn.hidden = true;
    } else {
      selectionSummaryText.textContent = `Selected (${chosen.length}): ${chosen
        .map((m) => m.name)
        .join(', ')}`;
      clearSelectionBtn.hidden = false;
    }
  }

  step1.appendChild(householdGrid);

  // Wake-up window inside Step 1
  const wakeWrap = el('div', 'step1-extras');
  const wakeField = el('div', 'field-group');
  wakeField.appendChild(
    el(
      'span',
      'field-label',
      'Usual morning wake-up vibe (helps us time the first coffee pot & fridge setup!)'
    )
  );
  const wakeGrid = el('div', 'wake-grid');
  const wakeBtns = new Map<string, HTMLButtonElement>();
  WAKE_VIBES.forEach((w) => {
    const wb = el('button', 'wake-btn');
    wb.type = 'button';
    wb.appendChild(el('strong', 'wake-title', w.label));
    wb.appendChild(el('span', 'wake-window', w.window));
    wb.addEventListener('click', () => {
      state.wakeVibe = state.wakeVibe === w.id ? '' : w.id;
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
  wakeWrap.appendChild(wakeField);
  step1.appendChild(wakeWrap);
  form.appendChild(step1);

  // =========================================================================
  // STEP 2: INTERACTIVE STATION RANKER (FAVORITE -> LEAST FAVORITE)
  // =========================================================================
  const step2 = el('section', 'survey-section');
  step2.appendChild(el('span', 'step-kicker', 'Step 2 of 5'));
  step2.appendChild(el('h2', 'section-title', 'Rank your favorite morning stations'));
  step2.appendChild(
    el(
      'p',
      'section-sub',
      'Put your favorite 6–9 AM stations at the top (#1) and least favorite at the bottom (#6). Tap the ↑ ↓ arrows (super easy on phones!) or drag cards to reorder.'
    )
  );

  const rankStatusStrip = el('div', 'rank-status-strip');
  const rankStatusText = el('span', 'rank-status-text');
  const resetRankBtn = el('button', 'rank-reset-btn', 'Reset Order');
  resetRankBtn.type = 'button';
  resetRankBtn.addEventListener('click', () => {
    state.stationOrder = [...DEFAULT_STATION_ORDER];
    state.rankCustomized = false;
    renderRanker();
    saveState(state);
    updateProgressBar();
  });
  rankStatusStrip.append(rankStatusText, resetRankBtn);
  step2.appendChild(rankStatusStrip);

  const rankList = el('ol', 'rank-list');
  rankList.setAttribute('aria-label', 'Continental breakfast station ranking');
  step2.appendChild(rankList);

  let dragSrcIndex: number | null = null;

  function moveStation(fromIdx: number, toIdx: number): void {
    if (toIdx < 0 || toIdx >= state.stationOrder.length || fromIdx === toIdx) return;
    const next = [...state.stationOrder];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    state.stationOrder = next;
    state.rankCustomized = true;
    renderRanker();
    saveState(state);
    updateProgressBar();
  }

  function renderRanker(): void {
    rankList.replaceChildren();
    rankStatusText.textContent = state.rankCustomized
      ? '✓ Custom ranking saved — #1 is your top pick!'
      : 'Tip: Tap ↑ / ↓ arrows or drag rows to rank #1 Favorite to #6 Least Favorite';
    resetRankBtn.hidden = !state.rankCustomized;

    state.stationOrder.forEach((stationId, idx) => {
      const station = CONTINENTAL_STATIONS.find((s) => s.id === stationId);
      if (!station) return;

      const li = el('li', `rank-card ${idx === 0 ? 'is-top-rank' : ''}`);
      li.draggable = true;
      li.style.setProperty('--station-accent', station.accentColor);
      li.style.setProperty('--station-tint', station.tintBg);

      li.addEventListener('dragstart', (ev) => {
        dragSrcIndex = idx;
        li.classList.add('is-dragging');
        if (ev.dataTransfer) {
          ev.dataTransfer.effectAllowed = 'move';
          ev.dataTransfer.setData('text/plain', stationId);
        }
      });

      li.addEventListener('dragend', () => {
        dragSrcIndex = null;
        li.classList.remove('is-dragging');
        rankList.querySelectorAll('.is-drop-target').forEach((n) => n.classList.remove('is-drop-target'));
      });

      li.addEventListener('dragover', (ev) => {
        ev.preventDefault();
        if (dragSrcIndex !== null && dragSrcIndex !== idx) {
          li.classList.add('is-drop-target');
        }
      });

      li.addEventListener('dragleave', () => {
        li.classList.remove('is-drop-target');
      });

      li.addEventListener('drop', (ev) => {
        ev.preventDefault();
        li.classList.remove('is-drop-target');
        if (dragSrcIndex !== null && dragSrcIndex !== idx) {
          moveStation(dragSrcIndex, idx);
        }
      });

      const grip = el('span', 'rank-grip', '⋮⋮');
      grip.setAttribute('aria-hidden', 'true');

      const badge = el('div', 'rank-badge');
      badge.appendChild(el('span', 'rank-num', `#${idx + 1}`));
      if (idx === 0) {
        badge.appendChild(el('span', 'rank-tag', 'Top Pick'));
      } else if (idx === state.stationOrder.length - 1) {
        badge.appendChild(el('span', 'rank-tag is-last', 'Lowest'));
      }

      const iconFrame = el('div', 'rank-icon-frame');
      const iconImg = el('img', 'rank-icon-img');
      iconImg.src = station.imageSrc;
      iconImg.alt = station.imageAlt;
      iconImg.draggable = false;
      iconFrame.appendChild(iconImg);

      const content = el('div', 'rank-content');
      content.appendChild(el('strong', 'rank-title', station.title));
      content.appendChild(el('p', 'rank-summary', station.summary));

      const controls = el('div', 'rank-controls');
      const upBtn = el('button', 'rank-move-btn', '↑');
      upBtn.type = 'button';
      upBtn.disabled = idx === 0;
      upBtn.setAttribute('aria-label', `Move ${station.title} up`);
      upBtn.addEventListener('click', () => moveStation(idx, idx - 1));

      const downBtn = el('button', 'rank-move-btn', '↓');
      downBtn.type = 'button';
      downBtn.disabled = idx === state.stationOrder.length - 1;
      downBtn.setAttribute('aria-label', `Move ${station.title} down`);
      downBtn.addEventListener('click', () => moveStation(idx, idx + 1));

      controls.append(upBtn, downBtn);
      li.append(grip, badge, iconFrame, content, controls);
      rankList.appendChild(li);
    });
  }

  form.appendChild(step2);

  // =========================================================================
  // STEP 3: BROAD 3-STATE MENU CHECK ("WOULD EAT" / NEUTRAL / "SKIP")
  // =========================================================================
  const step3 = el('section', 'survey-section');
  step3.appendChild(el('span', 'step-kicker', 'Step 3 of 5'));
  step3.appendChild(el('h2', 'section-title', 'Would Eat vs. Zero Interest'));
  step3.appendChild(
    el(
      'p',
      'section-sub',
      'Tap "Would Eat" for things you’d realistically reach for, tap "Skip" for things you have zero interest in, or leave blank if you don’t mind either way. Zero waste, zero pressure!'
    )
  );

  const voteBtnRegistry = new Map<
    string,
    { yesBtn: HTMLButtonElement; noBtn: HTMLButtonElement; row: HTMLElement }
  >();

  function syncVoteRow(itemId: string): void {
    const entry = voteBtnRegistry.get(itemId);
    if (!entry) return;
    const current: VoteChoice = state.votes[itemId] || 'neutral';
    entry.yesBtn.classList.toggle('is-active', current === 'yes');
    entry.yesBtn.setAttribute('aria-pressed', String(current === 'yes'));
    entry.noBtn.classList.toggle('is-active', current === 'no');
    entry.noBtn.setAttribute('aria-pressed', String(current === 'no'));
    entry.row.classList.toggle('is-yes', current === 'yes');
    entry.row.classList.toggle('is-no', current === 'no');
  }

  function buildVoteGroup(title: string, subtitle: string, items: BroadMenuItem[]): HTMLElement {
    const wrap = el('div', 'option-block');
    const head = el('div', 'option-block-head');
    head.appendChild(el('h3', 'option-group-title', title));
    head.appendChild(el('p', 'option-group-sub', subtitle));
    wrap.appendChild(head);

    const list = el('div', 'vote-list');
    items.forEach((item) => {
      const row = el('div', 'vote-row');

      const textCol = el('div', 'vote-text');
      textCol.appendChild(el('strong', 'vote-label', item.label));
      textCol.appendChild(el('span', 'vote-detail', item.detail));

      const btnCol = el('div', 'vote-actions');
      const yesBtn = el('button', 'vote-btn vote-yes', '✓ Would Eat');
      yesBtn.type = 'button';
      yesBtn.addEventListener('click', () => {
        if (state.votes[item.id] === 'yes') {
          delete state.votes[item.id];
        } else {
          state.votes[item.id] = 'yes';
        }
        syncVoteRow(item.id);
        saveState(state);
        updateProgressBar();
      });

      const noBtn = el('button', 'vote-btn vote-no', '✕ Skip');
      noBtn.type = 'button';
      noBtn.addEventListener('click', () => {
        if (state.votes[item.id] === 'no') {
          delete state.votes[item.id];
        } else {
          state.votes[item.id] = 'no';
        }
        syncVoteRow(item.id);
        saveState(state);
        updateProgressBar();
      });

      btnCol.append(yesBtn, noBtn);
      row.append(textCol, btnCol);
      list.appendChild(row);
      voteBtnRegistry.set(item.id, { yesBtn, noBtn, row });
    });

    wrap.appendChild(list);
    return wrap;
  }

  step3.appendChild(
    buildVoteGroup(
      'Morning Mugs & Festive Drinks',
      'Coffee, Murchie’s tea, hot chocolate & zero-proof Christmas mimosas',
      BROAD_MENU_ITEMS.filter((i) => i.group === 'drinks')
    )
  );
  step3.appendChild(
    buildVoteGroup(
      'Zero-Cook Continental Eats',
      'Prepped the night before or grab-and-go — no fresh morning baking (saving that for the 9 AM Huddle Treat!)',
      BROAD_MENU_ITEMS.filter((i) => i.group === 'food')
    )
  );
  form.appendChild(step3);

  // =========================================================================
  // STEP 4: MILK, CREAMERS & DIETARY QUICK-CHECK
  // =========================================================================
  const step4 = el('section', 'survey-section');
  step4.appendChild(el('span', 'step-kicker', 'Step 4 of 5'));
  step4.appendChild(el('h2', 'section-title', 'Milk, Cream & Dietary Quick-Check'));
  step4.appendChild(
    el(
      'p',
      'section-sub',
      'Quick fridge checklist so coffee, tea, hot chocolate, cereal & GF/toddler stations are dialed in.'
    )
  );

  const chipRegistry = new Map<OptionGroup['id'], Map<string, HTMLButtonElement>>();

  function syncChipGroup(key: OptionGroup['id']): void {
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
      });

      btnMap.set(optLabel, chip);
      grid.appendChild(chip);
    });

    chipRegistry.set(group.id, btnMap);
    wrap.appendChild(grid);
    return wrap;
  }

  step4.appendChild(buildOptionBlock(MILK_GROUP));
  step4.appendChild(buildOptionBlock(DIETARY_GROUP));
  form.appendChild(step4);

  // =========================================================================
  // STEP 5: OPEN-ENDED REALISTIC MORNING + SUBMIT
  // =========================================================================
  const step5 = el('section', 'survey-section');
  step5.appendChild(el('span', 'step-kicker', 'Step 5 of 5'));
  step5.appendChild(el('h2', 'section-title', 'Your Realistic Morning (Open-Ended)'));
  step5.appendChild(
    el(
      'p',
      'section-sub',
      'Don’t feel boxed in by the list above — tell us what you realistically want in the morning and anything you’d rather we skip completely.'
    )
  );

  const realisticGroup = el('div', 'field-group');
  const realisticLabel = el(
    'label',
    'field-label',
    'What do you realistically want to eat or drink between 6:00 and 9:00 AM?'
  );
  realisticLabel.htmlFor = 'realistic-morning';
  const realisticInput = el('textarea', 'textarea-input');
  realisticInput.id = 'realistic-morning';
  realisticInput.rows = 3;
  realisticInput.maxLength = 500;
  realisticInput.placeholder =
    'e.g. "Honestly just coffee with 10% cream and a bagel with cream cheese until the 9 AM treat!" or "Wesley wants cereal right away, Gerry loves hard-boiled eggs and fruit."';
  realisticInput.value = state.realisticMorning;
  realisticInput.addEventListener('input', () => {
    state.realisticMorning = realisticInput.value;
    saveState(state);
  });
  realisticGroup.append(realisticLabel, realisticInput);
  step5.appendChild(realisticGroup);

  const skipsGroup = el('div', 'field-group notes-field');
  const skipsLabel = el(
    'label',
    'field-label',
    'Anything you have ZERO interest in eating, specific brands, or kid must-haves?'
  );
  skipsLabel.htmlFor = 'skips-brands';
  const skipsInput = el('textarea', 'textarea-input');
  skipsInput.id = 'skips-brands';
  skipsInput.rows = 3;
  skipsInput.maxLength = 500;
  skipsInput.placeholder =
    'e.g. "Hard pass on smoked salmon & porridge", "Earth’s Own barista oat milk", "No-pulp OJ please!", "Cheerios for the kids!"';
  skipsInput.value = state.skipsAndBrands;
  skipsInput.addEventListener('input', () => {
    state.skipsAndBrands = skipsInput.value;
    saveState(state);
  });
  skipsGroup.append(skipsLabel, skipsInput);
  step5.appendChild(skipsGroup);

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
  step5.appendChild(trapWrap);

  // Submit controls & feedback container
  const submitWrap = el('div', 'submit-wrap');
  const submitBtn = el('button', 'primary-submit-btn', 'Send Breakfast Picks');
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

  step5.appendChild(submitWrap);
  form.appendChild(step5);
  shell.appendChild(form);

  // Footer note
  const footer = el('footer', 'page-footer');
  footer.appendChild(
    el(
      'p',
      'footer-copy',
      'Winter Wonderland Wake-Up · Selkirk Fairmont Christmas 2026 · Hosted by Markus & Tricia (Thu Dec 24 – Sun Dec 27 · 6–9 AM)'
    )
  );
  shell.appendChild(footer);
  root.appendChild(shell);

  function buildPayload(): BreakfastSurveyPayload | null {
    const chosen = getSelectedMembers();
    if (chosen.length === 0) {
      validationMsg =
        'Please tap at least one portrait in Step 1 so we know who you’re answering for!';
      return null;
    }

    const householdIds = Array.from(new Set(chosen.map((m) => m.householdId)));
    const households = HOUSEHOLDS.filter((h) => householdIds.includes(h.id)).map((h) => h.label);
    const wakeObj = WAKE_VIBES.find((w) => w.id === state.wakeVibe);

    const stationRanking = state.stationOrder
      .map((id) => CONTINENTAL_STATIONS.find((s) => s.id === id)?.title || '')
      .filter(Boolean);

    const wouldEatDrinks = BROAD_MENU_ITEMS.filter(
      (i) => i.group === 'drinks' && state.votes[i.id] === 'yes'
    ).map((i) => i.label);

    const wouldEatFood = BROAD_MENU_ITEMS.filter(
      (i) => i.group === 'food' && state.votes[i.id] === 'yes'
    ).map((i) => i.label);

    const hardPassItems = BROAD_MENU_ITEMS.filter((i) => state.votes[i.id] === 'no').map(
      (i) => i.label
    );

    return {
      schemaVersion: 'v2',
      submittedAtIso: new Date().toISOString(),
      submissionId: `fb2_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      households,
      selectedPeople: chosen.map((m) => m.name),
      peopleCount: chosen.length,
      wakeVibe: wakeObj ? `${wakeObj.label} (${wakeObj.window})` : 'Not specified',
      stationRanking,
      rankCustomized: state.rankCustomized,
      wouldEatDrinks,
      wouldEatFood,
      hardPassItems,
      milk: [...state.milk],
      dietary: [...state.dietary],
      realisticMorning: sanitizeInputText(state.realisticMorning, 500),
      skipsAndBrands: sanitizeInputText(state.skipsAndBrands, 500),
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
    const whoShort = lastPayload.selectedPeople.join(', ');
    const title = lastResult.delivered
      ? `Thanks, ${whoShort}! Picks Sent ✓`
      : lastResult.configured
        ? 'Connection Hiccup — Picks Still Safe'
        : 'Picks Ready — Copy Summary for Family Chat';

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
      step1.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
    submitBtn.textContent = result.delivered ? 'Update & Resend Picks' : 'Send Breakfast Picks';
    renderFeedback();
    feedbackBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  // Initial render sync
  syncMemberPickers();
  syncWake();
  renderRanker();
  BROAD_MENU_ITEMS.forEach((item) => syncVoteRow(item.id));
  syncChipGroup('milk');
  syncChipGroup('dietary');
  updateProgressBar();
}

mountApp();
