(function () {
  'use strict';

  const STORAGE_KEY = 'fairmont_magic_wheel_state_v1';
  const Data = window.MagicWheelData;

  const els = {
    ambientCanvas: document.getElementById('ambient-canvas'),
    wheelCanvas: document.getElementById('wheel-canvas'),
    wheelArena: document.querySelector('.wheel-arena'),
    pointerFlapper: document.getElementById('pointer-flapper'),
    spinBtn: document.getElementById('spin-btn'),
    spinHubKicker: document.getElementById('spin-hub-kicker'),
    spinHubLabel: document.getElementById('spin-hub-label'),
    wheelTitle: document.getElementById('wheel-title'),
    remainingText: document.getElementById('remaining-text'),
    gestureHint: document.getElementById('gesture-hint'),
    chosenList: document.getElementById('chosen-list'),
    remainingNamesPreview: document.getElementById('remaining-names-preview'),
    upNextSummary: document.getElementById('up-next-summary'),
    quickUndoBtn: document.getElementById('quick-undo-btn'),
    quickResetBtn: document.getElementById('quick-reset-btn'),
    soundToggle: document.getElementById('sound-toggle'),
    iconSoundOn: document.querySelector('.icon-sound-on'),
    iconSoundOff: document.querySelector('.icon-sound-off'),
    rosterOpenBtn: document.getElementById('roster-open-btn'),
    rosterDrawer: document.getElementById('roster-drawer'),
    drawerBackdrop: document.getElementById('drawer-backdrop'),
    rosterCloseBtn: document.getElementById('roster-close-btn'),
    titleInput: document.getElementById('title-input'),
    addNameForm: document.getElementById('add-name-form'),
    addNameInput: document.getElementById('add-name-input'),
    familyChips: document.getElementById('family-chips'),
    rosterList: document.getElementById('roster-list'),
    rosterCount: document.getElementById('roster-count'),
    drawerUndoBtn: document.getElementById('drawer-undo-btn'),
    drawerResetBtn: document.getElementById('drawer-reset-btn'),
    drawerDefaultBtn: document.getElementById('drawer-default-btn'),
    drawerShareBtn: document.getElementById('drawer-share-btn'),
    revealOverlay: document.getElementById('reveal-overlay'),
    revealBadge: document.getElementById('reveal-badge'),
    revealAvatar: document.getElementById('reveal-avatar'),
    revealKicker: document.getElementById('reveal-kicker'),
    revealName: document.getElementById('reveal-name'),
    revealQuip: document.getElementById('reveal-quip'),
    revealContinueBtn: document.getElementById('reveal-continue-btn'),
    finaleOverlay: document.getElementById('finale-overlay'),
    finaleList: document.getElementById('finale-list'),
    finaleSpinAgainBtn: document.getElementById('finale-spin-again-btn'),
    finaleRosterBtn: document.getElementById('finale-roster-btn'),
    toast: document.getElementById('workshop-toast'),
  };

  let state = {
    title: Data.DEFAULT_TITLE,
    roster: Data.DEFAULT_ROSTER.slice(),
    chosen: [],
  };

  let pendingWinner = null;
  let lastLandedIndex = -1;
  let toastTimer = null;

  const audio = new window.WorkshopAudio();
  const ambient = new window.AmbientWorkshopLayer(els.ambientCanvas);
  const wheel = new window.MagicWheelRenderer(els.wheelCanvas, els.pointerFlapper, ambient, {
    onSpinStart: function () {
      els.wheelArena.classList.add('is-spinning');
      els.spinBtn.disabled = true;
      els.rosterOpenBtn.disabled = true;
      els.spinHubKicker.textContent = 'GOOD';
      els.spinHubLabel.textContent = 'LUCK';
      els.gestureHint.textContent = 'Hold onto your cocoa... here it comes!';
      audio.playSpinStart();
    },
    onPegTick: function (speedNorm) {
      audio.playPegTick(speedNorm);
    },
    onUserTriggerSpin: function (dir) {
      triggerSpin(dir);
    },
    onSpinComplete: function (winnerEntry) {
      els.wheelArena.classList.remove('is-spinning');
      els.rosterOpenBtn.disabled = false;
      openRevealCeremony(winnerEntry.name);
    },
  });

  function sanitizeName(raw) {
    return String(raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 24);
  }

  function dedupeNames(list) {
    const seen = new Set();
    const out = [];
    for (let i = 0; i < list.length; i++) {
      const clean = sanitizeName(list[i]);
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(clean);
    }
    return out;
  }

  function getRemainingNames() {
    const chosenSet = new Set(state.chosen.map((n) => n.toLowerCase()));
    return state.roster.filter((name) => !chosenSet.has(name.toLowerCase()));
  }

  function loadInitialState() {
    const params = new URLSearchParams(window.location.search);
    const urlNames = params.get('names');
    const urlTitle = params.get('title');

    if (urlNames) {
      const parsed = dedupeNames(urlNames.split(','));
      if (parsed.length > 0) {
        state.roster = parsed;
        state.chosen = [];
        if (urlTitle && urlTitle.trim()) {
          state.title = urlTitle.trim().slice(0, 48);
        }
        saveState();
        return;
      }
    }

    try {
      const savedRaw = localStorage.getItem(STORAGE_KEY);
      if (savedRaw) {
        const saved = JSON.parse(savedRaw);
        if (saved && Array.isArray(saved.roster) && saved.roster.length > 0) {
          state.roster = dedupeNames(saved.roster);
          const rosterSet = new Set(state.roster.map((n) => n.toLowerCase()));
          state.chosen = Array.isArray(saved.chosen)
            ? dedupeNames(saved.chosen).filter((n) => rosterSet.has(n.toLowerCase()))
            : [];
          if (typeof saved.title === 'string' && saved.title.trim()) {
            state.title = saved.title.trim().slice(0, 48);
          }
          return;
        }
      }
    } catch (_err) {
      // Fall back cleanly to default 5
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_err) {
      // Ignore storage quota errors
    }
  }

  function buildAvatarImg(name, useHappy) {
    const portrait = Data.matchPortrait(name);
    const img = document.createElement('img');
    img.alt = name;
    if (portrait) {
      img.src = useHappy ? portrait.happy : portrait.normal;
    } else {
      img.src = Data.getOrnamentDataUrl(Data.getOrnamentForName(name));
    }
    return img;
  }

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 2400);
  }

  function syncSoundUi() {
    const muted = audio.isMuted();
    els.soundToggle.setAttribute('aria-pressed', muted ? 'true' : 'false');
    els.soundToggle.title = muted ? 'Sound Off' : 'Sound On';
    els.iconSoundOn.hidden = muted;
    els.iconSoundOff.hidden = !muted;
  }

  function renderHeader() {
    const title = state.title || Data.DEFAULT_TITLE;
    els.wheelTitle.textContent = title;
    document.title = title;
    if (document.activeElement !== els.titleInput) {
      els.titleInput.value = title;
    }
  }

  function renderStageControls() {
    const remaining = getRemainingNames();
    const count = remaining.length;

    if (count === 0) {
      els.remainingText.textContent = 'All ' + state.roster.length + ' names have been drawn!';
      els.spinBtn.disabled = true;
      els.spinBtn.classList.remove('is-final');
      els.spinHubKicker.textContent = 'ALL';
      els.spinHubLabel.textContent = 'DONE';
      els.gestureHint.textContent = 'Reset the round or add names in Roster to spin again';
    } else if (count === 1) {
      els.remainingText.textContent = '1 final name left: ' + remaining[0];
      els.spinBtn.disabled = wheel.isSpinning || Boolean(pendingWinner);
      els.spinBtn.classList.add('is-final');
      els.spinHubKicker.textContent = 'FINAL';
      els.spinHubLabel.textContent = 'SPIN!';
      els.gestureHint.textContent = 'Give ' + remaining[0] + ' their celebratory victory whirl!';
    } else {
      els.remainingText.textContent = count + ' names left on the wheel';
      els.spinBtn.disabled = wheel.isSpinning || Boolean(pendingWinner);
      els.spinBtn.classList.remove('is-final');
      els.spinHubKicker.textContent = 'TAP TO';
      els.spinHubLabel.textContent = 'SPIN';
      els.gestureHint.textContent = 'Press the brass hub, flick the wheel, or tap Spacebar';
    }

    if (count > 0) {
      els.upNextSummary.hidden = false;
      els.remainingNamesPreview.textContent = remaining.join(', ');
    } else {
      els.upNextSummary.hidden = true;
    }

    els.quickUndoBtn.hidden = state.chosen.length === 0;
    els.quickResetBtn.hidden = state.chosen.length === 0;
  }

  function renderChosenList() {
    els.chosenList.textContent = '';
    const total = state.roster.length;

    for (let i = 0; i < total; i++) {
      const li = document.createElement('li');
      const pickedName = state.chosen[i];
      li.className = 'chosen-slot' + (pickedName ? ' is-filled' : '');
      if (pickedName && i === lastLandedIndex) {
        li.classList.add('just-landed');
      }

      const rank = document.createElement('span');
      rank.className = 'slot-rank';
      rank.textContent = '#' + (i + 1);
      li.appendChild(rank);

      if (pickedName) {
        const avatarWrap = document.createElement('span');
        avatarWrap.className = 'slot-avatar';
        avatarWrap.appendChild(buildAvatarImg(pickedName, true));
        li.appendChild(avatarWrap);

        const nameEl = document.createElement('span');
        nameEl.className = 'slot-name';
        nameEl.textContent = pickedName;
        li.appendChild(nameEl);
      } else {
        const placeholder = document.createElement('span');
        placeholder.className = 'slot-placeholder';
        placeholder.textContent = i === state.chosen.length ? 'Waiting for next spin...' : 'Open slot';
        li.appendChild(placeholder);
      }

      els.chosenList.appendChild(li);
    }
    lastLandedIndex = -1;
  }

  function renderDrawer() {
    els.rosterCount.textContent = String(state.roster.length);
    const rosterLower = new Set(state.roster.map((n) => n.toLowerCase()));
    const chosenLower = new Map();
    state.chosen.forEach((n, idx) => chosenLower.set(n.toLowerCase(), idx + 1));

    // Quick-add Selkirk family chips
    els.familyChips.textContent = '';
    Data.QUICK_ADD_FAMILY.forEach((famName) => {
      const inRoster = rosterLower.has(famName.toLowerCase());
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'family-chip' + (inRoster ? ' is-in-roster' : '');
      btn.setAttribute('aria-pressed', inRoster ? 'true' : 'false');
      btn.appendChild(buildAvatarImg(famName, false));

      const label = document.createElement('span');
      label.textContent = inRoster ? famName + ' ✓' : '+ ' + famName;
      btn.appendChild(label);

      btn.addEventListener('click', () => {
        audio.playUiTap();
        if (inRoster) {
          removeNameFromRoster(famName);
        } else {
          addNameToRoster(famName);
        }
      });
      els.familyChips.appendChild(btn);
    });

    // Current Crew list
    els.rosterList.textContent = '';
    state.roster.forEach((name) => {
      const li = document.createElement('li');
      li.className = 'roster-item';

      const av = document.createElement('span');
      av.className = 'roster-item-avatar';
      av.appendChild(buildAvatarImg(name, false));
      li.appendChild(av);

      const meta = document.createElement('div');
      meta.className = 'roster-item-meta';

      const nameEl = document.createElement('div');
      nameEl.className = 'roster-item-name';
      nameEl.textContent = name;
      meta.appendChild(nameEl);

      const pickNum = chosenLower.get(name.toLowerCase());
      const stateEl = document.createElement('div');
      stateEl.className = 'roster-item-state';
      stateEl.textContent = pickNum ? 'Chosen #' + pickNum : 'On the wheel';
      meta.appendChild(stateEl);
      li.appendChild(meta);

      const rmBtn = document.createElement('button');
      rmBtn.type = 'button';
      rmBtn.className = 'roster-remove-btn';
      rmBtn.textContent = 'Remove';
      rmBtn.disabled = state.roster.length <= 1;
      rmBtn.addEventListener('click', () => {
        audio.playUiTap();
        removeNameFromRoster(name);
      });
      li.appendChild(rmBtn);

      els.rosterList.appendChild(li);
    });

    els.drawerUndoBtn.disabled = state.chosen.length === 0;
    els.drawerResetBtn.disabled = state.chosen.length === 0;
  }

  function syncWheelEntries() {
    wheel.setEntries(getRemainingNames());
  }

  function renderAll(alsoSyncWheel) {
    renderHeader();
    if (alsoSyncWheel) {
      syncWheelEntries();
    }
    renderStageControls();
    renderChosenList();
    renderDrawer();
    saveState();
  }

  function triggerSpin(dir) {
    if (wheel.isSpinning || pendingWinner || !els.revealOverlay.hidden || !els.finaleOverlay.hidden) {
      return;
    }
    if (!els.rosterDrawer.hidden) return;
    const remaining = getRemainingNames();
    if (remaining.length === 0) return;
    wheel.spin(dir || 1);
  }

  function openRevealCeremony(winnerName) {
    pendingWinner = winnerName;
    const remaining = getRemainingNames();
    const isFinal = remaining.length <= 1;
    const pickNumber = state.chosen.length + 1;

    els.revealBadge.textContent = isFinal ? 'Final Pick · #' + pickNumber : 'Pick #' + pickNumber;
    els.revealKicker.textContent = isFinal ? 'Grand Finale Spotlight' : 'The Workshop Star Chose';
    els.revealName.textContent = winnerName;
    els.revealQuip.textContent = Data.getRevealQuip(winnerName, pickNumber, isFinal);

    els.revealAvatar.textContent = '';
    els.revealAvatar.appendChild(buildAvatarImg(winnerName, true));

    els.revealContinueBtn.textContent = isFinal
      ? 'Reveal the Full Lineup'
      : 'Keep Moving & Remove ' + winnerName;

    els.revealOverlay.hidden = false;
    audio.playRevealFanfare(isFinal);
    renderStageControls();

    setTimeout(() => {
      els.revealContinueBtn.focus();
    }, 60);
  }

  function acceptRevealAndRemove() {
    if (!pendingWinner) return;
    const winnerName = pendingWinner;
    pendingWinner = null;
    els.revealOverlay.hidden = true;
    audio.playWhiskAway();

    const wasFinal = getRemainingNames().length <= 1;

    state.chosen.push(winnerName);
    lastLandedIndex = state.chosen.length - 1;
    saveState();
    renderChosenList();
    renderDrawer();

    wheel.animateRemoveName(winnerName, () => {
      renderStageControls();
      if (wasFinal) {
        openGrandFinale();
      }
    });
  }

  function openGrandFinale() {
    els.finaleList.textContent = '';
    state.chosen.forEach((name, idx) => {
      const li = document.createElement('li');
      li.className = 'finale-row';

      const rank = document.createElement('span');
      rank.className = 'slot-rank';
      rank.textContent = '#' + (idx + 1);
      li.appendChild(rank);

      const av = document.createElement('span');
      av.className = 'slot-avatar';
      av.appendChild(buildAvatarImg(name, true));
      li.appendChild(av);

      const nm = document.createElement('span');
      nm.className = 'finale-row-name';
      nm.textContent = name;
      li.appendChild(nm);

      els.finaleList.appendChild(li);
    });

    els.finaleOverlay.hidden = false;
    ambient.emitCelebration(window.innerWidth / 2, window.innerHeight * 0.36, true);
    setTimeout(() => {
      els.finaleSpinAgainBtn.focus();
    }, 60);
  }

  function addNameToRoster(rawName) {
    const clean = sanitizeName(rawName);
    if (!clean) return;
    const exists = state.roster.some((n) => n.toLowerCase() === clean.toLowerCase());
    if (exists) {
      showToast(clean + ' is already on the list!');
      return;
    }
    state.roster.push(clean);
    renderAll(true);
    showToast('Added ' + clean + ' to the wheel');
  }

  function removeNameFromRoster(name) {
    if (state.roster.length <= 1) {
      showToast('Keep at least 1 name on the wheel');
      return;
    }
    const targetLower = name.toLowerCase();
    state.roster = state.roster.filter((n) => n.toLowerCase() !== targetLower);
    state.chosen = state.chosen.filter((n) => n.toLowerCase() !== targetLower);
    renderAll(true);
  }

  function undoLastSpin() {
    if (state.chosen.length === 0 || wheel.isSpinning) return;
    const restored = state.chosen.pop();
    els.finaleOverlay.hidden = true;
    renderAll(true);
    showToast('Returned ' + restored + ' back onto the wheel');
  }

  function resetRound() {
    if (wheel.isSpinning) return;
    pendingWinner = null;
    state.chosen = [];
    els.revealOverlay.hidden = true;
    els.finaleOverlay.hidden = true;
    renderAll(true);
    showToast('Wheel reset for a fresh round!');
  }

  function restoreDefaultFive() {
    if (wheel.isSpinning) return;
    pendingWinner = null;
    state.roster = Data.DEFAULT_ROSTER.slice();
    state.chosen = [];
    els.revealOverlay.hidden = true;
    els.finaleOverlay.hidden = true;
    renderAll(true);
    showToast('Restored Markus, Tricia, Neil, Roxy, and Brenda');
  }

  function copyShareableLink() {
    const url = new URL(window.location.href);
    url.searchParams.set('names', state.roster.join(','));
    if (state.title && state.title !== Data.DEFAULT_TITLE) {
      url.searchParams.set('title', state.title);
    } else {
      url.searchParams.delete('title');
    }
    const href = url.toString();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(href)
        .then(() => showToast('Shareable wheel link copied!'))
        .catch(() => showToast('Link ready in address bar'));
    } else {
      window.history.replaceState({}, '', href);
      showToast('Shareable link updated in address bar');
    }
  }

  function openDrawer() {
    if (wheel.isSpinning) return;
    audio.playUiTap();
    els.rosterDrawer.hidden = false;
    renderDrawer();
    setTimeout(() => els.addNameInput.focus(), 60);
  }

  function closeDrawer() {
    els.rosterDrawer.hidden = true;
  }

  // Event bindings
  els.spinBtn.addEventListener('click', () => triggerSpin(1));
  els.revealContinueBtn.addEventListener('click', acceptRevealAndRemove);

  els.finaleSpinAgainBtn.addEventListener('click', () => {
    audio.playUiTap();
    resetRound();
  });

  els.finaleRosterBtn.addEventListener('click', () => {
    audio.playUiTap();
    els.finaleOverlay.hidden = true;
    openDrawer();
  });

  els.soundToggle.addEventListener('click', () => {
    audio.setMuted(!audio.isMuted());
    syncSoundUi();
    if (!audio.isMuted()) {
      audio.playUiTap();
      showToast('Workshop sounds on');
    } else {
      showToast('Workshop sounds muted');
    }
  });

  els.rosterOpenBtn.addEventListener('click', openDrawer);
  els.rosterCloseBtn.addEventListener('click', closeDrawer);
  els.drawerBackdrop.addEventListener('click', closeDrawer);

  els.quickUndoBtn.addEventListener('click', () => {
    audio.playUiTap();
    undoLastSpin();
  });

  els.quickResetBtn.addEventListener('click', () => {
    audio.playUiTap();
    resetRound();
  });

  els.drawerUndoBtn.addEventListener('click', () => {
    audio.playUiTap();
    undoLastSpin();
  });

  els.drawerResetBtn.addEventListener('click', () => {
    audio.playUiTap();
    resetRound();
  });

  els.drawerDefaultBtn.addEventListener('click', () => {
    audio.playUiTap();
    restoreDefaultFive();
  });

  els.drawerShareBtn.addEventListener('click', () => {
    audio.playUiTap();
    copyShareableLink();
  });

  els.titleInput.addEventListener('input', () => {
    const val = els.titleInput.value.trim().slice(0, 48);
    state.title = val || Data.DEFAULT_TITLE;
    renderHeader();
    saveState();
  });

  els.addNameForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const raw = els.addNameInput.value;
    if (!raw.trim()) return;
    audio.playUiTap();
    addNameToRoster(raw);
    els.addNameInput.value = '';
    els.addNameInput.focus();
  });

  // Keyboard shortcuts (Spacebar to spin, Escape to close drawer)
  window.addEventListener('keydown', (e) => {
    const tag = document.activeElement && document.activeElement.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    if (e.code === 'Escape' && !els.rosterDrawer.hidden) {
      closeDrawer();
      return;
    }

    if (e.code === 'Space') {
      if (!els.revealOverlay.hidden) {
        e.preventDefault();
        acceptRevealAndRemove();
        return;
      }
      if (els.rosterDrawer.hidden && els.finaleOverlay.hidden && !wheel.isSpinning) {
        e.preventDefault();
        triggerSpin(1);
      }
    }
  });

  // Boot
  loadInitialState();
  syncSoundUi();
  renderAll(true);
})();
