(function () {
  'use strict';

  const cfg = window.DAD_GROCERY_CONFIG;
  if (!cfg) return;

  const state = {
    picks: {},
    notes: {},
    checkedShop: {},
    overallNote: '',
    filter: 'all',
    textSize: 'normal',
    lastSubmittedAt: '',
  };

  function loadState() {
    try {
      const raw = window.localStorage.getItem(cfg.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.picks = parsed.picks || {};
        state.notes = parsed.notes || {};
        state.checkedShop = parsed.checkedShop || {};
        state.overallNote = typeof parsed.overallNote === 'string' ? parsed.overallNote : '';
        state.textSize = parsed.textSize || 'normal';
        state.lastSubmittedAt = parsed.lastSubmittedAt || '';
      }
    } catch {
      // Ignore storage read errors
    }
  }

  function saveState() {
    try {
      window.localStorage.setItem(
        cfg.storageKey,
        JSON.stringify({
          picks: state.picks,
          notes: state.notes,
          checkedShop: state.checkedShop,
          overallNote: state.overallNote,
          textSize: state.textSize,
          lastSubmittedAt: state.lastSubmittedAt,
        })
      );
      const el = document.getElementById('autosave-status');
      if (el) {
        const now = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
        el.textContent = 'Saved on your phone at ' + now + '.';
      }
    } catch {
      // Ignore storage write errors
    }
  }

  function sanitizeText(raw, maxLen) {
    const cleaned = String(raw || '')
      .replace(/[\u0000-\u001F\u007F]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const safePrefix = /^[=+\-@]/.test(cleaned) ? "'" + cleaned : cleaned;
    return safePrefix.slice(0, maxLen || 500);
  }

  function getCounts() {
    let share = 0;
    let buy = 0;
    let keep = 0;
    let todo = 0;
    cfg.items.forEach(function (item) {
      const p = state.picks[item.id];
      if (p === 'share') share += 1;
      else if (p === 'buy') buy += 1;
      else if (p === 'keep') keep += 1;
      else todo += 1;
    });
    return {
      total: cfg.items.length,
      answered: share + buy + keep,
      share: share,
      buy: buy,
      keep: keep,
      todo: todo,
    };
  }

  function applyTextSize(size) {
    state.textSize = size;
    if (size === 'normal') {
      document.documentElement.removeAttribute('data-text-size');
    } else {
      document.documentElement.setAttribute('data-text-size', size);
    }
    document.querySelectorAll('.size-btn').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.size === size ? 'true' : 'false');
    });
    saveState();
  }

  function updateProgressUI() {
    const c = getCounts();
    const pct = Math.round((c.answered / c.total) * 100);

    const progressText = document.getElementById('progress-text');
    const progressFill = document.getElementById('progress-fill');
    const jumpBtn = document.getElementById('jump-next-btn');

    if (progressText) {
      progressText.textContent = c.answered + ' / ' + c.total + ' done (' + pct + '%)';
    }
    if (progressFill) {
      progressFill.style.width = pct + '%';
    }
    if (jumpBtn) {
      jumpBtn.classList.toggle('hidden', c.todo === 0);
    }

    const labels = {
      all: 'All (' + c.total + ')',
      todo: 'Still To Pick (' + c.todo + ')',
      share: 'Own to Share (' + c.share + ')',
      buy: 'I Will Buy (' + c.buy + ')',
      keep: 'Superstore (' + c.keep + ')',
    };
    document.querySelectorAll('.filter-chip').forEach(function (chip) {
      const key = chip.dataset.filter;
      if (labels[key]) chip.textContent = labels[key];
      chip.setAttribute('aria-pressed', key === state.filter ? 'true' : 'false');
    });

    const tallyBox = document.getElementById('live-tally-box');
    if (tallyBox) {
      tallyBox.textContent = '';
      const rows = [
        'I own enough to share: ' + c.share + ' items',
        'I will buy these: ' + c.buy + ' items',
        'Keep in Superstore cart: ' + c.keep + ' items',
        'Not yet picked: ' + c.todo + ' items',
      ];
      rows.forEach(function (txt) {
        const div = document.createElement('div');
        div.textContent = txt;
        tallyBox.appendChild(div);
      });
    }

    if (c.todo === 0) {
      const warn = document.getElementById('unanswered-warning');
      if (warn) warn.classList.add('hidden');
    }
  }

  function createItemCard(item, indexNum) {
    const pick = state.picks[item.id] || '';
    const note = state.notes[item.id] || '';

    const card = document.createElement('article');
    card.className = 'item-card' + (pick ? ' choice-' + pick : '');
    card.id = 'card-' + item.id;
    card.dataset.itemId = item.id;

    const top = document.createElement('div');
    top.className = 'item-top';

    const photoFrame = document.createElement('div');
    photoFrame.className = 'item-photo-frame';
    const img = document.createElement('img');
    img.className = 'item-photo';
    img.src = item.img;
    img.alt = item.name;
    img.loading = 'lazy';
    photoFrame.appendChild(img);

    const info = document.createElement('div');
    info.className = 'item-info';

    const idxEl = document.createElement('div');
    idxEl.className = 'item-index';
    idxEl.textContent = 'Item ' + indexNum + ' of ' + cfg.items.length;

    const nameEl = document.createElement('h3');
    nameEl.className = 'item-name';
    nameEl.textContent = item.name;

    const brandEl = document.createElement('p');
    brandEl.className = 'item-brand';
    brandEl.textContent = item.brandNote;

    const qtyRow = document.createElement('div');
    qtyRow.className = 'qty-row';

    const qtyBadge = document.createElement('span');
    qtyBadge.className = 'qty-badge' + (item.qty > 1 ? ' is-multi' : '');
    qtyBadge.textContent = 'Qty needed: ' + item.qtyText;

    const priceEl = document.createElement('span');
    priceEl.className = 'price-tag';
    priceEl.textContent = item.price;

    qtyRow.appendChild(qtyBadge);
    qtyRow.appendChild(priceEl);

    info.appendChild(idxEl);
    info.appendChild(nameEl);
    info.appendChild(brandEl);
    info.appendChild(qtyRow);

    top.appendChild(photoFrame);
    top.appendChild(info);
    card.appendChild(top);

    const stack = document.createElement('div');
    stack.className = 'choice-stack';
    stack.setAttribute('role', 'radiogroup');
    stack.setAttribute('aria-label', 'Choose option for ' + item.name);

    cfg.choices.forEach(function (ch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = pick === ch.id;
      btn.className = 'choice-btn' + (isSelected ? ' is-selected' : '');
      btn.dataset.choice = ch.id;
      btn.setAttribute('role', 'radio');
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');

      const radio = document.createElement('span');
      radio.className = 'choice-radio';
      radio.setAttribute('aria-hidden', 'true');
      radio.textContent = isSelected ? '✓' : '';

      const copy = document.createElement('span');
      copy.className = 'choice-copy';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'choice-title';
      titleSpan.textContent = ch.label;

      const hintSpan = document.createElement('span');
      hintSpan.className = 'choice-hint';
      hintSpan.textContent = ch.hint;

      copy.appendChild(titleSpan);
      copy.appendChild(hintSpan);
      btn.appendChild(radio);
      btn.appendChild(copy);

      btn.addEventListener('click', function () {
        state.picks[item.id] = ch.id;
        saveState();
        updateCardSelection(card, item.id);
        updateProgressUI();
        updateSectionTallies();
      });

      stack.appendChild(btn);
    });
    card.appendChild(stack);

    const noteRow = document.createElement('div');
    noteRow.className = 'note-row';

    const noteToggle = document.createElement('button');
    noteToggle.type = 'button';
    noteToggle.className = 'note-toggle';
    noteToggle.textContent = note ? 'Edit note for this item' : '+ Add a quick note (optional)';

    const noteInput = document.createElement('input');
    noteInput.type = 'text';
    noteInput.className = 'item-note-input' + (note ? '' : ' hidden');
    noteInput.value = note;
    noteInput.maxLength = 140;
    noteInput.placeholder = 'Example: We have 1 already, only buy 1 more';
    noteInput.setAttribute('aria-label', 'Optional note for ' + item.name);

    noteToggle.addEventListener('click', function () {
      const willShow = noteInput.classList.contains('hidden');
      noteInput.classList.toggle('hidden', !willShow);
      if (willShow) {
        noteInput.focus();
      }
    });

    noteInput.addEventListener('input', function () {
      const val = noteInput.value.trim();
      if (val) {
        state.notes[item.id] = val;
        noteToggle.textContent = 'Edit note for this item';
      } else {
        delete state.notes[item.id];
        noteToggle.textContent = '+ Add a quick note (optional)';
      }
      saveState();
    });

    noteRow.appendChild(noteToggle);
    noteRow.appendChild(noteInput);
    card.appendChild(noteRow);

    return card;
  }

  function updateCardSelection(card, itemId) {
    const pick = state.picks[itemId] || '';
    card.classList.remove('choice-share', 'choice-buy', 'choice-keep');
    if (pick) card.classList.add('choice-' + pick);

    card.querySelectorAll('.choice-btn').forEach(function (btn) {
      const isSelected = btn.dataset.choice === pick;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-checked', isSelected ? 'true' : 'false');
      const radio = btn.querySelector('.choice-radio');
      if (radio) radio.textContent = isSelected ? '✓' : '';
    });

    if (state.filter === 'todo' && pick) {
      window.setTimeout(renderSections, 260);
    }
  }

  function updateSectionTallies() {
    cfg.sections.forEach(function (sec) {
      const secItems = cfg.items.filter(function (i) {
        return i.section === sec.id;
      });
      const doneCount = secItems.filter(function (i) {
        return Boolean(state.picks[i.id]);
      }).length;
      const tallyEl = document.getElementById('sec-tally-' + sec.id);
      if (tallyEl) {
        tallyEl.textContent = doneCount + ' of ' + secItems.length + ' done';
      }
    });
  }

  function matchesFilter(item) {
    const p = state.picks[item.id] || '';
    if (state.filter === 'all') return true;
    if (state.filter === 'todo') return !p;
    return p === state.filter;
  }

  function renderSections() {
    const root = document.getElementById('sections-root');
    if (!root) return;
    root.textContent = '';

    let visibleCount = 0;

    cfg.sections.forEach(function (sec) {
      const secItems = cfg.items.filter(function (item) {
        return item.section === sec.id && matchesFilter(item);
      });
      if (secItems.length === 0) return;

      visibleCount += secItems.length;

      const secEl = document.createElement('section');
      secEl.className = 'section-block';
      secEl.setAttribute('aria-labelledby', 'sec-head-' + sec.id);

      const header = document.createElement('div');
      header.className = 'section-header';

      const h2 = document.createElement('h2');
      h2.className = 'section-title';
      h2.id = 'sec-head-' + sec.id;
      h2.textContent = sec.title;

      const tally = document.createElement('span');
      tally.className = 'section-tally';
      tally.id = 'sec-tally-' + sec.id;

      header.appendChild(h2);
      header.appendChild(tally);
      secEl.appendChild(header);

      const stack = document.createElement('div');
      stack.className = 'items-stack';

      secItems.forEach(function (item) {
        const globalIdx = cfg.items.indexOf(item) + 1;
        stack.appendChild(createItemCard(item, globalIdx));
      });

      secEl.appendChild(stack);
      root.appendChild(secEl);
    });

    if (visibleCount === 0) {
      const empty = document.createElement('div');
      empty.className = 'empty-filter';
      empty.textContent =
        state.filter === 'todo'
          ? 'Every single item is answered! Scroll down to tap Send My Picks to Markus.'
          : 'No items in this category yet.';
      root.appendChild(empty);
    }

    updateSectionTallies();
  }

  function jumpToFirstMissing() {
    if (state.filter !== 'all' && state.filter !== 'todo') {
      state.filter = 'all';
      renderSections();
      updateProgressUI();
    }
    const firstMissing = cfg.items.find(function (item) {
      return !state.picks[item.id];
    });
    if (!firstMissing) return;
    const card = document.getElementById('card-' + firstMissing.id);
    if (card) {
      card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const firstBtn = card.querySelector('.choice-btn');
      if (firstBtn) firstBtn.focus({ preventScroll: true });
    }
  }

  function formatItemLine(item) {
    const note = state.notes[item.id] ? ' [Note: ' + sanitizeText(state.notes[item.id], 120) + ']' : '';
    return item.name + ' (Qty: ' + item.qtyText + ')' + note;
  }

  function buildDepartmentGroups(buyItems) {
    const groups = [];
    cfg.departments.forEach(function (dept) {
      const matching = buyItems
        .filter(function (item) {
          return item.dept === dept.id;
        })
        .sort(function (a, b) {
          return (a.deptOrder || 99) - (b.deptOrder || 99);
        });
      if (matching.length === 0) return;

      const themeMap = [];
      matching.forEach(function (item) {
        let bucket = themeMap.find(function (b) {
          return b.theme === item.theme;
        });
        if (!bucket) {
          bucket = { theme: item.theme, items: [] };
          themeMap.push(bucket);
        }
        bucket.items.push(item);
      });

      groups.push({ dept: dept, themes: themeMap, allItems: matching });
    });
    return groups;
  }

  /**
   * Generates a 100% Google Keep ready checklist (1 item per line, zero bullets/markdown,
   * organized in store walk department order and clustered by theme with exact quantities).
   */
  function buildGoogleKeepText(buyItems) {
    const deptGroups = buildDepartmentGroups(buyItems);
    const lines = [];
    deptGroups.forEach(function (g) {
      g.themes.forEach(function (tb) {
        tb.items.forEach(function (item) {
          const note = state.notes[item.id] ? ' | Note: ' + sanitizeText(state.notes[item.id], 100) : '';
          const cue = item.brandNote ? ' (' + item.brandNote + ')' : '';
          lines.push(g.dept.tag + ': ' + item.qtyText + ' ' + item.name + cue + note);
        });
      });
    });
    return lines.join('\n');
  }

  function updateShopProgressPill(buyItems) {
    const pill = document.getElementById('shop-progress-status');
    if (!pill) return;
    if (!buyItems || buyItems.length === 0) {
      pill.classList.add('hidden');
      return;
    }
    const checkedCount = buyItems.filter(function (item) {
      return Boolean(state.checkedShop[item.id]);
    }).length;
    pill.classList.remove('hidden');
    if (checkedCount === buyItems.length) {
      pill.textContent = 'All ' + buyItems.length + ' items checked off! Saved on your phone.';
    } else {
      pill.textContent =
        checkedCount + ' of ' + buyItems.length + ' items checked off · Auto saved on your phone';
    }
  }

  function renderDadShoppingList(buyItems) {
    const subEl = document.getElementById('dad-shop-sub');
    const actionsEl = document.getElementById('dad-shop-actions');
    const checklistEl = document.getElementById('dad-shop-checklist');
    const copyKeepBtn = document.getElementById('copy-keep-btn');

    if (!checklistEl) return;
    checklistEl.textContent = '';
    updateShopProgressPill(buyItems);

    if (buyItems.length === 0) {
      if (subEl) {
        subEl.textContent = 'You did not mark any items to buy yourself, so you have zero store errands to run!';
      }
      if (actionsEl) actionsEl.classList.add('hidden');
      return;
    }

    if (actionsEl) actionsEl.classList.remove('hidden');
    if (subEl) {
      subEl.textContent =
        buyItems.length +
        ' item' +
        (buyItems.length === 1 ? '' : 's') +
        ' organized by grocery department and theme. Tap items below to check them off in the store (every tap saves instantly on your phone), or copy into Google Keep.';
    }

    const keepText = buildGoogleKeepText(buyItems);
    if (copyKeepBtn) {
      copyKeepBtn.textContent = 'Copy List for Google Keep Checkboxes';
      copyKeepBtn.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(keepText).then(function () {
            copyKeepBtn.textContent = 'Copied! Open Google Keep -> + New list -> Paste';
          });
        } else {
          copyKeepBtn.textContent = 'Select and copy from the list below';
        }
      };
    }

    const deptGroups = buildDepartmentGroups(buyItems);
    deptGroups.forEach(function (g) {
      const deptCard = document.createElement('div');
      deptCard.className = 'dept-block';

      const h4 = document.createElement('h4');
      h4.className = 'dept-heading';
      h4.textContent = g.dept.title + ' (' + g.allItems.length + ')';
      deptCard.appendChild(h4);

      g.themes.forEach(function (tb) {
        const themeLabel = document.createElement('div');
        themeLabel.className = 'theme-subhead';
        themeLabel.textContent = tb.theme;
        deptCard.appendChild(themeLabel);

        const stack = document.createElement('div');
        stack.className = 'shop-check-stack';

        tb.items.forEach(function (item) {
          const isChecked = Boolean(state.checkedShop[item.id]);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'shop-check-btn' + (isChecked ? ' is-checked' : '');
          btn.setAttribute('role', 'checkbox');
          btn.setAttribute('aria-checked', isChecked ? 'true' : 'false');

          const box = document.createElement('span');
          box.className = 'shop-box';
          box.setAttribute('aria-hidden', 'true');
          box.textContent = isChecked ? '✓' : '';

          const copy = document.createElement('span');
          copy.className = 'shop-item-copy';

          const mainLine = document.createElement('span');
          mainLine.className = 'shop-item-main';
          mainLine.textContent = item.qtyText + ' · ' + item.name;

          const subLine = document.createElement('span');
          subLine.className = 'shop-item-sub';
          const extraNote = state.notes[item.id] ? ' · Note: ' + state.notes[item.id] : '';
          subLine.textContent = item.brandNote + extraNote;

          copy.appendChild(mainLine);
          copy.appendChild(subLine);
          btn.appendChild(box);
          btn.appendChild(copy);

          btn.addEventListener('click', function () {
            const next = !state.checkedShop[item.id];
            if (next) state.checkedShop[item.id] = true;
            else delete state.checkedShop[item.id];
            saveState();
            btn.classList.toggle('is-checked', next);
            btn.setAttribute('aria-checked', next ? 'true' : 'false');
            box.textContent = next ? '✓' : '';
            updateShopProgressPill(buyItems);
          });

          stack.appendChild(btn);
        });

        deptCard.appendChild(stack);
      });

      checklistEl.appendChild(deptCard);
    });
  }

  function buildSubmissionLists() {
    const shareList = [];
    const buyList = [];
    const buyItems = [];
    const keepList = [];
    const todoList = [];

    cfg.items.forEach(function (item) {
      const line = formatItemLine(item);
      const p = state.picks[item.id];
      if (p === 'share') shareList.push(line);
      else if (p === 'buy') {
        buyList.push(line);
        buyItems.push(item);
      } else if (p === 'keep') keepList.push(line);
      else todoList.push(line);
    });

    return {
      shareList: shareList,
      buyList: buyList,
      buyItems: buyItems,
      keepList: keepList,
      todoList: todoList,
    };
  }

  function buildPlainSummary(lists) {
    const parts = [
      'Dad Superstore Grocery Review (Fairmont Christmas 2026)',
      'Own to Share: ' + lists.shareList.length + ' | Dad Will Buy: ' + lists.buyList.length + ' | Keep in Superstore: ' + lists.keepList.length,
    ];
    if (lists.shareList.length > 0) {
      parts.push('\nI OWN ENOUGH TO SHARE (Remove from Superstore):\n' + lists.shareList.join('\n'));
    }
    if (lists.buyItems.length > 0) {
      parts.push('\nDAD SHOPPING LIST BY DEPARTMENT (Remove from Superstore):\n' + buildGoogleKeepText(lists.buyItems));
    }
    if (lists.keepList.length > 0) {
      parts.push('\nKEEP IN SUPERSTORE CART:\n' + lists.keepList.join('\n'));
    }
    if (state.overallNote.trim()) {
      parts.push('\nDAD NOTES:\n' + sanitizeText(state.overallNote, 600));
    }
    return parts.join('\n');
  }

  function showConfirmation(lists, delivered, statusMsg) {
    const formView = document.getElementById('form-view');
    const doneScreen = document.getElementById('done-screen');
    const doneMsg = document.getElementById('done-status-msg');
    const breakdown = document.getElementById('done-breakdown');
    const smsBtn = document.getElementById('sms-backup-btn');
    const copyBtn = document.getElementById('copy-summary-btn');

    const summaryText = buildPlainSummary(lists);

    if (doneMsg) {
      doneMsg.textContent = statusMsg;
    }

    renderDadShoppingList(lists.buyItems);

    if (smsBtn) {
      smsBtn.href = 'sms:?&body=' + encodeURIComponent(summaryText);
    }

    if (copyBtn) {
      copyBtn.textContent = 'Copy Full Summary Text';
      copyBtn.onclick = function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(summaryText).then(function () {
            copyBtn.textContent = 'Copied! You can paste into a text message.';
          });
        } else {
          copyBtn.textContent = 'Use the Text button above to share with Markus.';
        }
      };
    }

    if (breakdown) {
      breakdown.textContent = '';
      const groups = [
        { title: 'I Own Enough to Share (' + lists.shareList.length + ')', items: lists.shareList },
        { title: 'Keep in Superstore Cart (' + lists.keepList.length + ')', items: lists.keepList },
      ];
      groups.forEach(function (g) {
        const box = document.createElement('div');
        box.className = 'summary-group';
        const h3 = document.createElement('h3');
        h3.textContent = g.title;
        box.appendChild(h3);

        if (g.items.length === 0) {
          const p = document.createElement('p');
          p.textContent = 'None selected.';
          box.appendChild(p);
        } else {
          const ul = document.createElement('ul');
          g.items.forEach(function (txt) {
            const li = document.createElement('li');
            li.textContent = txt;
            ul.appendChild(li);
          });
          box.appendChild(ul);
        }
        breakdown.appendChild(box);
      });
    }

    if (formView) formView.classList.add('hidden');
    if (doneScreen) {
      doneScreen.classList.remove('hidden');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }

  async function submitPicks(autofillKeep) {
    const c = getCounts();
    if (c.todo > 0 && !autofillKeep) {
      const warn = document.getElementById('unanswered-warning');
      const warnText = document.getElementById('unanswered-warning-text');
      if (warnText) {
        warnText.textContent =
          'You still have ' +
          c.todo +
          ' item' +
          (c.todo === 1 ? '' : 's') +
          ' without a selection. Would you like to check them, or leave them in the Superstore cart and send now?';
      }
      if (warn) {
        warn.classList.remove('hidden');
        warn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    if (autofillKeep) {
      cfg.items.forEach(function (item) {
        if (!state.picks[item.id]) {
          state.picks[item.id] = 'keep';
        }
      });
      saveState();
      renderSections();
      updateProgressUI();
    }

    const submitBtn = document.getElementById('submit-btn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending to Markus...';
    }

    const lists = buildSubmissionLists();
    const submittedAtIso = new Date().toISOString();
    const submissionId = 'dad-grocery-' + Date.now().toString(36);
    const overallClean = sanitizeText(state.overallNote, 800);

    const payload = {
      schemaVersion: 'dad-grocery-v2',
      submittedAtIso: submittedAtIso,
      submissionId: submissionId,
      households: ['DAD GROCERY REVIEW'],
      selectedPeople: ['Dave Selkirk'],
      peopleCount: cfg.items.length,
      wakeVibe:
        'Own to Share: ' +
        lists.shareList.length +
        ' | Dad Will Buy: ' +
        lists.buyList.length +
        ' | Keep in Superstore: ' +
        lists.keepList.length,
      stationRanking: ['I own enough to share', 'I will buy these', 'Pain in the ass to buy. Keep in Superstore.'],
      rankCustomized: true,
      wouldEatDrinks: lists.shareList,
      wouldEatFood: buildGoogleKeepText(lists.buyItems).split('\n').filter(Boolean),
      hardPassItems: lists.keepList,
      milk: lists.todoList,
      dietary: ['Superstore Cart Review'],
      realisticMorning: buildPlainSummary(lists).slice(0, 4500),
      skipsAndBrands: overallClean,
    };

    try {
      await window.fetch(cfg.webhookUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });
      state.lastSubmittedAt = submittedAtIso;
      saveState();
      showConfirmation(
        lists,
        true,
        'Your picks went straight into Markus\'s Fairmont Grocery Sheet! Your personal store shopping list is ready right below.'
      );
    } catch {
      showConfirmation(
        lists,
        false,
        'Your phone hit a brief signal hiccup reaching the Sheet, so tap the Text Full Summary button below to send your picks to Markus. Your personal shopping list is ready right below.'
      );
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send My Picks to Markus';
      }
    }
  }

  function init() {
    loadState();
    applyTextSize(state.textSize);

    const overallBox = document.getElementById('overall-notes');
    if (overallBox) {
      overallBox.value = state.overallNote;
      overallBox.addEventListener('input', function () {
        state.overallNote = overallBox.value;
        saveState();
      });
    }

    document.querySelectorAll('.size-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTextSize(btn.dataset.size || 'normal');
      });
    });

    document.querySelectorAll('.filter-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        state.filter = chip.dataset.filter || 'all';
        renderSections();
        updateProgressUI();
      });
    });

    const jumpBtn = document.getElementById('jump-next-btn');
    if (jumpBtn) jumpBtn.addEventListener('click', jumpToFirstMissing);

    const jumpMissingBtn = document.getElementById('jump-first-missing-btn');
    if (jumpMissingBtn) jumpMissingBtn.addEventListener('click', jumpToFirstMissing);

    const submitBtn = document.getElementById('submit-btn');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        submitPicks(false);
      });
    }

    const autofillSubmitBtn = document.getElementById('autofill-keep-submit-btn');
    if (autofillSubmitBtn) {
      autofillSubmitBtn.addEventListener('click', function () {
        submitPicks(true);
      });
    }

    const editAgainBtn = document.getElementById('edit-again-btn');
    if (editAgainBtn) {
      editAgainBtn.addEventListener('click', function () {
        const doneScreen = document.getElementById('done-screen');
        const formView = document.getElementById('form-view');
        const returnBanner = document.getElementById('return-shop-banner');
        if (doneScreen) doneScreen.classList.add('hidden');
        if (formView) formView.classList.remove('hidden');
        if (returnBanner && state.lastSubmittedAt) {
          returnBanner.classList.remove('hidden');
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    }

    const returnShopBtn = document.getElementById('return-shop-btn');
    if (returnShopBtn) {
      returnShopBtn.addEventListener('click', function () {
        const lists = buildSubmissionLists();
        showConfirmation(
          lists,
          true,
          'Welcome back, Dad! Your submitted picks and store check offs are saved right here on your phone.'
        );
      });
    }

    renderSections();
    updateProgressUI();

    // If Dad already submitted previously, reopen directly onto his saved shopping list!
    if (state.lastSubmittedAt) {
      const lists = buildSubmissionLists();
      showConfirmation(
        lists,
        true,
        'Welcome back, Dad! Your picks were sent to Markus and every store check off is saved right here on your phone.'
      );
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
