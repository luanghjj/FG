/* ==========================================================================
   AzubiHub · Study Overlay Controller
   - ?embed=1 clean Split-View reader + text selection clipper
   - Quick Note Drawer (AzubiNotes side-by-side inside any Thema)
   - Direct Lesson Annotate Overlay (Pen & Highlighter saved per user + topic)
   ========================================================================== */
(function (w) {
  'use strict';

  const IS_EMBED = new URLSearchParams(w.location.search || '').get('embed') === '1';
  if (IS_EMBED) {
    // Allow text selection inside AzubiNotes Split-View ONLY (still keeps external copy protected outside)
    document.addEventListener('selectstart', function (e) { e.stopImmediatePropagation(); }, true);
    document.addEventListener('DOMContentLoaded', function () {
      document.body.classList.add('is-hub-embed');
    });
  }

  function isVi() {
    return !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
  }
  function L(de, vi) { return isVi() ? vi : de; }

  const IC = {
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    hl: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/></svg>',
    eraser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/></svg>',
    undo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></svg>',
    split: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    sticky: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15.5 3H5a2 2 0 0 0-2 2v14c0 1.1.9 2 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/><line x1="7" y1="10" x2="12" y2="10"/><line x1="7" y1="14" x2="16" y2="14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/></svg>'
  };

  /* ===== 1. Selection Clipper inside ?embed=1 Split-View ===== */
  function initEmbedClipper() {
    if (!IS_EMBED || w.parent === w) return;
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = 'so-clip-pill';
    pill.innerHTML = IC.pen + '<span>' + L('In AzubiNotes', 'Gửi sang Note') + '</span>' + IC.arrow;
    document.body.appendChild(pill);

    let lastTxt = '';
    function checkSel() {
      const sel = w.getSelection && w.getSelection();
      const txt = sel ? String(sel.toString() || '').trim() : '';
      if (txt.length >= 2 && sel.rangeCount) {
        lastTxt = txt;
        const rect = sel.getRangeAt(0).getBoundingClientRect();
        pill.style.left = Math.max(10, Math.min(w.innerWidth - 150, rect.left + rect.width / 2 - 64)) + 'px';
        pill.style.top = Math.max(10, rect.top - 42) + 'px';
        pill.classList.add('is-show');
      } else {
        pill.classList.remove('is-show');
      }
    }
    document.addEventListener('mouseup', function () { setTimeout(checkSel, 20); });
    document.addEventListener('touchend', function () { setTimeout(checkSel, 80); });
    document.addEventListener('selectionchange', function () { setTimeout(checkSel, 40); });

    // Also allow double-click on any paragraph, formula, note, list item to clip immediately
    document.addEventListener('dblclick', function (e) {
      const blk = e.target && e.target.closest('p, li, .formula, .merke, .hinweis, .note, .rule-box, td');
      if (!blk) return;
      const txt = (blk.textContent || '').trim();
      if (txt.length < 2) return;
      lastTxt = txt.slice(0, 420);
      const r = blk.getBoundingClientRect();
      pill.style.left = Math.max(10, Math.min(w.innerWidth - 150, r.left + r.width / 2 - 64)) + 'px';
      pill.style.top = Math.max(10, r.top - 36) + 'px';
      pill.classList.add('is-show');
    });

    pill.addEventListener('click', function () {
      if (!lastTxt) return;
      try {
        w.parent.postMessage({ type: 'azubi:clip', text: lastTxt }, w.location.origin);
      } catch (_) {}
      pill.classList.remove('is-show');
      if (w.getSelection) w.getSelection().removeAllRanges();
    });
  }

  /* ===== 2. Detect Active Lesson Context (works on EVERY learning view except Home) ===== */
  function getActiveLessonContext() {
    const activeView = document.querySelector('.view.active:not(#v-home)');
    if (!activeView) return null;

    let bodyEl = null;
    if (activeView.id === 'v-bfk1-theme') bodyEl = document.getElementById('bfk1ThemeBody') || activeView;
    else if (activeView.id === 'v-fach-theme') bodyEl = document.getElementById('fachThemeBody') || activeView;
    else bodyEl = activeView;

    const hash = (w.location.hash || ('#/' + activeView.id)).trim();
    const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    let fach = 'AzubiHub';
    if (hash.includes('/bfk/1') || hash.includes('bfk1')) fach = 'BfK-1';
    else if (hash.includes('/bfk/2') || hash.includes('bfk2') || activeView.id === 'v-fleisch' || activeView.id === 'v-kueche') fach = 'BfK-2';
    else if (hash.includes('wiko')) fach = 'WiKO';
    else if (hash.includes('/gk') || activeView.id === 'v-gk-uebung') fach = 'GK';
    else if (activeView.id === 'v-abschluss' || hash.includes('abschluss')) fach = 'Abschluss';
    else if (activeView.id === 'v-zwischen' || hash.includes('zwischen')) fach = 'Zwischen';
    else if (parts[0] === 'fach' && parts[1]) fach = parts[1].toUpperCase();
    else if (parts[0]) fach = parts[0].toUpperCase();

    const hEl = bodyEl.querySelector('h1, h2') || activeView.querySelector('h1, h2');
    const title = hEl ? (hEl.textContent || '').trim().slice(0, 60) : (parts.slice(-1)[0] || activeView.id);
    const topic = parts.slice(-1)[0] || activeView.id;
    return { bodyEl: bodyEl, hash: hash, fach: fach, topic: topic, title: title };
  }

  /* ===== 3. Lesson Annotate Overlay (Persistent per User + Topic) ===== */
  const annot = {
    active: false,
    hidden: false,
    tool: 'highlighter', // 'highlighter' | 'pen' | 'eraser'
    color: '#FACC15',
    strokes: [],
    undoStack: [],
    redoStack: [],
    current: null,
    canvas: null,
    host: null,
    storageKey: ''
  };

  function cloneStrokes(arr) {
    try { return JSON.parse(JSON.stringify(arr || [])); } catch (_) { return []; }
  }

  function pushAnnotUndo() {
    annot.undoStack.push(cloneStrokes(annot.strokes));
    if (annot.undoStack.length > 40) annot.undoStack.shift();
    annot.redoStack = [];
    syncAnnotHistoryBtns();
  }

  function syncAnnotHistoryBtns() {
    const u = document.getElementById('soAnnotUndo');
    const r = document.getElementById('soAnnotRedo');
    const c = document.getElementById('soAnnotClear');
    if (u) u.disabled = annot.undoStack.length === 0 && annot.strokes.length === 0;
    if (r) r.disabled = annot.redoStack.length === 0;
    if (c) c.disabled = annot.strokes.length === 0;
  }

  function eraseStrokesNear(p) {
    const rad = 24;
    const rad2 = rad * rad;
    const before = annot.strokes.length;
    annot.strokes = annot.strokes.filter(function (st) {
      if (!st || !st.pts || !st.pts.length) return false;
      for (let i = 0; i < st.pts.length; i++) {
        const dx = st.pts[i][0] - p[0];
        const dy = st.pts[i][1] - p[1];
        if (dx * dx + dy * dy <= rad2) return false;
      }
      return true;
    });
    return annot.strokes.length !== before;
  }

  function annotKey(hash) {
    const pl = (localStorage.getItem('learn_player_name') || 'guest').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    const slug = String(hash || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    return 'azubi_annot_v1_' + pl + '_' + slug;
  }

  function saveAnnot() {
    if (!annot.storageKey) return;
    try { localStorage.setItem(annot.storageKey, JSON.stringify(annot.strokes)); } catch (_) {}
  }

  function loadAnnot(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function redrawAnnot() {
    if (!annot.canvas) return;
    const ctx = annot.canvas.getContext('2d');
    ctx.clearRect(0, 0, annot.canvas.width, annot.canvas.height);
    annot.strokes.forEach(function (st) {
      if (!st.pts || st.pts.length < 2) return;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (st.tool === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 22;
      } else if (st.tool === 'highlighter') {
        ctx.globalAlpha = 0.34;
        ctx.strokeStyle = st.color || '#FACC15';
        ctx.lineWidth = 18;
      } else {
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = st.color || '#2563EB';
        ctx.lineWidth = 3;
      }
      ctx.beginPath();
      ctx.moveTo(st.pts[0][0], st.pts[0][1]);
      for (let i = 1; i < st.pts.length; i++) ctx.lineTo(st.pts[i][0], st.pts[i][1]);
      ctx.stroke();
      ctx.restore();
    });
  }

  function mountAnnotCanvas(ctxInfo) {
    if (!ctxInfo || !ctxInfo.bodyEl) return;
    const host = ctxInfo.bodyEl;
    host.classList.add('so-annot-host');
    let c = host.querySelector('.so-annot-canvas');
    if (!c) {
      c = document.createElement('canvas');
      c.className = 'so-annot-canvas';
      host.appendChild(c);
      bindAnnotPointer(c);
    }
    const wPx = Math.max(host.scrollWidth, host.clientWidth, 320);
    const hPx = Math.max(host.scrollHeight, host.clientHeight, 320);
    if (c.width !== wPx || c.height !== hPx) {
      c.width = wPx;
      c.height = hPx;
    }
    c.style.width = wPx + 'px';
    c.style.height = hPx + 'px';
    annot.host = host;
    annot.canvas = c;
    const key = annotKey(ctxInfo.hash);
    if (annot.storageKey !== key) {
      annot.storageKey = key;
      annot.strokes = loadAnnot(key);
      annot.undoStack = [];
      annot.redoStack = [];
    }
    c.classList.toggle('is-drawing', annot.active);
    c.classList.toggle('is-erasing', annot.active && annot.tool === 'eraser');
    c.classList.toggle('is-hidden', annot.hidden);
    redrawAnnot();
    syncAnnotHistoryBtns();
    if (!host._soResizeObs && typeof ResizeObserver !== 'undefined') {
      host._soResizeObs = new ResizeObserver(function () {
        if (annot.host === host && annot.canvas === c) {
          const nw = Math.max(host.scrollWidth, host.clientWidth, 320);
          const nh = Math.max(host.scrollHeight, host.clientHeight, 320);
          if (c.width !== nw || c.height !== nh) {
            c.width = nw;
            c.height = nh;
            c.style.width = nw + 'px';
            c.style.height = nh + 'px';
            redrawAnnot();
          }
        }
      });
      host._soResizeObs.observe(host);
    }
  }

  function bindAnnotPointer(c) {
    let down = false;
    let erasedInDrag = false;
    function pt(e) {
      const r = c.getBoundingClientRect();
      return [Math.round((e.clientX - r.left) * (c.width / r.width)), Math.round((e.clientY - r.top) * (c.height / r.height))];
    }
    c.addEventListener('pointerdown', function (e) {
      if (!annot.active) return;
      down = true;
      erasedInDrag = false;
      try { c.setPointerCapture(e.pointerId); } catch (_) {}
      const p = pt(e);
      if (annot.tool === 'eraser') {
        const snap = cloneStrokes(annot.strokes);
        if (eraseStrokesNear(p)) {
          annot.undoStack.push(snap);
          if (annot.undoStack.length > 40) annot.undoStack.shift();
          annot.redoStack = [];
          erasedInDrag = true;
          redrawAnnot();
          syncAnnotHistoryBtns();
        }
        return;
      }
      pushAnnotUndo();
      annot.current = { tool: annot.tool, color: annot.color, pts: [p, [p[0] + 0.5, p[1] + 0.5]] };
      annot.strokes.push(annot.current);
      redrawAnnot();
      syncAnnotHistoryBtns();
    });
    c.addEventListener('pointermove', function (e) {
      if (!down) return;
      const p = pt(e);
      if (annot.tool === 'eraser') {
        const snap = !erasedInDrag ? cloneStrokes(annot.strokes) : null;
        if (eraseStrokesNear(p)) {
          if (snap) {
            annot.undoStack.push(snap);
            if (annot.undoStack.length > 40) annot.undoStack.shift();
            annot.redoStack = [];
            erasedInDrag = true;
          }
          redrawAnnot();
          syncAnnotHistoryBtns();
        }
        return;
      }
      if (!annot.current) return;
      annot.current.pts.push(p);
      redrawAnnot();
    });
    function end() {
      if (!down) return;
      down = false;
      annot.current = null;
      saveAnnot();
      syncAnnotHistoryBtns();
    }
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', end);
  }

  /* ===== 3B. Draggable & Resizable Lesson Sticky Notes (Haftnotizen) ===== */
  const STICKY_COLORS = ['#FEF08A', '#FBCFE8', '#BBF7D0', '#BFDBFE'];
  const stickyState = {
    host: null,
    storageKey: '',
    items: []
  };

  function stickyKey(hash) {
    const pl = (localStorage.getItem('learn_player_name') || 'guest').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    const slug = String(hash || '').toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
    return 'azubi_stickies_v1_' + pl + '_' + slug;
  }

  function loadStickies(key) {
    try {
      const raw = localStorage.getItem(key);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (_) { return []; }
  }

  function saveStickies() {
    if (!stickyState.storageKey) return;
    try { localStorage.setItem(stickyState.storageKey, JSON.stringify(stickyState.items)); } catch (_) {}
  }

  function renderLessonStickies(ctxInfo, focusId) {
    if (!ctxInfo || !ctxInfo.bodyEl) return;
    const host = ctxInfo.bodyEl;
    host.classList.add('so-annot-host');
    const key = stickyKey(ctxInfo.hash);
    if (stickyState.storageKey !== key || stickyState.host !== host) {
      stickyState.host = host;
      stickyState.storageKey = key;
      stickyState.items = loadStickies(key);
    }

    let layer = host.querySelector('.so-sticky-layer');
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'so-sticky-layer';
      layer.setAttribute('data-no-vocab', '1');
      host.appendChild(layer);
    }
    layer.innerHTML = '';

    stickyState.items.forEach(function (item) {
      const card = document.createElement('div');
      card.className = 'so-sticky' + (item.collapsed ? ' is-collapsed' : '');
      card.setAttribute('data-no-vocab', '1');
      card.setAttribute('data-sticky-id', item.id);
      card.style.left = (item.x || 24) + 'px';
      card.style.top = (item.y || 24) + 'px';
      card.style.width = (item.w || 220) + 'px';
      if (!item.collapsed) card.style.height = (item.h || 150) + 'px';
      card.style.background = item.color || '#FEF08A';

      const head = document.createElement('div');
      head.className = 'so-sticky__head';
      head.innerHTML = '<div class="so-sticky__dots">'
        + STICKY_COLORS.map(function (col) {
          return '<button type="button" class="so-sticky__dot' + (col === (item.color || '#FEF08A') ? ' is-active' : '') + '" data-scol="' + col + '" style="background:' + col + '" title="Farbe"></button>';
        }).join('')
        + '</div>'
        + '<div class="so-sticky__acts">'
        + '<button type="button" class="so-sticky__btn" data-smin="1" title="' + L('Einklappen', 'Thu gọn') + '">' + IC.minus + '</button>'
        + '<button type="button" class="so-sticky__btn" data-sdel="1" title="' + L('Löschen', 'Xóa') + '">' + IC.x + '</button>'
        + '</div>';

      const body = document.createElement('textarea');
      body.className = 'so-sticky__body';
      body.setAttribute('data-no-vocab', '1');
      body.placeholder = L('Notiz hier eintippen...', 'Ghi chú nhanh tại đây...');
      body.value = item.text || '';
      body.addEventListener('input', function () {
        item.text = body.value;
        saveStickies();
      });

      const resize = document.createElement('div');
      resize.className = 'so-sticky__resize';
      resize.title = L('Ziehen zum Skalieren', 'Kéo để chỉnh to nhỏ');

      // Drag by header
      head.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button')) return;
        e.preventDefault();
        e.stopPropagation();
        const sx = e.clientX, sy = e.clientY;
        const ox = item.x || 24, oy = item.y || 24;
        const maxX = Math.max(20, host.scrollWidth - (item.w || 220) - 8);
        const maxY = Math.max(20, host.scrollHeight - 48);
        function onMove(ev) {
          item.x = Math.max(6, Math.min(maxX, Math.round(ox + (ev.clientX - sx))));
          item.y = Math.max(6, Math.min(maxY, Math.round(oy + (ev.clientY - sy))));
          card.style.left = item.x + 'px';
          card.style.top = item.y + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          w.removeEventListener('pointercancel', onUp);
          saveStickies();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
        w.addEventListener('pointercancel', onUp);
      });

      // Resize by bottom-right corner
      resize.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const sx = e.clientX, sy = e.clientY;
        const ow = item.w || 220, oh = item.h || 150;
        function onMove(ev) {
          item.w = Math.max(150, Math.min(520, Math.round(ow + (ev.clientX - sx))));
          item.h = Math.max(100, Math.min(480, Math.round(oh + (ev.clientY - sy))));
          card.style.width = item.w + 'px';
          card.style.height = item.h + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          w.removeEventListener('pointercancel', onUp);
          saveStickies();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
        w.addEventListener('pointercancel', onUp);
      });

      // Color dots, collapse & delete
      head.querySelectorAll('[data-scol]').forEach(function (dot) {
        dot.addEventListener('click', function (e) {
          e.stopPropagation();
          item.color = dot.getAttribute('data-scol') || '#FEF08A';
          card.style.background = item.color;
          head.querySelectorAll('[data-scol]').forEach(function (d) { d.classList.toggle('is-active', d === dot); });
          saveStickies();
        });
      });
      head.querySelector('[data-smin]').addEventListener('click', function (e) {
        e.stopPropagation();
        item.collapsed = !item.collapsed;
        card.classList.toggle('is-collapsed', item.collapsed);
        card.style.height = item.collapsed ? '' : ((item.h || 150) + 'px');
        saveStickies();
      });
      head.querySelector('[data-sdel]').addEventListener('click', function (e) {
        e.stopPropagation();
        stickyState.items = stickyState.items.filter(function (x) { return x.id !== item.id; });
        saveStickies();
        renderLessonStickies(ctxInfo);
      });

      card.appendChild(head);
      card.appendChild(body);
      card.appendChild(resize);
      layer.appendChild(card);

      if (focusId && item.id === focusId) {
        setTimeout(function () { body.focus(); }, 30);
      }
    });
  }

  function addLessonSticky(ctxInfo) {
    if (!ctxInfo || !ctxInfo.bodyEl) return;
    const host = ctxInfo.bodyEl;
    renderLessonStickies(ctxInfo);
    const rect = host.getBoundingClientRect();
    const relY = Math.max(18, Math.round(Math.max(0, -rect.top) + 70 + (stickyState.items.length % 4) * 24));
    const relX = Math.max(16, Math.min(Math.max(20, host.clientWidth - 245), Math.round(host.clientWidth - 250 - (stickyState.items.length % 3) * 18)));
    const id = 'st_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    stickyState.items.push({
      id: id,
      x: relX,
      y: Math.min(Math.max(20, host.scrollHeight - 160), relY),
      w: 220,
      h: 150,
      color: STICKY_COLORS[stickyState.items.length % STICKY_COLORS.length],
      text: '',
      collapsed: false
    });
    saveStickies();
    renderLessonStickies(ctxInfo, id);
  }

  /* ===== 4. Build Study Dock, Quick Note Drawer & Annotate Bar ===== */
  function buildUI() {
    if (document.getElementById('studyDock')) return;

    // Floating Study Dock
    const dock = document.createElement('div');
    dock.id = 'studyDock';
    dock.className = 'so-dock';
    dock.innerHTML =
      '<button type="button" class="so-dock__btn" id="soAnnotToggle">' + IC.hl + '<span id="soAnnotLbl">' + L('Markieren', 'Highlight / Vẽ') + '</span></button>'
      + '<button type="button" class="so-dock__btn" id="soStickyAddBtn">' + IC.sticky + '<span id="soStickyLbl">' + L('Haftnotiz', 'Giấy note') + '</span></button>'
      + '<button type="button" class="so-dock__btn" id="soFehlerBtn" style="display:none">' + IC.split + '<span id="soFehlerLbl">' + L('Fehlerheft', 'Gom câu sai') + '</span></button>'
      + '<button type="button" class="so-dock__btn so-dock__btn--primary" id="soNoteOpen">' + IC.pen + '<span id="soNoteLbl">' + L('Notieren', 'Ghi chú bài này') + '</span></button>';
    document.body.appendChild(dock);

    // Quick Note Drawer
    const scrim = document.createElement('div');
    scrim.id = 'soDrawerScrim';
    scrim.className = 'so-drawer-scrim';
    document.body.appendChild(scrim);

    const drawer = document.createElement('aside');
    drawer.id = 'studyNoteDrawer';
    drawer.className = 'so-drawer';
    drawer.innerHTML =
      '<div class="so-drawer__head">'
        + '<span class="so-drawer__title" id="soDrawerTitle">AzubiNotes</span>'
        + '<div class="so-drawer__acts">'
          + '<a class="so-drawer__btn" id="soDrawerSplitLink" href="notes.html">' + IC.split + '<span id="soDrawerSplitLbl">Split-View</span></a>'
          + '<button type="button" class="so-drawer__btn" id="soDrawerClose" aria-label="Schließen">' + IC.x + '</button>'
        + '</div>'
      + '</div>'
      + '<iframe class="so-drawer__frame" id="soDrawerFrame" title="AzubiNotes" src="about:blank"></iframe>';
    document.body.appendChild(drawer);

    // Annotate Toolbar
    const redoSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13"/></svg>';
    const bar = document.createElement('div');
    bar.id = 'studyAnnotBar';
    bar.className = 'so-annot-bar';
    bar.innerHTML =
      '<button type="button" class="so-annot-btn is-active" data-atool="highlighter">' + IC.hl + '<span>Marker</span></button>'
      + '<button type="button" class="so-annot-btn" data-atool="pen">' + IC.pen + '<span>Stift</span></button>'
      + '<button type="button" class="so-annot-btn" data-atool="eraser">' + IC.eraser + '<span>' + L('Radierer', 'Tẩy nét') + '</span></button>'
      + '<span class="so-annot-sep"></span>'
      + '<button type="button" class="so-annot-dot is-active" data-acol="#FACC15" style="background:#FACC15" title="Gelb"></button>'
      + '<button type="button" class="so-annot-dot" data-acol="#2563EB" style="background:#2563EB" title="Blau"></button>'
      + '<button type="button" class="so-annot-dot" data-acol="#DC2626" style="background:#DC2626" title="Rot"></button>'
      + '<button type="button" class="so-annot-dot" data-acol="#16A34A" style="background:#16A34A" title="Grün"></button>'
      + '<span class="so-annot-sep"></span>'
      + '<button type="button" class="so-annot-btn" id="soAnnotUndo" title="Rückgängig (Ctrl+Z)">' + IC.undo + '<span>' + L('Zurück', 'Back') + '</span></button>'
      + '<button type="button" class="so-annot-btn" id="soAnnotRedo" title="Wiederholen">' + redoSvg + '</button>'
      + '<button type="button" class="so-annot-btn" id="soAnnotEye" title="Ein/Ausblenden">' + IC.eye + '</button>'
      + '<button type="button" class="so-annot-btn so-annot-btn--danger" id="soAnnotClear" title="Alle Markierungen löschen">' + IC.trash + '<span>' + L('Löschen', 'Xóa hết') + '</span></button>'
      + '<button type="button" class="so-annot-btn is-active" id="soAnnotDone">' + L('Fertig', 'Xong') + '</button>';
    document.body.appendChild(bar);

    // Bind Drawer Events
    function closeDrawer() {
      drawer.classList.remove('is-open');
      scrim.classList.remove('is-open');
    }
    scrim.addEventListener('click', closeDrawer);
    document.getElementById('soDrawerClose').addEventListener('click', closeDrawer);

    document.getElementById('soNoteOpen').addEventListener('click', function () {
      const ctx = getActiveLessonContext();
      if (!ctx) return;
      const q = new URLSearchParams({
        fach: ctx.fach,
        topic: ctx.topic,
        title: ctx.title,
        hash: ctx.hash
      });
      document.getElementById('soDrawerTitle').textContent = 'AzubiNotes · ' + ctx.title;
      document.getElementById('soDrawerSplitLink').href = 'notes.html?' + q.toString() + '&split=1';
      const frame = document.getElementById('soDrawerFrame');
      const embedUrl = 'notes.html?embed=1&' + q.toString();
      if (frame.getAttribute('data-url') !== embedUrl) {
        frame.src = embedUrl;
        frame.setAttribute('data-url', embedUrl);
      }
      scrim.classList.add('is-open');
      drawer.classList.add('is-open');
    });

    // Bind Annotate Events
    function setAnnotMode(on) {
      annot.active = !!on;
      const ctx = getActiveLessonContext();
      if (ctx) mountAnnotCanvas(ctx);
      bar.classList.toggle('is-open', annot.active);
      document.getElementById('soAnnotToggle').classList.toggle('is-active', annot.active);
    }

    document.getElementById('soAnnotToggle').addEventListener('click', function () {
      setAnnotMode(!annot.active);
    });
    document.getElementById('soStickyAddBtn').addEventListener('click', function () {
      const ctx = getActiveLessonContext();
      if (!ctx) return;
      if (annot.active) setAnnotMode(false);
      addLessonSticky(ctx);
    });
    document.getElementById('soAnnotDone').addEventListener('click', function () {
      setAnnotMode(false);
    });
    bar.querySelectorAll('[data-atool]').forEach(function (b) {
      b.addEventListener('click', function () {
        annot.tool = b.getAttribute('data-atool') || 'highlighter';
        bar.querySelectorAll('[data-atool]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-atool') === annot.tool);
        });
        if (annot.canvas) annot.canvas.classList.toggle('is-erasing', annot.active && annot.tool === 'eraser');
      });
    });
    bar.querySelectorAll('[data-acol]').forEach(function (b) {
      b.addEventListener('click', function () {
        annot.color = b.getAttribute('data-acol') || '#FACC15';
        bar.querySelectorAll('[data-acol]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-acol') === annot.color);
        });
        if (annot.tool === 'eraser') {
          annot.tool = 'highlighter';
          bar.querySelectorAll('[data-atool]').forEach(function (x) {
            x.classList.toggle('is-active', x.getAttribute('data-atool') === annot.tool);
          });
          if (annot.canvas) annot.canvas.classList.remove('is-erasing');
        }
      });
    });
    function doAnnotUndo() {
      if (annot.undoStack.length) {
        annot.redoStack.push(cloneStrokes(annot.strokes));
        annot.strokes = annot.undoStack.pop();
      } else if (annot.strokes.length) {
        annot.redoStack.push(cloneStrokes(annot.strokes));
        annot.strokes.pop();
      } else {
        return;
      }
      redrawAnnot();
      saveAnnot();
      syncAnnotHistoryBtns();
    }
    function doAnnotRedo() {
      if (!annot.redoStack.length) return;
      annot.undoStack.push(cloneStrokes(annot.strokes));
      annot.strokes = annot.redoStack.pop();
      redrawAnnot();
      saveAnnot();
      syncAnnotHistoryBtns();
    }
    document.getElementById('soAnnotUndo').addEventListener('click', doAnnotUndo);
    document.getElementById('soAnnotRedo').addEventListener('click', doAnnotRedo);
    document.getElementById('soAnnotEye').addEventListener('click', function () {
      annot.hidden = !annot.hidden;
      if (annot.canvas) annot.canvas.classList.toggle('is-hidden', annot.hidden);
      this.classList.toggle('is-active', annot.hidden);
    });
    document.getElementById('soAnnotClear').addEventListener('click', function () {
      if (!annot.strokes.length) return;
      pushAnnotUndo();
      annot.strokes = [];
      redrawAnnot();
      saveAnnot();
      syncAnnotHistoryBtns();
    });
    document.addEventListener('keydown', function (e) {
      if (!annot.active) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) doAnnotRedo();
        else doAnnotUndo();
      }
    });

    // Collect wrong quiz items into Fehlerheft in AzubiNotes
    const fehlerBtn = document.getElementById('soFehlerBtn');
    if (fehlerBtn) fehlerBtn.addEventListener('click', function () {
      const activeView = document.querySelector('.view.active');
      const collected = [];
      if (activeView) {
        activeView.querySelectorAll('.q-card, .quiz-card, .ka-q, .eq-item, .card').forEach(function (card) {
          const hasWrong = card.classList.contains('wrong') || card.classList.contains('bad')
            || !!card.querySelector('.wrong, .bad, .incorrect, .is-wrong');
          if (!hasWrong) return;
          const qTxt = (card.querySelector('h3, h4, .q-text, .q-title, p, strong') || card).textContent || '';
          const okEl = card.querySelector('.correct, .right, .ok, .is-correct');
          const okTxt = okEl ? (' -> ' + (okEl.textContent || '').trim()) : '';
          const line = (qTxt.trim().slice(0, 160) + okTxt.slice(0, 90)).trim();
          if (line && collected.length < 10) collected.push(line);
        });
      }
      if (!collected.length) {
        const ctx = getActiveLessonContext();
        collected.push((ctx ? ctx.title : 'Quiz') + ' — ' + L('Schwierige Fragen zum Wiederholen', 'Câu khó cần ôn lại'));
      }
      try { localStorage.setItem('azubi_fehler_queue', JSON.stringify(collected)); } catch (_) {}
      w.location.href = 'notes.html?fehler=1';
    });

    // Smart Home Dashboard Reminder Card (Berichtsheft KW + Recent AzubiNotes)
    async function renderHomeStrip() {
      if (IS_EMBED) return;
      const home = document.getElementById('v-home');
      if (!home) return;
      let strip = document.getElementById('soHomeStrip');
      if (!strip) {
        strip = document.createElement('div');
        strip.id = 'soHomeStrip';
        strip.className = 'so-home-strip';
        const hero = home.querySelector('.hero');
        if (hero && hero.nextSibling) home.insertBefore(strip, hero.nextSibling);
        else home.insertBefore(strip, home.firstChild);
      }
      // 1. Berichtsheft current KW status
      const now = new Date();
      const dNum = now.getDay() || 7;
      const tmp = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + 4 - dNum));
      const yStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
      const kw = Math.ceil((((tmp - yStart) / 86400000) + 1) / 7);
      const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (dNum - 1));
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const monIso = mon.getFullYear() + '-' + pad(mon.getMonth() + 1) + '-' + pad(mon.getDate());

      let bhSub = L('Noch kein Eintrag diese Woche', 'Chưa ghi tuần này');
      try {
        const raw = localStorage.getItem('azubi_ihk_berichtsheft_v2');
        if (raw) {
          const bh = JSON.parse(raw);
          const wk = bh && bh.weeks && bh.weeks[monIso];
          if (wk) {
            let mins = 0;
            (wk.days || []).forEach(function (d) {
              (d.entries || []).forEach(function (en) { mins += (Number(en.hours) || 0) * 60 + (Number(en.mins) || 0); });
            });
            const hrsStr = Math.floor(mins / 60) + 'h ' + (mins % 60) + 'm';
            bhSub = (wk.status ? (wk.status.charAt(0).toUpperCase() + wk.status.slice(1)) : 'Entwurf') + ' · ' + hrsStr;
          }
        }
      } catch (_) {}

      // 2. Latest AzubiNotes notebook
      let noteTitle = L('Neues Notizbuch starten', 'Bắt đầu cuốn sổ mới');
      let noteSub = 'AzubiNotes · GoodNotes';
      try {
        if (w.indexedDB) {
          const pl = (localStorage.getItem('learn_player_name') || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
          const keys = ['azubinotes_state_v2::' + (pl || 'guest'), 'azubinotes_state_v2::guest', 'azubinotes_state_v2'];
          const books = await new Promise(function (resolve) {
            const rq = w.indexedDB.open('AzubiNotesDB', 1);
            rq.onerror = function () { resolve([]); };
            rq.onsuccess = function () {
              try {
                const db = rq.result;
                if (!db.objectStoreNames.contains('appState')) { resolve([]); return; }
                const store = db.transaction('appState', 'readonly').objectStore('appState');
                let i = 0;
                function nextKey() {
                  if (i >= keys.length) { resolve([]); return; }
                  const g = store.get(keys[i++]);
                  g.onsuccess = function () {
                    if (g.result && g.result.notebooks && g.result.notebooks.length) resolve(g.result.notebooks);
                    else nextKey();
                  };
                  g.onerror = nextKey;
                }
                nextKey();
              } catch (_) { resolve([]); }
            };
          });
          if (books.length) {
            const latest = books.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })[0];
            noteTitle = latest.title || noteTitle;
            noteSub = ((latest.pages && latest.pages.length) || 1) + ' ' + L('Seiten', 'trang');
          }
        }
      } catch (_) {}

      const calIco = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>';
      strip.innerHTML =
        '<a class="so-home-card" href="berichtsheft.html">'
          + '<div class="so-home-card__left"><span class="so-home-card__ico">' + calIco + '</span><div style="min-width:0"><b>Berichtsheft · KW ' + kw + '</b><small>' + bhSub + '</small></div></div>'
          + '<span class="so-home-card__go">' + L('Weiter →', 'Viết tiếp →') + '</span>'
        + '</a>'
        + '<a class="so-home-card" href="notes.html">'
          + '<div class="so-home-card__left"><span class="so-home-card__ico">' + IC.pen + '</span><div style="min-width:0"><b>' + noteTitle.replace(/</g, '&lt;') + '</b><small>' + noteSub + '</small></div></div>'
          + '<span class="so-home-card__go">' + L('Öffnen →', 'Mở sổ →') + '</span>'
        + '</a>';
    }

    // Sync Dock visibility & saved annotations on route change
    function syncOverlay() {
      const ctx = getActiveLessonContext();
      dock.classList.toggle('is-show', !!ctx);
      if (fehlerBtn) {
        const activeView = document.querySelector('.view.active');
        const isQuizView = !!(activeView && /quiz|exam|uebung|on-thi/i.test(activeView.id || ''));
        fehlerBtn.style.display = isQuizView ? '' : 'none';
      }
      if (ctx) {
        setTimeout(function () {
          mountAnnotCanvas(ctx);
          renderLessonStickies(ctx);
        }, 120);
      } else {
        setAnnotMode(false);
        renderHomeStrip();
      }
    }

    w.addEventListener('hashchange', syncOverlay);
    w.addEventListener('azubi:langchange', function () {
      const aL = document.getElementById('soAnnotLbl');
      const sL = document.getElementById('soStickyLbl');
      const nL = document.getElementById('soNoteLbl');
      const fL = document.getElementById('soFehlerLbl');
      const dL = document.getElementById('soAnnotDone');
      if (aL) aL.textContent = L('Markieren', 'Highlight / Vẽ');
      if (sL) sL.textContent = L('Haftnotiz', 'Giấy note');
      if (nL) nL.textContent = L('Notieren', 'Ghi chú bài này');
      if (fL) fL.textContent = L('Fehlerheft', 'Gom câu sai');
      if (dL) dL.textContent = L('Fertig', 'Xong');
      renderHomeStrip();
    });

    // Observe ALL .view elements so dock appears immediately on any page switch
    const mo = new MutationObserver(syncOverlay);
    document.querySelectorAll('.view').forEach(function (el) {
      mo.observe(el, { attributes: true, attributeFilter: ['class'] });
    });
    setTimeout(syncOverlay, 300);
  }

  document.addEventListener('DOMContentLoaded', function () {
    initEmbedClipper();
    buildUI();
  });

})(window);
