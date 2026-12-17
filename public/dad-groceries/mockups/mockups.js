(function () {
  'use strict';

  const SAMPLE_ITEMS = [
    {
      id: 'item-06',
      name: 'Balancia Tomatoes on the Vine',
      note: 'For Christmas Eve Bistro Praha tomato salad',
      qty: 4,
      qtyText: '4 packs',
      img: '../assets/items/item-06.png',
    },
    {
      id: 'item-10',
      name: 'Milk 2% (Fairlife 1.5 L)',
      note: 'Mainly for continental breakfast & breakfast cereal',
      qty: 2,
      qtyText: '2 bottles',
      img: '../assets/items/item-10.png',
    },
    {
      id: 'item-12',
      name: 'Half And Half Cream 10%',
      note: 'For Grandpa and Grandma\'s coffee',
      qty: 1,
      qtyText: '1 carton (473 mL)',
      img: '../assets/items/item-12.png',
    },
    {
      id: 'item-15',
      name: 'Krema Vanilla Yogurt 9%',
      note: 'Important: milk fat must be 9% or higher',
      qty: 1,
      qtyText: '1 tub (650 g)',
      img: '../assets/items/item-15.png',
    },
    {
      id: 'item-22',
      name: 'The Fine Cheese Selection',
      note: 'Small assortment of hard cheeses for charcuterie board',
      qty: 1,
      qtyText: '1 pack',
      img: '../assets/items/item-22.png',
    },
    {
      id: 'item-39',
      name: 'Cheese Spread (Cheez Whiz)',
      note: 'For Markus and anyone else who wants some',
      qty: 1,
      qtyText: '1 jar (450 g)',
      img: '../assets/items/item-39.png',
    },
  ];

  const CHOICES = [
    { id: 'share', label: 'I already own this', pill: 'Own' },
    { id: 'buy', label: 'I can buy this', pill: 'Buy' },
    { id: 'keep', label: 'This seems like a pain in the ass. Keep it in the Superstore cart.', pill: 'Superstore' },
  ];

  const CALLOUTS = {
    a: 'Option A (Auto Tuck Rows): Tap a choice and the card pauses 0.25s so you see the color lock in, then folds into a slim photo + name row so the next item slides straight up into reach. Tap any folded row to reopen and edit.',
    b: 'Option B (Zero Scroll Focus): Only ONE big card is open at a time for zero scrolling across all 37 items. Finished items tuck into a tap to open Completed bar at the top, with an instant Undo button right above the active card.',
    c: 'Option C (Compact Photo Shelf): Answered items fold into compact color coded mini tiles in a neat visual shelf above the remaining open cards. Keeps every completed item 1 tap away while cutting scrolling by ~80%.',
  };

  let activeOpt = 'a';
  let dadXl = false;

  // Separate demo state per option so Markus can test each one cleanly
  const demoState = {
    a: { picks: {}, editingId: null, foldingId: null },
    b: { picks: {}, editingId: null, drawerOpen: false, lastAction: null, foldingId: null },
    c: { picks: {}, editingId: null, foldingId: null },
  };

  function getChoiceObj(choiceId) {
    return CHOICES.find(function (c) {
      return c.id === choiceId;
    });
  }

  function createProgressHeader(picks) {
    const done = Object.keys(picks).length;
    const total = SAMPLE_ITEMS.length;
    const pct = Math.round((done / total) * 100);

    const wrap = document.createElement('div');
    wrap.className = 'mini-prog';

    const row = document.createElement('div');
    row.className = 'mini-prog-row';
    const left = document.createElement('span');
    left.textContent = done + ' of ' + total + ' demo items done';
    const right = document.createElement('span');
    right.textContent = pct + '%';
    row.appendChild(left);
    row.appendChild(right);

    const track = document.createElement('div');
    track.className = 'mini-track';
    const fill = document.createElement('div');
    fill.className = 'mini-fill';
    fill.style.width = pct + '%';
    track.appendChild(fill);

    wrap.appendChild(row);
    wrap.appendChild(track);
    return wrap;
  }

  function createExpandedCard(item, idx, currentPick, isFolding, onPick, badgeText) {
    const card = document.createElement('article');
    card.className = 'g-card' + (currentPick ? ' choice-' + currentPick : '') + (isFolding ? ' is-folding' : '');
    card.id = 'demo-' + activeOpt + '-' + item.id;

    if (badgeText) {
      const fb = document.createElement('span');
      fb.className = 'focus-badge';
      fb.textContent = badgeText;
      card.appendChild(fb);
    }

    const top = document.createElement('div');
    top.className = 'g-top';

    const pbox = document.createElement('div');
    pbox.className = 'g-photo-box';
    const img = document.createElement('img');
    img.className = 'g-photo';
    img.src = item.img;
    img.alt = item.name;
    pbox.appendChild(img);

    const meta = document.createElement('div');
    meta.className = 'g-meta';

    const step = document.createElement('div');
    step.className = 'g-step';
    step.textContent = 'Item ' + (idx + 1) + ' of ' + SAMPLE_ITEMS.length;

    const h3 = document.createElement('h2');
    h3.className = 'g-name';
    h3.textContent = item.name;

    const note = document.createElement('p');
    note.className = 'g-note';
    note.textContent = item.note;

    const qty = document.createElement('span');
    qty.className = 'g-qty' + (item.qty > 1 ? ' is-multi' : '');
    qty.textContent = 'Qty needed: ' + item.qtyText;

    meta.appendChild(step);
    meta.appendChild(h3);
    meta.appendChild(note);
    meta.appendChild(qty);

    top.appendChild(pbox);
    top.appendChild(meta);
    card.appendChild(top);

    const stack = document.createElement('div');
    stack.className = 'btn-stack';

    CHOICES.forEach(function (ch) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const selected = currentPick === ch.id;
      btn.className = 'pick-btn' + (selected ? ' is-selected' : '');
      btn.dataset.choice = ch.id;

      const dot = document.createElement('span');
      dot.className = 'pick-dot';
      dot.textContent = selected ? '✓' : '';

      const title = document.createElement('span');
      title.className = 'pick-title';
      title.textContent = ch.label;

      btn.appendChild(dot);
      btn.appendChild(title);
      btn.addEventListener('click', function () {
        onPick(item.id, ch.id);
      });

      stack.appendChild(btn);
    });

    card.appendChild(stack);
    return card;
  }

  function createCollapsedRow(item, pickId, onReopen) {
    const ch = getChoiceObj(pickId);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'collapsed-row choice-' + pickId;

    const img = document.createElement('img');
    img.className = 'mini-thumb';
    img.src = item.img;
    img.alt = item.name;

    const copy = document.createElement('span');
    copy.className = 'row-copy';

    const title = document.createElement('span');
    title.className = 'row-title';
    title.textContent = item.name + ' (' + item.qtyText + ')';

    const meta = document.createElement('span');
    meta.className = 'row-meta';

    const pill = document.createElement('span');
    pill.className = 'status-pill ' + pickId;
    pill.textContent = ch ? ch.pill : pickId;

    meta.appendChild(pill);
    copy.appendChild(title);
    copy.appendChild(meta);

    const edit = document.createElement('span');
    edit.className = 'edit-hint';
    edit.textContent = 'Edit';

    btn.appendChild(img);
    btn.appendChild(copy);
    btn.appendChild(edit);
    btn.addEventListener('click', function () {
      onReopen(item.id);
    });
    return btn;
  }

  function createAllDoneBox(onReset) {
    const box = document.createElement('div');
    box.className = 'all-done-box';
    const h3 = document.createElement('h3');
    h3.textContent = 'All 6 demo items finished!';
    const p = document.createElement('p');
    p.textContent = 'Notice how little you had to scroll? Tap any item above to test editing a misclick, or reset to try again.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'done-cta';
    btn.textContent = 'Reset Demo & Try Again';
    btn.addEventListener('click', onReset);
    box.appendChild(h3);
    box.appendChild(p);
    box.appendChild(btn);
    return box;
  }

  /* ================= OPTION A: AUTO TUCK ROWS ================= */
  function renderOptionA(root) {
    const st = demoState.a;
    root.appendChild(createProgressHeader(st.picks));

    const stack = document.createElement('div');
    stack.className = 'card-stack';

    const handlePick = function (itemId, choiceId) {
      st.picks[itemId] = choiceId;
      st.foldingId = itemId;
      render();
      window.setTimeout(function () {
        st.foldingId = null;
        if (st.editingId === itemId) st.editingId = null;
        render();
      }, 270);
    };

    SAMPLE_ITEMS.forEach(function (item, idx) {
      const pick = st.picks[item.id];
      const isExpanded = !pick || st.editingId === item.id || st.foldingId === item.id;
      if (isExpanded) {
        stack.appendChild(
          createExpandedCard(item, idx, pick, st.foldingId === item.id, handlePick, st.editingId === item.id ? 'Editing Selection' : '')
        );
      } else {
        stack.appendChild(
          createCollapsedRow(item, pick, function (id) {
            st.editingId = id;
            render();
          })
        );
      }
    });

    root.appendChild(stack);

    if (Object.keys(st.picks).length === SAMPLE_ITEMS.length && !st.editingId && !st.foldingId) {
      root.appendChild(createAllDoneBox(resetActive));
    }
  }

  /* ================= OPTION B: ZERO SCROLL FOCUS ================= */
  function renderOptionB(root) {
    const st = demoState.b;
    root.appendChild(createProgressHeader(st.picks));

    const doneItems = SAMPLE_ITEMS.filter(function (i) {
      return Boolean(st.picks[i.id]);
    });

    // Collapsible Completed Bar at top
    if (doneItems.length > 0) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'drawer-toggle';

      const label = document.createElement('span');
      label.textContent = (st.drawerOpen ? 'Hide' : 'Review / Edit') + ' Completed (' + doneItems.length + ')';

      const thumbs = document.createElement('span');
      thumbs.className = 'drawer-thumbs';
      doneItems.slice(-4).forEach(function (it) {
        const t = document.createElement('img');
        t.className = 'tiny-dot-thumb ' + st.picks[it.id];
        t.src = it.img;
        t.alt = '';
        thumbs.appendChild(t);
      });

      toggle.appendChild(label);
      toggle.appendChild(thumbs);
      toggle.addEventListener('click', function () {
        st.drawerOpen = !st.drawerOpen;
        render();
      });
      root.appendChild(toggle);

      if (st.drawerOpen) {
        const dList = document.createElement('div');
        dList.className = 'drawer-list';
        doneItems.forEach(function (it) {
          dList.appendChild(
            createCollapsedRow(it, st.picks[it.id], function (id) {
              st.editingId = id;
              st.drawerOpen = false;
              render();
            })
          );
        });
        root.appendChild(dList);
      }
    }

    // Instant Undo Strip for last tapped item
    if (st.lastAction) {
      const lastItem = SAMPLE_ITEMS.find(function (i) {
        return i.id === st.lastAction.itemId;
      });
      const ch = getChoiceObj(st.lastAction.choiceId);
      if (lastItem && ch) {
        const toast = document.createElement('div');
        toast.className = 'undo-toast';
        const txt = document.createElement('span');
        txt.textContent = 'Marked "' + lastItem.name + '" as ' + ch.pill;
        const ubtn = document.createElement('button');
        ubtn.type = 'button';
        ubtn.className = 'undo-btn';
        ubtn.textContent = 'Undo / Edit';
        ubtn.addEventListener('click', function () {
          st.editingId = lastItem.id;
          st.lastAction = null;
          render();
        });
        toast.appendChild(txt);
        toast.appendChild(ubtn);
        root.appendChild(toast);
      }
    }

    // Determine single active card to display
    let targetItem = null;
    if (st.editingId) {
      targetItem = SAMPLE_ITEMS.find(function (i) {
        return i.id === st.editingId;
      });
    } else if (st.foldingId) {
      targetItem = SAMPLE_ITEMS.find(function (i) {
        return i.id === st.foldingId;
      });
    } else {
      targetItem = SAMPLE_ITEMS.find(function (i) {
        return !st.picks[i.id];
      });
    }

    if (targetItem) {
      const idx = SAMPLE_ITEMS.indexOf(targetItem);
      const handlePick = function (itemId, choiceId) {
        st.picks[itemId] = choiceId;
        st.foldingId = itemId;
        st.lastAction = { itemId: itemId, choiceId: choiceId };
        render();
        window.setTimeout(function () {
          st.foldingId = null;
          if (st.editingId === itemId) st.editingId = null;
          render();
        }, 280);
      };
      const badge = st.editingId ? 'Editing Previous Item' : 'Up Next · Zero Scrolling Needed';
      root.appendChild(createExpandedCard(targetItem, idx, st.picks[targetItem.id], st.foldingId === targetItem.id, handlePick, badge));
    } else {
      root.appendChild(createAllDoneBox(resetActive));
    }
  }

  /* ================= OPTION C: COMPACT PHOTO SHELF ================= */
  function renderOptionC(root) {
    const st = demoState.c;
    root.appendChild(createProgressHeader(st.picks));

    const completedItems = SAMPLE_ITEMS.filter(function (i) {
      return Boolean(st.picks[i.id]) && st.editingId !== i.id && st.foldingId !== i.id;
    });

    if (completedItems.length > 0) {
      const shelf = document.createElement('div');
      shelf.className = 'shelf-box';

      const head = document.createElement('div');
      head.className = 'shelf-head';
      head.textContent = 'Done (' + completedItems.length + ') · Tap any tile to change';
      shelf.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'shelf-grid';

      completedItems.forEach(function (it) {
        const pickId = st.picks[it.id];
        const ch = getChoiceObj(pickId);
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'shelf-tile choice-' + pickId;

        const img = document.createElement('img');
        img.className = 'shelf-tile-img';
        img.src = it.img;
        img.alt = it.name;

        const tcopy = document.createElement('span');
        tcopy.className = 'shelf-tile-text';
        const tname = document.createElement('span');
        tname.className = 'shelf-tile-name';
        tname.textContent = it.name;
        const ttag = document.createElement('span');
        ttag.className = 'shelf-tile-tag ' + pickId;
        ttag.textContent = (ch ? ch.pill : pickId) + ' · Tap to edit';

        tcopy.appendChild(tname);
        tcopy.appendChild(ttag);
        tile.appendChild(img);
        tile.appendChild(tcopy);

        tile.addEventListener('click', function () {
          st.editingId = it.id;
          render();
        });
        grid.appendChild(tile);
      });

      shelf.appendChild(grid);
      root.appendChild(shelf);
    }

    const openItems = SAMPLE_ITEMS.filter(function (i) {
      return !st.picks[i.id] || st.editingId === i.id || st.foldingId === i.id;
    });

    if (openItems.length > 0) {
      const stack = document.createElement('div');
      stack.className = 'card-stack';

      const handlePick = function (itemId, choiceId) {
        st.picks[itemId] = choiceId;
        st.foldingId = itemId;
        render();
        window.setTimeout(function () {
          st.foldingId = null;
          if (st.editingId === itemId) st.editingId = null;
          render();
        }, 270);
      };

      openItems.forEach(function (it) {
        const idx = SAMPLE_ITEMS.indexOf(it);
        const badge = st.editingId === it.id ? 'Editing From Shelf' : '';
        stack.appendChild(createExpandedCard(it, idx, st.picks[it.id], st.foldingId === it.id, handlePick, badge));
      });
      root.appendChild(stack);
    } else {
      root.appendChild(createAllDoneBox(resetActive));
    }
  }

  function resetActive() {
    demoState[activeOpt] = { picks: {}, editingId: null, drawerOpen: false, lastAction: null, foldingId: null };
    render();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function render() {
    const callout = document.getElementById('opt-callout');
    if (callout) {
      callout.textContent = CALLOUTS[activeOpt];
    }

    document.querySelectorAll('.opt-tab').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.dataset.opt === activeOpt ? 'true' : 'false');
    });

    const root = document.getElementById('preview-root');
    if (!root) return;
    root.textContent = '';

    if (activeOpt === 'a') renderOptionA(root);
    else if (activeOpt === 'b') renderOptionB(root);
    else renderOptionC(root);
  }

  function init() {
    document.querySelectorAll('.opt-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeOpt = tab.dataset.opt || 'a';
        render();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
    });

    const xlBtn = document.getElementById('toggle-xl-btn');
    if (xlBtn) {
      xlBtn.addEventListener('click', function () {
        dadXl = !dadXl;
        if (dadXl) document.documentElement.setAttribute('data-dad-xl', 'true');
        else document.documentElement.removeAttribute('data-dad-xl');
        xlBtn.setAttribute('aria-pressed', dadXl ? 'true' : 'false');
        xlBtn.textContent = dadXl ? 'Dad XL Text: On' : 'Dad XL Text: Off';
      });
    }

    const resetBtn = document.getElementById('reset-demo-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetActive);
    }

    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
