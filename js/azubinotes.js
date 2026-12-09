/* ==========================================================================
   AzubiNotes · AzubiNotes Study Notebook Engine for AzubiHub
   Pure Vanilla JS · IndexedDB + Canvas + TextBox + Quick Translate + Calc
   ========================================================================== */
(function (w) {
  'use strict';

  const DB_NAME = 'AzubiNotesDB';
  const DB_VER = 1;
  const STORE_NAME = 'appState';
  /* Base key. Real entries are namespaced per nickname: <BASE_KEY>::<slug>. */
  const STATE_KEY = 'azubinotes_state_v2';
  /* Unscoped bucket written by older builds — adopted once, by the first account. */
  const LEGACY_KEY = STATE_KEY;
  const CLAIM_KEY = STATE_KEY + '::claim';
  const PLAYER_LS_KEY = 'learn_player_name';
  const GUEST_SCOPE = 'guest';
  let PAGE_W = 794;
  let PAGE_H = 1123;

  function syncPageDimsForBook(book) {
    if (book && book.kind === 'whiteboard') {
      PAGE_W = 1400;
      PAGE_H = 880;
    } else if (book && book.orientation === 'landscape') {
      PAGE_W = 1123;
      PAGE_H = 794;
    } else {
      PAGE_W = 794;
      PAGE_H = 1123;
    }
    const wrap = document.getElementById('anPageWrap');
    if (wrap) {
      wrap.style.width = PAGE_W + 'px';
      wrap.style.height = PAGE_H + 'px';
    }
  }

  /* ===== Monochrome Inline Feather SVGs (strictly currentColor) ===== */
  function svg(paths, size) {
    const s = size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + s + '>' + paths + '</svg>';
  }

  const IC = {
    book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
    trash: svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    back: svg('<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>'),
    pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    file: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>'),
    move: svg('<polyline points="5 9 2 12 5 15"/><polyline points="9 5 12 2 15 5"/><polyline points="15 19 12 22 9 19"/><polyline points="19 9 22 12 19 15"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="12" y1="2" x2="12" y2="22"/>'),
    x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    calendar: svg('<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>'),
    layers: svg('<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>'),
    scale: svg('<path d="M12 3.5v17"/><path d="M6 6.5h12"/><path d="M6 6.5 3 13.5h6z"/><path d="M18 6.5 15 13.5h6z"/><path d="M8.5 20.5h7"/>'),
    globe: svg('<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
    award: svg('<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>'),
    shield: svg('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>')
  };

  /* ===== Clean Default Years (no pre-filled Fächer — user adds their own) ===== */
  function defaultState() {
    return {
      years: [
        { id: 'y1', name: '1. Lehrjahr', subtitle: '1. Ausbildungsjahr', faecher: [] },
        { id: 'y2', name: '2. Lehrjahr', subtitle: '2. Ausbildungsjahr', faecher: [] },
        { id: 'y3', name: '3. Lehrjahr', subtitle: '3. Ausbildungsjahr', faecher: [] }
      ],
      notebooks: []
    };
  }

  /* ===== Built-in Offline Quick Dictionary (DE <-> VI) ===== */
  const OFFLINE_DICT = [
    ['Warenannahme', 'Tiếp nhận hàng hóa'],
    ['Wareneinsatz', 'Chi phí nguyên vật liệu'],
    ['Mindesthaltbarkeitsdatum', 'Hạn sử dụng tối thiểu (MHD - best before)'],
    ['Verbrauchsdatum', 'Hạn dùng bắt buộc (quá hạn phải hủy)'],
    ['Kreuzkontamination', 'Lây nhiễm chéo vi khuẩn'],
    ['Lieferschein', 'Phiếu giao hàng'],
    ['Mängelrüge', 'Biên bản khiếu nại hàng lỗi'],
    ['Inventur', 'Kiểm kê kho hàng'],
    ['Kühlkette', 'Chuỗi bảo quản lạnh'],
    ['Mise en place', 'Công tác chuẩn bị trước giờ phục vụ'],
    ['Eindecken', 'Bày bàn ăn / set up bàn tiệc'],
    ['Gedeck', 'Bộ đồ ăn bày sẵn cho 1 khách'],
    ['Platzteller', 'Đĩa lót trang trí (show plate)'],
    ['Brotteller', 'Đĩa bánh mì (đặt bên trái)'],
    ['Richtglas', 'Ly chuẩn (ly nước, đặt trên mũi dao chính)'],
    ['Molton', 'Tấm lót bàn nỉ dưới khăn trải bàn'],
    ['Gueridon', 'Bàn phụ phục vụ cạnh bàn khách'],
    ['Reklamation', 'Khiếu nại / phàn nàn của khách'],
    ['Umsatzsteuer', 'Thuế giá trị gia tăng (VAT 7% / 19%)'],
    ['Mehrwertsteuer', 'Thuế GTGT (MwSt)'],
    ['Brutto', 'Giá tổng đã bao gồm thuế'],
    ['Netto', 'Giá chưa bao gồm thuế'],
    ['Rabatt', 'Chiết khấu / giảm giá'],
    ['Skonto', 'Chiết khấu thanh toán sớm'],
    ['Kalkulation', 'Tính toán giá thành / định giá bán'],
    ['Trinkgeld', 'Tiền boa (miễn thuế cho nhân viên)'],
    ['Bewirtungsvertrag', 'Hợp đồng phục vụ ăn uống'],
    ['Belegausgabepflicht', 'Nghĩa vụ xuất hóa đơn thanh toán'],
    ['Zechprellerei', 'Ăn quỵt không trả tiền'],
    ['Allergene', 'Các chất gây dị ứng (14 nhóm theo LMIV)'],
    ['Reinigung', 'Vệ sinh / làm sạch bụi bẩn'],
    ['Desinfektion', 'Khử trùng / diệt khuẩn'],
    ['Grundreinigung', 'Tổng vệ sinh định kỳ chuyên sâu'],
    ['Fettabscheider', 'Bể tách dầu mỡ nhà bếp'],
    ['Brandschutz', 'Phòng cháy chữa cháy'],
    ['Fluchtweg', 'Lối thoát hiểm'],
    ['Arbeitssicherheit', 'An toàn lao động'],
    ['Schmoren', 'Hầm / om (nhiệt ẩm lâu, nhiều mô liên kết)'],
    ['Kurzbraten', 'Áp chảo / chiên nhanh (ít mô liên kết)'],
    ['Pochieren', 'Chần / luộc liu riu dưới điểm sôi'],
    ['Dünsten', 'Hấp / om ít nước đậy nắp'],
    ['Bindegewebe', 'Mô liên kết (chứa Collagen & Elastin)'],
    ['Muskelgewebe', 'Mô cơ'],
    ['Nährwert', 'Giá trị dinh dưỡng (kJ / kcal)'],
    ['Eiweiß', 'Chất đạm (Protein - 17 kJ/g)'],
    ['Kohlenhydrate', 'Tinh bột / đường (17 kJ/g)'],
    ['Fett', 'Chất béo (37 kJ/g)'],
    ['Eiercode', 'Mã in trên vỏ trứng (0 Bio, 1 Freiland, 2 Boden, 3 Käfig)'],
    ['Ausbildungsvertrag', 'Hợp đồng đào tạo nghề'],
    ['Probezeit', 'Thời gian thử việc (1–4 tháng)'],
    ['Kündigung', 'Chấm dứt hợp đồng / nghỉ việc'],
    ['Gewaltenteilung', 'Phân chia quyền lực (Lập pháp, Hành pháp, Tư pháp)'],
    ['Grundgesetz', 'Hiến pháp CHLB Đức'],
    ['Inhaltsangabe', 'Bài tóm tắt nội dung văn bản'],
    ['Zwischenprüfung', 'Kỳ thi giữa khóa'],
    ['Abschlussprüfung', 'Kỳ thi tốt nghiệp nghề']
  ];

  /* ===== Per-account scoping ===== */
  function rawPlayer() {
    try {
      if (w.LearnDB && typeof w.LearnDB.getPlayer === 'function') {
        const p = w.LearnDB.getPlayer();
        if (p) return String(p);
      }
    } catch (_) {}
    try { return localStorage.getItem(PLAYER_LS_KEY) || ''; } catch (_) { return ''; }
  }
  function slugPlayer(name) {
    return String(name || '').trim().toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
  }
  /* Entry key for the nickname currently signed in, e.g. azubinotes_state_v2::linh */
  function stateKey(playerName) {
    const s = slugPlayer(playerName === undefined ? rawPlayer() : playerName);
    return STATE_KEY + '::' + (s || GUEST_SCOPE);
  }

  /* ===== Storage Layer (IndexedDB with localStorage fallback) ===== */
  function openDB() {
    return new Promise(function (resolve, reject) {
      if (!w.indexedDB) { reject(new Error('No IDB')); return; }
      const req = w.indexedDB.open(DB_NAME, DB_VER);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  function isState(v) { return !!(v && Array.isArray(v.years)); }

  async function readBlob(key) {
    try {
      const db = await openDB();
      const val = await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error); };
      });
      if (isState(val)) return val;
    } catch (_) {}
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (isState(parsed)) return parsed;
      }
    } catch (_e) {}
    return null;
  }

  async function writeBlob(key, val) {
    try {
      const db = await openDB();
      await new Promise(function (resolve, reject) {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(val, key);
        tx.oncomplete = resolve;
        tx.onerror = function () { reject(tx.error); };
      });
      return true;
    } catch (_) {
      try { localStorage.setItem(key, JSON.stringify(val)); return true; }
      catch (_e) { return false; }
    }
  }

  function claimOwner() {
    try { return localStorage.getItem(CLAIM_KEY) || ''; } catch (_) { return ''; }
  }
  function setClaimOwner(key) {
    try { localStorage.setItem(CLAIM_KEY, key); } catch (_) {}
  }

  /* Older builds stored one global notebook. The first nickname to sign in adopts
     it so existing notes are not lost; a marker keeps other nicknames from
     inheriting it. A signed-out visitor never adopts — the notebook stays waiting
     for the next real account. */
  async function adoptLegacy(targetKey) {
    if (!rawPlayer() || claimOwner()) return null;
    const old = await readBlob(LEGACY_KEY);
    if (!isState(old)) return null;
    await writeBlob(targetKey, old);
    setClaimOwner(targetKey);
    return old;
  }

  /* Resolved once at boot; every read/write goes to the signed-in nickname's bucket. */
  let scopeKey = null;

  async function loadState() {
    if (!scopeKey) scopeKey = stateKey();
    const key = scopeKey;
    const own = await readBlob(key);
    if (own) return own;
    if (rawPlayer() && key !== LEGACY_KEY) {
      const adopted = await adoptLegacy(key);
      if (adopted) return adopted;
      if (!claimOwner()) setClaimOwner(key);
    }
    return defaultState();
  }

  let _saveTimer = null;
  function scheduleSave(immediate) {
    setSaveLabel('Speichern...');
    clearTimeout(_saveTimer);
    if (immediate) {
      persistState();
    } else {
      _saveTimer = setTimeout(persistState, 420);
    }
    try { w.dispatchEvent(new CustomEvent('azubinotes:saved', { detail: { bookId: activeBookId } })); } catch (_) {}
  }

  let _cloudNotesTimer = null;
  async function persistState() {
    if (!scopeKey) scopeKey = stateKey();
    const ok = await writeBlob(scopeKey, state);
    setSaveLabel(ok ? 'Gespeichert' : 'Speicher voll');
    if (ok && w.LearnDB && w.LearnDB.syncSaveNotes && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) {
      clearTimeout(_cloudNotesTimer);
      _cloudNotesTimer = setTimeout(function () {
        w.LearnDB.syncSaveNotes(w.LearnDB.getPlayer(), state);
      }, 2400);
    }
  }

  async function syncNotesTwoWay(showToast) {
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    if (!w.LearnDB || !w.LearnDB.syncLoadNotes || !w.LearnDB.getPlayer) {
      if (showToast) toast(isVi ? 'Chưa kết nối Cloud' : 'Keine Cloud-Verbindung');
      return;
    }
    const pl = w.LearnDB.getPlayer();
    if (!pl) {
      if (showToast) toast(isVi ? 'Hãy đăng nhập tài khoản để đồng bộ Cloud' : 'Bitte anmelden für Cloud-Sync');
      return;
    }
    if (showToast) toast(isVi ? 'Đang đồng bộ AzubiNotes với Cloud…' : 'Synchronisiere AzubiNotes mit Cloud…');
    try {
      const cloud = await w.LearnDB.syncLoadNotes(pl);
      let mergedCount = 0;
      if (cloud && typeof cloud === 'object') {
        // Merge Fächer from cloud years
        (cloud.years || []).forEach(function (cy) {
          let ly = state.years.find(function (y) { return y.id === cy.id || y.name === cy.name; });
          if (!ly) {
            state.years.push(cy);
            mergedCount++;
          } else {
            (cy.faecher || []).forEach(function (cf) {
              if (!(ly.faecher || []).some(function (f) { return f.id === cf.id; })) {
                ly.faecher = ly.faecher || [];
                ly.faecher.push(cf);
                mergedCount++;
              }
            });
          }
        });
        // Merge Notebooks (keep newer updatedAt)
        (cloud.notebooks || []).forEach(function (cb) {
          const idx = state.notebooks.findIndex(function (b) { return b.id === cb.id; });
          if (idx < 0) {
            state.notebooks.push(cb);
            mergedCount++;
          } else if ((cb.updatedAt || 0) > (state.notebooks[idx].updatedAt || 0)) {
            state.notebooks[idx] = cb;
            mergedCount++;
          }
        });
      }
      if (mergedCount > 0) {
        await writeBlob(scopeKey || stateKey(), state);
        renderShelf();
        if (activeBookId) renderEditorPage();
      }
      await w.LearnDB.syncSaveNotes(pl, state);
      if (showToast) {
        toast(isVi
          ? ('Đã đồng bộ Cloud xong (' + state.notebooks.length + ' sổ)!')
          : ('Cloud-Sync abgeschlossen (' + state.notebooks.length + ' Hefte)!'));
      }
    } catch (_) {
      if (showToast) toast(isVi ? 'Đồng bộ Cloud tạm thời lỗi' : 'Cloud-Sync fehlgeschlagen');
    }
  }

  function setSaveLabel(txt) {
    const el = document.getElementById('anSaveStatus');
    if (el) el.textContent = txt;
  }

  /* ===== Helpers ===== */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtDate(ts) {
    try {
      const d = new Date(ts || Date.now());
      return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  let _toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('anToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  /* ===== App State ===== */
  let state = defaultState();
  let activeYearId = 'y1';
  let activeFachId = null;
  let searchQuery = '';

  /* ===== Editor State ===== */
  let activeBookId = null;
  let activePageIdx = 0;
  let tool = 'pen'; // pen | highlighter | eraser | text | shape | sticky | pan
  let penColor = '#1E293B';
  let penSize = 3.5;
  let penNib = 'fountain'; // fountain | ballpen | brush | pencil
  let penSmooth = 55;      // 0..100
  let penPressure = 65;    // 0..100
  let penOpacity = 100;    // 20..100
  let straightLine = false;
  let eraserSize = 20;
  let activeShape = 'line'; // line | arrow | rect | circle | triangle
  let stickyColor = '#FEF08A';
  let zoom = 1;
  let selectedTboxId = null;
  let selectedImgId = null;
  let textCfg = {
    font: 'ui', // ui | serif | hand | mono
    size: 18,
    bold: false,
    italic: false,
    color: '#0F172A'
  };
  let undoStack = [];
  let redoStack = [];
  let isDrawing = false;
  let currentStroke = null;
  let activePointerId = null;

  /* ===== Data Lookup ===== */
  function getYear(id) {
    return state.years.find(function (y) { return y.id === id; }) || state.years[0] || null;
  }

  function findFach(fachId) {
    for (let i = 0; i < state.years.length; i++) {
      const y = state.years[i];
      const f = (y.faecher || []).find(function (item) { return item.id === fachId; });
      if (f) return { year: y, fach: f };
    }
    return null;
  }

  function getBook(bookId) {
    return state.notebooks.find(function (b) { return b.id === bookId; }) || null;
  }

  function booksInFach(fachId) {
    return state.notebooks
      .filter(function (b) { return b.fachId === fachId; })
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }

  function booksInYear(yearObj) {
    const ids = new Set((yearObj.faecher || []).map(function (f) { return f.id; }));
    return state.notebooks.filter(function (b) { return ids.has(b.fachId); });
  }

  /* ===== Render Shelf (Years -> Fächer -> Notebooks) ===== */
  function renderShelf() {
    renderStats();
    renderYearTabs();
    if (searchQuery.trim()) {
      renderSearchResults();
    } else if (activeFachId) {
      renderFachNotebooks();
    } else {
      renderYearFaecher();
    }
  }

  function renderStats() {
    const totalFaecher = state.years.reduce(function (acc, y) { return acc + (y.faecher ? y.faecher.length : 0); }, 0);
    const totalBooks = state.notebooks.length;
    const totalPages = state.notebooks.reduce(function (acc, b) { return acc + (b.pages ? b.pages.length : 0); }, 0);
    const elF = document.getElementById('statFaecher');
    const elB = document.getElementById('statBooks');
    const elP = document.getElementById('statPages');
    if (elF) elF.textContent = String(totalFaecher);
    if (elB) elB.textContent = String(totalBooks);
    if (elP) elP.textContent = String(totalPages);
  }

  function renderYearTabs() {
    const bar = document.getElementById('anYearBar');
    if (!bar) return;
    let html = '';
    state.years.forEach(function (y) {
      const active = (y.id === activeYearId && !searchQuery.trim()) ? ' is-active' : '';
      const cnt = booksInYear(y).length;
      html += '<button type="button" class="an-year-tab' + active + '" data-year="' + esc(y.id) + '">'
        + IC.calendar
        + '<span>' + esc(y.name) + '</span>'
        + '<span class="an-count">' + cnt + '</span>'
        + '</button>';
    });
    html += '<button type="button" class="an-btn" id="anAddYearBtn">' + IC.plus + '<span>Jahr hinzufügen</span></button>';
    bar.innerHTML = html;

    bar.querySelectorAll('[data-year]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeYearId = btn.getAttribute('data-year');
        activeFachId = null;
        searchQuery = '';
        const si = document.getElementById('anSearchInput');
        if (si) si.value = '';
        renderShelf();
      });
    });
    const addY = document.getElementById('anAddYearBtn');
    if (addY) addY.addEventListener('click', openAddYearModal);
  }

  function renderYearFaecher() {
    const host = document.getElementById('anShelfContent');
    if (!host) return;
    const year = getYear(activeYearId);
    if (!year) return;

    let html = '<div class="an-sec-head">'
      + '<div><h2>' + esc(year.name) + '</h2><p>' + esc(year.subtitle || 'Fach auswählen, um Notizbücher zu öffnen') + '</p></div>'
      + '<div class="an-sec-actions">'
      + '<button type="button" class="an-btn an-btn--primary" id="anBtnAddFach">' + IC.plus + '<span>Fach hinzufügen</span></button>'
      + '</div></div>';

    html += '<div class="an-fach-grid">';
    (year.faecher || []).forEach(function (f) {
      const books = booksInFach(f.id);
      const ic = IC[f.icon] || IC.book;
      const delBtn = f.isDefault ? '' : '<button type="button" class="an-fach-card__del" data-del-fach="' + esc(f.id) + '" title="Fach löschen">' + IC.trash + '</button>';
      html += '<div class="an-fach-card" data-open-fach="' + esc(f.id) + '">'
        + delBtn
        + '<div class="an-fach-card__top">'
        + '<span class="an-fach-card__ic">' + ic + '</span>'
        + '<span class="an-fach-card__code">' + esc(f.code) + '</span>'
        + '</div>'
        + '<div class="an-fach-card__title">' + esc(f.name) + '</div>'
        + '<div class="an-fach-card__desc">' + esc(f.desc || 'Fach-Notizbücher') + '</div>'
        + '<div class="an-fach-card__foot"><span>' + books.length + (books.length === 1 ? ' Notizbuch' : ' Notizbücher') + '</span><span>Öffnen →</span></div>'
        + '</div>';
    });

    html += '<button type="button" class="an-fach-card an-fach-card--add" id="anCardAddFach">'
      + IC.plus
      + '<strong>Neues Fach erstellen</strong>'
      + '<span style="font-size:.78rem">Fach zu ' + esc(year.name) + ' hinzufügen</span>'
      + '</button>';
    html += '</div>';

    host.innerHTML = html;

    host.querySelectorAll('[data-open-fach]').forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-del-fach]')) return;
        activeFachId = card.getAttribute('data-open-fach');
        renderShelf();
      });
    });

    host.querySelectorAll('[data-del-fach]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const fid = btn.getAttribute('data-del-fach');
        if (!confirm('Dieses Fach und alle enthaltenen Notizbücher löschen?')) return;
        year.faecher = year.faecher.filter(function (f) { return f.id !== fid; });
        state.notebooks = state.notebooks.filter(function (b) { return b.fachId !== fid; });
        scheduleSave(true);
        renderShelf();
        toast('Fach gelöscht');
      });
    });

    const b1 = document.getElementById('anBtnAddFach');
    const b2 = document.getElementById('anCardAddFach');
    if (b1) b1.addEventListener('click', openAddFachModal);
    if (b2) b2.addEventListener('click', openAddFachModal);
  }

  function renderFachNotebooks() {
    const host = document.getElementById('anShelfContent');
    if (!host) return;
    const found = findFach(activeFachId);
    if (!found) {
      activeFachId = null;
      renderYearFaecher();
      return;
    }
    const year = found.year;
    const fach = found.fach;
    const books = booksInFach(fach.id);

    let html = '<div class="an-sec-head">'
      + '<div>'
      + '<button type="button" class="an-btn an-btn--ghost" id="anBackToYear" style="padding-left:0;margin-bottom:4px">' + IC.back + '<span>' + esc(year.name) + '</span></button>'
      + '<h2>' + esc(fach.code) + ' · ' + esc(fach.name) + '</h2>'
      + '<p>' + esc(fach.desc || '') + '</p>'
      + '</div>'
      + '<div class="an-sec-actions">'
      + '<button type="button" class="an-btn" id="anImportFileBook">' + IC.file + '<span>PDF / Bild importieren</span></button>'
      + '<button type="button" class="an-btn an-btn--primary" id="anNewBookBtn">' + IC.plus + '<span>Neu</span></button>'
      + '</div></div>';

    if (!books.length) {
      html += '<div class="an-empty">'
        + IC.book
        + '<strong>Noch keine Einträge in ' + esc(fach.code) + '</strong>'
        + '<p style="font-size:.84rem;max-width:440px">Klicke auf „+ Neu“, um ein Notizbuch, Whiteboard, Text-Dokument oder ein Lernkarten-Set (CSV) zu erstellen.</p>'
        + '<button type="button" class="an-btn an-btn--primary" id="anEmptyNewBook">' + IC.plus + '<span>Erstes Dokument erstellen</span></button>'
        + '</div>';
    } else {
      html += '<div class="an-book-grid">';
      books.forEach(function (b) {
        const kind = b.kind || 'notebook';
        let coverHtml = '';
        let metaText = '';
        if (kind === 'textdoc') {
          const words = String((b.docHtml || '').replace(/<[^>]+>/g, ' ')).trim().split(/\s+/).filter(Boolean).length;
          coverHtml = '<div class="an-book__cover an-book__cover--doc">'
            + '<div class="an-book__cover-paper" style="padding:10px;background:#ffffff">'
            + '<div style="font-size:.66rem;font-weight:800;color:#0f172a;margin-bottom:5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(b.title) + '</div>'
            + '<div style="height:4px;width:85%;background:#cbd5e1;border-radius:3px;margin-bottom:4px"></div>'
            + '<div style="height:4px;width:72%;background:#e2e8f0;border-radius:3px;margin-bottom:4px"></div>'
            + '<div style="height:4px;width:90%;background:#e2e8f0;border-radius:3px;margin-bottom:8px"></div>'
            + '<div style="height:4px;width:64%;background:#cbd5e1;border-radius:3px"></div>'
            + '<span class="an-kind-badge">Text-Doc</span>'
            + '</div></div>';
          metaText = 'Text-Dokument · ' + words + ' Wörter';
        } else if (kind === 'deck') {
          const cCount = (b.cards || []).length;
          const mastered = (b.cards || []).filter(function (c) { return (c.box || 0) >= 2; }).length;
          coverHtml = '<div class="an-book__cover an-book__cover--deck">'
            + '<div class="an-book__cover-paper" style="padding:10px;background:linear-gradient(135deg,#eff6ff,#f5f3ff);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">'
            + '<div style="font-size:1.3rem;font-weight:800;color:#2563eb;line-height:1">' + cCount + '</div>'
            + '<div style="font-size:.62rem;font-weight:700;color:#475569;margin-top:3px">Lernkarten</div>'
            + '<span class="an-kind-badge an-kind-badge--deck">CSV · Karten</span>'
            + '</div></div>';
          metaText = cCount + ' Karten · ' + mastered + ' gewusst';
        } else if (kind === 'lecture') {
          const segCount = (b.transcript || []).length;
          coverHtml = '<div class="an-book__cover an-book__cover--doc">'
            + '<div class="an-book__cover-paper" style="padding:10px;background:linear-gradient(145deg,#fff7ed,#fffbeb);display:flex;flex-direction:column;justify-content:center;align-items:center;text-align:center">'
            + '<svg viewBox="0 0 24 24" fill="none" stroke="#ea580c" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="width:26px;height:26px" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/></svg>'
            + '<div style="font-size:.66rem;font-weight:700;color:#9a3412;margin-top:5px">' + segCount + ' Abschnitte</div>'
            + '<span class="an-kind-badge an-kind-badge--lec">Audio · Notiz</span>'
            + '</div></div>';
          metaText = 'Audio-Notiz · ' + segCount + ' Transkript-Zeilen';
        } else if (kind === 'whiteboard') {
          const firstPg = (b.pages && b.pages[0]) ? b.pages[0] : {};
          coverHtml = '<div class="an-book__cover an-book__cover--wb">'
            + '<div class="an-book__cover-paper" style="padding:0;overflow:hidden;position:relative">'
            + whiteboardThumbSvg(firstPg.paper || 'wb-blank', firstPg.paperTheme || 'classic')
            + '<span class="an-kind-badge an-kind-badge--wb">Whiteboard</span>'
            + '</div></div>';
          metaText = 'Whiteboard · ' + esc(whiteboardLabel(firstPg.paper || 'wb-blank'));
        } else {
          const pCount = (b.pages || []).length;
          const firstPg = (b.pages && b.pages[0]) ? b.pages[0] : {};
          const firstPaper = firstPg.paper || 'lined';
          const firstTheme = firstPg.paperTheme || 'classic';
          const hasCover = b.showCover !== false && b.cover;
          coverHtml = '<div class="an-book__cover">'
            + '<div class="an-book__spine"></div>'
            + '<div class="an-book__cover-paper" style="padding:0;overflow:hidden;position:relative">'
            + (hasCover ? coverThumbSvg(b.cover, b.coverColor || '#38BDF8', b.title) : templateThumbSvg(firstPaper, firstTheme))
            + (b.roomId ? '<span class="an-kind-badge an-kind-badge--live">Live · ' + esc(b.roomId) + '</span>' : '')
            + '</div></div>';
          metaText = pCount + (pCount === 1 ? ' Seite' : ' Seiten') + ' · ' + esc(paperLabel(firstPaper));
        }
        html += '<div class="an-book" data-open-book="' + esc(b.id) + '">'
          + coverHtml
          + '<div class="an-book__body">'
          + '<div class="an-book__title">' + esc(b.title) + '</div>'
          + '<div class="an-book__meta">'
          + '<span>' + metaText + '</span>'
          + '<button type="button" class="an-book__del" data-del-book="' + esc(b.id) + '" title="Löschen">' + IC.trash + '</button>'
          + '</div>'
          + '</div></div>';
      });
      html += '</div>';
    }

    host.innerHTML = html;

    const backBtn = document.getElementById('anBackToYear');
    if (backBtn) backBtn.addEventListener('click', function () { activeFachId = null; renderShelf(); });
    const newBtn = document.getElementById('anNewBookBtn');
    if (newBtn) newBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (w.AzubiNotesStudio && w.AzubiNotesStudio.openNewMenu) {
        w.AzubiNotesStudio.openNewMenu(newBtn);
      } else {
        openNewBookModal();
      }
    });
    const emptyBtn = document.getElementById('anEmptyNewBook');
    if (emptyBtn) emptyBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      if (w.AzubiNotesStudio && w.AzubiNotesStudio.openNewMenu) {
        w.AzubiNotesStudio.openNewMenu(emptyBtn);
      } else {
        openNewBookModal();
      }
    });
    const impBtn = document.getElementById('anImportFileBook');
    if (impBtn) impBtn.addEventListener('click', function () {
      const inp = document.getElementById('anFileInputBook');
      if (inp) { inp.value = ''; inp.click(); }
    });

    host.querySelectorAll('[data-open-book]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-del-book]')) return;
        const bid = el.getAttribute('data-open-book');
        const b = getBook(bid);
        if (b && b.kind === 'textdoc' && w.AzubiNotesStudio && w.AzubiNotesStudio.openTextDoc) {
          w.AzubiNotesStudio.openTextDoc(bid);
          return;
        }
        if (b && b.kind === 'deck' && w.AzubiNotesStudio && w.AzubiNotesStudio.openDeck) {
          w.AzubiNotesStudio.openDeck(bid);
          return;
        }
        if (b && b.kind === 'lecture' && w.AzubiNotesStudio && w.AzubiNotesStudio.openLecture) {
          w.AzubiNotesStudio.openLecture(bid);
          return;
        }
        openEditor(bid);
      });
    });

    host.querySelectorAll('[data-del-book]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const bid = btn.getAttribute('data-del-book');
        if (!confirm('Dieses Notizbuch wirklich löschen?')) return;
        state.notebooks = state.notebooks.filter(function (b) { return b.id !== bid; });
        scheduleSave(true);
        renderShelf();
        toast('Notizbuch gelöscht');
      });
    });
  }

  function renderSearchResults() {
    const host = document.getElementById('anShelfContent');
    if (!host) return;
    const q = searchQuery.trim().toLowerCase();
    const matchedBooks = state.notebooks.filter(function (b) {
      const f = findFach(b.fachId);
      const hay = (b.title + ' ' + (f ? f.fach.code + ' ' + f.fach.name + ' ' + f.year.name : '')).toLowerCase();
      return hay.includes(q);
    });

    let html = '<div class="an-sec-head"><div><h2>Suchergebnisse</h2><p>' + matchedBooks.length + ' Treffer für „' + esc(searchQuery) + '“</p></div></div>';
    if (!matchedBooks.length) {
      html += '<div class="an-empty">' + IC.book + '<strong>Keine passenden Notizbücher gefunden</strong></div>';
    } else {
      html += '<div class="an-book-grid">';
      matchedBooks.forEach(function (b) {
        const f = findFach(b.fachId);
        const tag = f ? (f.year.name + ' · ' + f.fach.code) : '';
        html += '<div class="an-book" data-open-book="' + esc(b.id) + '">'
          + '<div class="an-book__cover"><div class="an-book__spine"></div><div class="an-book__cover-paper">' + IC.pen + '<span>' + esc(f ? f.fach.code : 'NOTE') + '</span></div></div>'
          + '<div class="an-book__body"><div class="an-book__title">' + esc(b.title) + '</div>'
          + '<div class="an-book__meta"><span>' + esc(tag) + '</span></div></div></div>';
      });
      html += '</div>';
    }
    host.innerHTML = html;
    host.querySelectorAll('[data-open-book]').forEach(function (el) {
      el.addEventListener('click', function () { openEditor(el.getAttribute('data-open-book')); });
    });
  }

  /* ===== 18 AzubiNotes Paper, Study & Digital Planner Templates ===== */
  const PAPER_TEMPLATES = [
    { id: 'lined', group: 'basic', name: 'Liniert (Standard)', sub: 'Liniert mit Rand' },
    { id: 'lined-wide', group: 'basic', name: 'Liniert (Breit)', sub: 'Großer Zeilenabstand' },
    { id: 'grid', group: 'basic', name: 'Kariert (5 mm)', sub: 'Ideal für Fachrechnen' },
    { id: 'dotted', group: 'basic', name: 'Punktraster (Dotted)', sub: 'Bullet & Skizzen' },
    { id: 'blank', group: 'basic', name: 'Blanko (Weiß)', sub: 'Freies Zeichnen / PDF' },
    { id: 'cornell', group: 'study', name: 'Cornell-Notizen', sub: 'Stichwörter · Notizen · Fazit' },
    { id: 'vocab', group: 'study', name: 'Vokabeltabelle DE ↔ VI', sub: '3 Spalten: DE · VI · Beispiel' },
    { id: 'rechnung', group: 'study', name: 'Fachrechnen-Blatt', sub: 'Aufgabe · Rechenfeld · Antwort' },
    { id: 'mindmap', group: 'study', name: 'Mindmap-Vorlage', sub: '4 Hauptäste' },
    { id: 'spaced', group: 'study', name: 'Spaced Repetition', sub: '1 · 3 · 7 · 14 · 30 Tage' },
    { id: 'recall', group: 'study', name: 'Active Recall', sub: 'Frage · Antwort · Status' },
    { id: 'feynman', group: 'study', name: 'Feynman-Blatt', sub: '4 Schritte einfach erklären' },
    { id: 'grammatik', group: 'study', name: 'Deutsch-Grammatik', sub: 'Verben · Fälle · Beispiele' },
    { id: 'weekly', group: 'planner', name: 'Wochen-Lernplan', sub: 'Mo – So · Wochenziele' },
    { id: 'daily', group: 'planner', name: 'Tagesplaner Pro', sub: '06–22 Uhr · Top 3 · To-Do' },
    { id: 'monthly', group: 'planner', name: 'Monatskalender', sub: '7×5 Raster · Ziele · Termine' },
    { id: 'habit', group: 'planner', name: 'Habit Tracker', sub: '31 Tage × 10 Gewohnheiten' },
    { id: 'focus', group: 'planner', name: 'Fokus / ADHD Planer', sub: 'Brain Dump · Pomodoro · Top 3' }
  ];

  /* ===== AzubiNotes Covers & Whiteboard Templates ===== */
  const COVER_COLORS = [
    { id: '#38BDF8', name: 'Himmelblau' },
    { id: '#F472B6', name: 'Sakura Pink' },
    { id: '#A78BFA', name: 'Lavendel' },
    { id: '#34D399', name: 'Matcha Grün' },
    { id: '#FB923C', name: 'Pfirsich' },
    { id: '#1E293B', name: 'Midnight' },
    { id: '#C4B5A0', name: 'Kraftpapier' },
    { id: '#EF4444', name: 'Rubinrot' }
  ];

  const COVER_STYLES = [
    { id: 'bright', name: 'Hell · Band' },
    { id: 'journey', name: 'Reise · Kurve' },
    { id: 'simple', name: 'Schlicht · Kraft' },
    { id: 'solid', name: 'Klassisch · Linie' },
    { id: 'plain', name: 'Minimal · Weiß' }
  ];

  function coverThumbSvg(styleId, color, label) {
    const col = color || '#38BDF8';
    const isDark = col === '#1E293B';
    const safeLbl = esc((label || '').slice(0, 14));
    if (styleId === 'journey') {
      return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">'
        + '<rect width="78" height="104" rx="5" fill="#172033"/>'
        + '<path d="M18 0 C6 28, 42 42, 30 56 C18 70, 62 72, 78 96" stroke="' + col + '" stroke-width="4.5" stroke-linecap="round"/>'
        + '<rect x="18" y="42" width="42" height="15" rx="3" fill="#ffffff"/>'
        + (safeLbl ? '<text x="39" y="52" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">' + safeLbl + '</text>' : '')
        + '</svg>';
    }
    if (styleId === 'simple') {
      return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">'
        + '<rect width="78" height="104" rx="5" fill="#B5A48B"/>'
        + '<rect x="0" y="0" width="9" height="104" fill="' + col + '"/>'
        + '<line x1="16" y1="26" x2="68" y2="26" stroke="rgba(15,25,45,0.28)" stroke-width="1"/>'
        + '<line x1="50" y1="80" x2="68" y2="80" stroke="rgba(15,25,45,0.28)" stroke-width="1"/>'
        + '<line x1="50" y1="86" x2="68" y2="86" stroke="rgba(15,25,45,0.28)" stroke-width="1"/>'
        + '<line x1="50" y1="92" x2="68" y2="92" stroke="rgba(15,25,45,0.28)" stroke-width="1"/>'
        + (safeLbl ? '<text x="16" y="21" fill="#1e293b" font-size="6" font-weight="700">' + safeLbl + '</text>' : '')
        + '</svg>';
    }
    if (styleId === 'solid') {
      return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">'
        + '<rect width="78" height="104" rx="5" fill="' + col + '" opacity="0.58"/>'
        + '<rect x="64" y="0" width="5" height="104" fill="' + col + '"/>'
        + (safeLbl ? '<text x="12" y="24" fill="#0f172a" font-size="6" font-weight="700">' + safeLbl + '</text>' : '')
        + '</svg>';
    }
    if (styleId === 'plain') {
      return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">'
        + '<rect width="78" height="104" rx="5" fill="#FFFFFF" stroke="rgba(15,25,45,0.12)"/>'
        + '<rect x="14" y="22" width="50" height="58" rx="4" fill="' + col + '" opacity="0.14"/>'
        + '<rect x="22" y="34" width="34" height="4" rx="2" fill="' + col + '"/>'
        + (safeLbl ? '<text x="39" y="54" text-anchor="middle" fill="#0f172a" font-size="5.5" font-weight="700">' + safeLbl + '</text>' : '')
        + '</svg>';
    }
    // default 'bright'
    return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">'
      + '<rect width="78" height="104" rx="5" fill="' + col + '"/>'
      + '<rect x="62" y="0" width="6" height="104" fill="rgba(15,25,45,0.22)"/>'
      + (safeLbl ? '<text x="10" y="22" fill="' + (isDark ? '#F8FAFC' : '#0F172A') + '" font-size="6" font-weight="700">' + safeLbl + '</text>' : '')
      + '</svg>';
  }

  const WHITEBOARD_TEMPLATES = [
    { id: 'wb-blank', group: 'basic', name: 'Freies Whiteboard', sub: 'Punktraster · Unbegrenzt Platz' },
    { id: 'wb-standup', group: 'collab', name: 'Daily Standup', sub: 'Gestern · Heute · Blocker' },
    { id: 'wb-icebreaker', group: 'collab', name: 'Icebreaker', sub: 'Team-Board · Ideen · Notizen' },
    { id: 'wb-retro', group: 'collab', name: 'Retrospective', sub: 'Gut · Verbessern · Aktionen · Dank' },
    { id: 'wb-project', group: 'plan', name: 'Project Planning', sub: 'To-Do · In Arbeit · Fertig' },
    { id: 'wb-swot', group: 'plan', name: 'SWOT Analysis', sub: 'Stärken · Schwächen · Chancen · Risiken' },
    { id: 'wb-mindmap', group: 'plan', name: 'Mindmap Breit', sub: 'Zentrales Thema · 6 Äste' }
  ];

  function whiteboardLabel(id) {
    const f = WHITEBOARD_TEMPLATES.find(function (t) { return t.id === id; });
    return f ? f.name : 'Whiteboard';
  }

  function whiteboardThumbSvg(id, themeId) {
    const th = getPaperTheme(themeId);
    let inner = '<rect width="120" height="76" fill="' + th.bg + '"/>';
    if (id === 'wb-standup') {
      inner += '<rect x="8" y="8" width="31" height="60" rx="3" fill="#FEF08A" opacity="0.8"/>'
        + '<rect x="44" y="8" width="31" height="34" rx="3" fill="#BFDBFE" opacity="0.8"/>'
        + '<rect x="80" y="8" width="31" height="60" rx="3" fill="#FECACA" opacity="0.8"/>';
    } else if (id === 'wb-icebreaker') {
      inner += '<rect x="8" y="8" width="48" height="60" rx="3" stroke="' + th.acc + '" stroke-width="1"/>'
        + '<rect x="64" y="10" width="48" height="16" rx="3" fill="#BFDBFE"/>'
        + '<rect x="64" y="30" width="48" height="16" rx="3" fill="#BBF7D0"/>'
        + '<rect x="64" y="50" width="48" height="16" rx="3" fill="#FECACA"/>';
    } else if (id === 'wb-retro') {
      inner += '<rect x="8" y="8" width="48" height="28" rx="3" fill="#BBF7D0"/>'
        + '<rect x="64" y="8" width="48" height="28" rx="3" fill="#99F6E4"/>'
        + '<rect x="8" y="42" width="48" height="28" rx="3" fill="#BFDBFE"/>'
        + '<rect x="64" y="42" width="48" height="28" rx="3" fill="#E9D5FF"/>';
    } else if (id === 'wb-project') {
      inner += '<rect x="10" y="10" width="30" height="56" rx="4" fill="#C084FC" opacity="0.85"/>'
        + '<rect x="45" y="10" width="30" height="56" rx="4" fill="#4ADE80" opacity="0.85"/>'
        + '<rect x="80" y="10" width="30" height="56" rx="4" fill="#38BDF8" opacity="0.85"/>';
    } else if (id === 'wb-swot') {
      inner += '<rect x="18" y="8" width="38" height="26" rx="3" fill="#FACC15"/><text x="37" y="25" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">S</text>'
        + '<rect x="64" y="8" width="38" height="26" rx="3" fill="#38BDF8"/><text x="83" y="25" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">W</text>'
        + '<rect x="18" y="42" width="38" height="26" rx="3" fill="#4ADE80"/><text x="37" y="59" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">O</text>'
        + '<rect x="64" y="42" width="38" height="26" rx="3" fill="#C084FC"/><text x="83" y="59" text-anchor="middle" fill="#fff" font-size="11" font-weight="800">T</text>';
    } else if (id === 'wb-mindmap') {
      inner += '<line x1="60" y1="38" x2="22" y2="16" stroke="' + th.acc + '" stroke-width="1.2"/>'
        + '<line x1="60" y1="38" x2="98" y2="16" stroke="' + th.acc + '" stroke-width="1.2"/>'
        + '<line x1="60" y1="38" x2="22" y2="60" stroke="' + th.acc + '" stroke-width="1.2"/>'
        + '<line x1="60" y1="38" x2="98" y2="60" stroke="' + th.acc + '" stroke-width="1.2"/>'
        + '<rect x="42" y="28" width="36" height="20" rx="5" fill="' + th.fill + '" stroke="' + th.acc + '"/>'
        + '<rect x="6" y="8" width="28" height="14" rx="3" fill="#FEF08A"/>'
        + '<rect x="86" y="8" width="28" height="14" rx="3" fill="#BFDBFE"/>'
        + '<rect x="6" y="54" width="28" height="14" rx="3" fill="#BBF7D0"/>'
        + '<rect x="86" y="54" width="28" height="14" rx="3" fill="#FBCFE8"/>';
    } else {
      for (let y = 12; y < 70; y += 12) {
        for (let x = 12; x < 114; x += 12) {
          inner += '<circle cx="' + x + '" cy="' + y + '" r="0.9" fill="' + th.ln + '"/>';
        }
      }
    }
    return '<svg viewBox="0 0 120 76" fill="none" aria-hidden="true">' + inner + '</svg>';
  }

  function fullWhiteboardSvg(id, themeId) {
    const th = getPaperTheme(themeId);
    const dotCol = th.isDark ? 'rgba(148,163,184,0.34)' : 'rgba(15,25,45,0.22)';
    let dots = '';
    for (let y = 28; y < 860; y += 32) {
      for (let x = 28; x < 1380; x += 32) {
        dots += '<circle cx="' + x + '" cy="' + y + '" r="1.3" fill="' + dotCol + '"/>';
      }
    }
    let board = '';
    if (id === 'wb-standup') {
      const cols = [
        { x: 60, t: 'GESTERN ERLEDIGT', bar: '#EAB308', bg: 'rgba(254,240,138,0.42)' },
        { x: 500, t: 'HEUTE GEPLANT', bar: '#3B82F6', bg: 'rgba(191,219,254,0.42)' },
        { x: 940, t: 'BLOCKER & FRAGEN', bar: '#EF4444', bg: 'rgba(254,202,202,0.42)' }
      ];
      cols.forEach(function (c) {
        board += '<rect x="' + c.x + '" y="68" width="400" height="750" rx="18" fill="' + c.bg + '" stroke="' + c.bar + '" stroke-width="2"/>'
          + '<rect x="' + c.x + '" y="68" width="400" height="48" rx="14" fill="' + c.bar + '"/>'
          + '<text x="' + (c.x + 200) + '" y="99" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">' + c.t + '</text>';
      });
    } else if (id === 'wb-icebreaker') {
      board += '<rect x="60" y="68" width="600" height="744" rx="18" fill="' + th.fill + '" stroke="' + th.acc + '" stroke-width="2"/>'
        + '<text x="90" y="108" fill="' + th.txt + '" font-size="17" font-weight="800">TEAM-NOTIZEN &amp; IDEEN</text>'
        + '<line x1="360" y1="128" x2="360" y2="790" stroke="' + th.ln + '" stroke-width="1.5"/>'
        + '<line x1="80" y1="450" x2="640" y2="450" stroke="' + th.ln + '" stroke-width="1.5"/>'
        + '<rect x="700" y="68" width="640" height="224" rx="16" fill="rgba(191,219,254,0.45)" stroke="#3B82F6" stroke-width="1.8"/>'
        + '<text x="728" y="106" fill="#1E3A8A" font-size="16" font-weight="800">THEMA 1 · EINSTIEG</text>'
        + '<rect x="700" y="324" width="640" height="224" rx="16" fill="rgba(187,247,208,0.45)" stroke="#22C55E" stroke-width="1.8"/>'
        + '<text x="728" y="362" fill="#14532D" font-size="16" font-weight="800">THEMA 2 · AUSTAUSCH</text>'
        + '<rect x="700" y="580" width="640" height="232" rx="16" fill="rgba(254,202,202,0.45)" stroke="#EF4444" stroke-width="1.8"/>'
        + '<text x="728" y="618" fill="#7F1D1D" font-size="16" font-weight="800">THEMA 3 · NÄCHSTE SCHRITTE</text>';
    } else if (id === 'wb-retro') {
      const quads = [
        { x: 60, y: 68, t: 'WAS LIEF GUT?', bar: '#22C55E', bg: 'rgba(187,247,208,0.42)' },
        { x: 720, y: 68, t: 'WAS VERBESSERN?', bar: '#14B8A6', bg: 'rgba(153,246,228,0.42)' },
        { x: 60, y: 460, t: 'KONKRETE AKTIONEN', bar: '#3B82F6', bg: 'rgba(191,219,254,0.42)' },
        { x: 720, y: 460, t: 'IDEEN & DANK', bar: '#A855F7', bg: 'rgba(233,213,255,0.42)' }
      ];
      quads.forEach(function (q) {
        board += '<rect x="' + q.x + '" y="' + q.y + '" width="620" height="356" rx="18" fill="' + q.bg + '" stroke="' + q.bar + '" stroke-width="2"/>'
          + '<rect x="' + q.x + '" y="' + q.y + '" width="620" height="46" rx="14" fill="' + q.bar + '"/>'
          + '<text x="' + (q.x + 28) + '" y="' + (q.y + 30) + '" fill="#ffffff" font-size="15" font-weight="800">' + q.t + '</text>';
      });
    } else if (id === 'wb-project') {
      const cols = [
        { x: 60, t: 'BACKLOG / TO-DO', bar: '#A855F7', bg: 'rgba(233,213,255,0.45)' },
        { x: 500, t: 'IN ARBEIT', bar: '#22C55E', bg: 'rgba(187,247,208,0.45)' },
        { x: 940, t: 'FERTIG / ERLEDIGT', bar: '#0EA5E9', bg: 'rgba(186,230,253,0.45)' }
      ];
      cols.forEach(function (c) {
        board += '<rect x="' + c.x + '" y="68" width="400" height="750" rx="18" fill="' + c.bg + '" stroke="' + c.bar + '" stroke-width="2"/>'
          + '<rect x="' + c.x + '" y="68" width="400" height="50" rx="14" fill="' + c.bar + '"/>'
          + '<text x="' + (c.x + 200) + '" y="100" text-anchor="middle" fill="#ffffff" font-size="16" font-weight="800">' + c.t + '</text>';
      });
    } else if (id === 'wb-swot') {
      const sw = [
        { x: 80, y: 68, k: 'S', t: 'STÄRKEN (STRENGTHS)', bar: '#EAB308', bg: 'rgba(254,240,138,0.45)' },
        { x: 720, y: 68, k: 'W', t: 'SCHWÄCHEN (WEAKNESSES)', bar: '#0EA5E9', bg: 'rgba(186,230,253,0.45)' },
        { x: 80, y: 460, k: 'O', t: 'CHANCEN (OPPORTUNITIES)', bar: '#22C55E', bg: 'rgba(187,247,208,0.45)' },
        { x: 720, y: 460, k: 'T', t: 'RISIKEN (THREATS)', bar: '#A855F7', bg: 'rgba(233,213,255,0.45)' }
      ];
      board += '<line x1="700" y1="48" x2="700" y2="832" stroke="' + th.acc + '" stroke-width="2.5"/>'
        + '<line x1="48" y1="440" x2="1352" y2="440" stroke="' + th.acc + '" stroke-width="2.5"/>';
      sw.forEach(function (s) {
        board += '<rect x="' + s.x + '" y="' + s.y + '" width="600" height="352" rx="18" fill="' + s.bg + '" stroke="' + s.bar + '" stroke-width="2"/>'
          + '<rect x="' + (s.x + 18) + '" y="' + (s.y + 18) + '" width="44" height="44" rx="12" fill="' + s.bar + '"/>'
          + '<text x="' + (s.x + 40) + '" y="' + (s.y + 48) + '" text-anchor="middle" fill="#ffffff" font-size="24" font-weight="800">' + s.k + '</text>'
          + '<text x="' + (s.x + 76) + '" y="' + (s.y + 46) + '" fill="' + th.txt + '" font-size="15" font-weight="800">' + s.t + '</text>';
      });
    } else if (id === 'wb-mindmap') {
      const nodes = [
        { x: 80, y: 70, bg: 'rgba(254,240,138,0.52)', st: '#EAB308', t: '1. ASPEKT' },
        { x: 960, y: 70, bg: 'rgba(191,219,254,0.52)', st: '#3B82F6', t: '2. ASPEKT' },
        { x: 80, y: 340, bg: 'rgba(187,247,208,0.52)', st: '#22C55E', t: '3. ASPEKT' },
        { x: 960, y: 340, bg: 'rgba(251,207,232,0.52)', st: '#EC4899', t: '4. ASPEKT' },
        { x: 80, y: 610, bg: 'rgba(233,213,255,0.52)', st: '#A855F7', t: '5. ASPEKT' },
        { x: 960, y: 610, bg: 'rgba(254,215,170,0.52)', st: '#F97316', t: '6. ASPEKT' }
      ];
      nodes.forEach(function (n) {
        board += '<line x1="700" y1="440" x2="' + (n.x + 180) + '" y2="' + (n.y + 95) + '" stroke="' + n.st + '" stroke-width="2.5" stroke-dasharray="8 6"/>'
          + '<rect x="' + n.x + '" y="' + n.y + '" width="360" height="190" rx="18" fill="' + n.bg + '" stroke="' + n.st + '" stroke-width="2"/>'
          + '<text x="' + (n.x + 22) + '" y="' + (n.y + 34) + '" fill="' + th.txt + '" font-size="14" font-weight="800">' + n.t + '</text>';
      });
      board += '<rect x="520" y="348" width="360" height="184" rx="28" fill="' + th.fill + '" stroke="' + th.acc + '" stroke-width="3"/>'
        + '<text x="700" y="394" text-anchor="middle" fill="' + th.txt + '" font-size="18" font-weight="800">HAUPTTHEMA</text>';
    }
    return '<svg viewBox="0 0 1400 880" fill="none" aria-hidden="true">' + dots + board + '</svg>';
  }

  const PAPER_THEMES = [
    {
      id: 'classic', name: 'Klassisch',
      swatch: '#FFFFFF', bg: '#FFFFFF',
      ln: 'rgba(15,25,45,0.16)', acc: 'rgba(0,122,255,0.38)', red: 'rgba(220,38,38,0.34)',
      fill: 'rgba(0,122,255,0.06)', txt: 'rgba(15,25,45,0.56)',
      cardBgs: null, tabs: null, isDark: false
    },
    {
      id: 'sakura', name: 'Sakura Pink',
      swatch: '#F9A8D4', bg: '#FFF5F9',
      ln: 'rgba(219,39,119,0.16)', acc: 'rgba(236,72,153,0.50)', red: 'rgba(244,63,94,0.44)',
      fill: 'rgba(244,114,182,0.18)', txt: '#9D174D',
      cardBgs: ['#FCE7F3', '#FFE4E6', '#F3E8FF', '#FDF2F8'],
      tabs: ['#F9A8D4', '#FBCFE8', '#DDD6FE', '#FDE68A', '#A7F3D0', '#BFDBFE'],
      isDark: false
    },
    {
      id: 'rainbow', name: 'Lavender Rainbow',
      swatch: 'linear-gradient(135deg,#F9A8D4,#C4B5FD,#93C5FD,#86EFAC)', bg: '#FAF8FF',
      ln: 'rgba(124,58,237,0.15)', acc: 'rgba(139,92,246,0.48)', red: 'rgba(236,72,153,0.40)',
      fill: 'rgba(167,139,250,0.18)', txt: '#5B21B6',
      cardBgs: ['#EDE9FE', '#FCE7F3', '#E0F2FE', '#DCFCE7', '#FEF3C7', '#FFE4E6', '#F3E8FF', '#DBEAFE'],
      tabs: ['#C4B5FD', '#F9A8D4', '#93C5FD', '#86EFAC', '#FDE047', '#FDBA74'],
      isDark: false
    },
    {
      id: 'matcha', name: 'Matcha Sage',
      swatch: '#86EFAC', bg: '#F4F9F4',
      ln: 'rgba(22,101,52,0.15)', acc: 'rgba(34,197,94,0.46)', red: 'rgba(234,88,12,0.36)',
      fill: 'rgba(134,239,172,0.24)', txt: '#166534',
      cardBgs: ['#DCFCE7', '#ECFDF5', '#FEF9C3', '#E0F2FE'],
      tabs: ['#86EFAC', '#BBF7D0', '#BEF264', '#FDE68A', '#99F6E4', '#A7F3D0'],
      isDark: false
    },
    {
      id: 'peach', name: 'Warm Peach',
      swatch: '#FDBA74', bg: '#FFF9F2',
      ln: 'rgba(180,83,9,0.15)', acc: 'rgba(245,158,11,0.46)', red: 'rgba(239,68,68,0.36)',
      fill: 'rgba(253,186,116,0.24)', txt: '#9A3412',
      cardBgs: ['#FFEDD5', '#FEF3C7', '#FFE4E6', '#FEF9C3'],
      tabs: ['#FDBA74', '#FDE68A', '#FCA5A5', '#F9A8D4', '#FCD34D', '#FED7AA'],
      isDark: false
    },
    {
      id: 'dark', name: 'Midnight Dark',
      swatch: '#131A26', bg: '#131A26',
      ln: 'rgba(148,163,184,0.22)', acc: 'rgba(56,189,248,0.54)', red: 'rgba(251,113,133,0.48)',
      fill: 'rgba(56,189,248,0.15)', txt: '#7DD3FC',
      cardBgs: ['rgba(56,189,248,0.12)', 'rgba(167,139,250,0.13)', 'rgba(52,211,153,0.12)', 'rgba(251,191,36,0.12)'],
      tabs: ['#38BDF8', '#A78BFA', '#34D399', '#FBBF24', '#FB7185', '#60A5FA'],
      isDark: true
    }
  ];

  function getPaperTheme(themeId) {
    return PAPER_THEMES.find(function (t) { return t.id === themeId; }) || PAPER_THEMES[0];
  }

  function paperLabel(p) {
    const f = PAPER_TEMPLATES.find(function (t) { return t.id === p; });
    return f ? f.name : 'Liniert (Standard)';
  }

  function templateThumbSvg(id, themeId) {
    const th = getPaperTheme(themeId);
    const stroke = th.ln;
    const accent = th.acc;
    const soft = th.fill;
    function cBg(i) { return th.cardBgs ? th.cardBgs[i % th.cardBgs.length] : 'none'; }
    let inner = '<rect x="0" y="0" width="78" height="104" fill="' + th.bg + '"/>';
    if (th.tabs) {
      for (let ti = 0; ti < th.tabs.length; ti++) {
        inner += '<rect x="73.5" y="' + (10 + ti * 14) + '" width="4.5" height="11" rx="1.5" fill="' + th.tabs[ti] + '"/>';
      }
    }
    if (id === 'lined' || id === 'lined-wide') {
      const step = id === 'lined-wide' ? 14 : 9;
      inner += '<line x1="16" y1="0" x2="16" y2="104" stroke="' + accent + '" stroke-width="0.9"/>';
      for (let y = 14; y < 98; y += step) {
        inner += '<line x1="0" y1="' + y + '" x2="78" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.7"/>';
      }
    } else if (id === 'grid') {
      for (let x = 10; x < 78; x += 10) inner += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="104" stroke="' + stroke + '" stroke-width="0.6"/>';
      for (let y = 10; y < 104; y += 10) inner += '<line x1="0" y1="' + y + '" x2="78" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.6"/>';
    } else if (id === 'dotted') {
      for (let y = 12; y < 98; y += 11) {
        for (let x = 10; x < 72; x += 11) {
          inner += '<circle cx="' + x + '" cy="' + y + '" r="0.9" fill="' + stroke + '"/>';
        }
      }
    } else if (id === 'cornell') {
      inner += '<rect x="0" y="0" width="78" height="16" fill="' + soft + '"/>'
        + '<line x1="0" y1="16" x2="78" y2="16" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="25" y1="16" x2="25" y2="80" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="0" y1="80" x2="78" y2="80" stroke="' + accent + '" stroke-width="0.9"/>';
      for (let y = 26; y < 78; y += 9) inner += '<line x1="28" y1="' + y + '" x2="74" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.6"/>';
    } else if (id === 'vocab') {
      inner += '<rect x="0" y="0" width="78" height="14" fill="' + soft + '"/>'
        + '<line x1="0" y1="14" x2="78" y2="14" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="26" y1="0" x2="26" y2="104" stroke="' + accent + '" stroke-width="0.8"/>'
        + '<line x1="52" y1="0" x2="52" y2="104" stroke="' + accent + '" stroke-width="0.8"/>';
      for (let y = 24; y < 100; y += 10) inner += '<line x1="0" y1="' + y + '" x2="78" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.6"/>';
    } else if (id === 'rechnung') {
      inner += '<rect x="6" y="6" width="66" height="16" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.8"/>';
      for (let x = 14; x < 72; x += 9) inner += '<line x1="' + x + '" y1="26" x2="' + x + '" y2="80" stroke="' + stroke + '" stroke-width="0.5"/>';
      for (let y = 26; y <= 80; y += 9) inner += '<line x1="6" y1="' + y + '" x2="72" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.5"/>';
      inner += '<rect x="6" y="84" width="66" height="14" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.9"/>';
    } else if (id === 'mindmap') {
      inner += '<line x1="39" y1="52" x2="18" y2="24" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="39" y1="52" x2="60" y2="24" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="39" y1="52" x2="18" y2="80" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<line x1="39" y1="52" x2="60" y2="80" stroke="' + accent + '" stroke-width="0.9"/>'
        + '<rect x="24" y="42" width="30" height="20" rx="4" fill="' + soft + '" stroke="' + accent + '" stroke-width="1"/>'
        + '<rect x="6" y="14" width="24" height="14" rx="3" fill="none" stroke="' + stroke + '" stroke-width="0.8"/>'
        + '<rect x="48" y="14" width="24" height="14" rx="3" fill="none" stroke="' + stroke + '" stroke-width="0.8"/>'
        + '<rect x="6" y="76" width="24" height="14" rx="3" fill="none" stroke="' + stroke + '" stroke-width="0.8"/>'
        + '<rect x="48" y="76" width="24" height="14" rx="3" fill="none" stroke="' + stroke + '" stroke-width="0.8"/>';
    } else if (id === 'weekly') {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 2; c++) {
          const idx = r * 2 + c;
          const bf = th.cardBgs ? cBg(idx) : (r === 3 && c === 1 ? soft : 'none');
          inner += '<rect x="' + (6 + c * 33) + '" y="' + (8 + r * 23) + '" width="30" height="19" rx="2" fill="' + bf + '" stroke="' + (r === 3 && c === 1 ? accent : stroke) + '" stroke-width="0.8"/>';
        }
      }
    } else if (id === 'spaced' || id === 'habit') {
      inner += '<rect x="5" y="6" width="66" height="10" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.8"/>';
      for (let y = 22; y < 98; y += 11) inner += '<line x1="5" y1="' + y + '" x2="71" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.6"/>';
      for (let x = 28; x < 72; x += 9) inner += '<line x1="' + x + '" y1="18" x2="' + x + '" y2="96" stroke="' + stroke + '" stroke-width="0.6"/>';
    } else if (id === 'recall' || id === 'grammatik') {
      inner += '<rect x="5" y="6" width="66" height="12" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.8"/>'
        + '<line x1="38" y1="18" x2="38" y2="98" stroke="' + accent + '" stroke-width="0.9"/>';
      for (let y = 26; y < 98; y += 10) inner += '<line x1="5" y1="' + y + '" x2="71" y2="' + y + '" stroke="' + stroke + '" stroke-width="0.6"/>';
    } else if (id === 'feynman' || id === 'focus') {
      inner += '<rect x="5" y="6" width="66" height="18" rx="3" fill="' + (th.cardBgs ? cBg(0) : soft) + '" stroke="' + accent + '" stroke-width="0.8"/>'
        + '<rect x="5" y="28" width="31" height="32" rx="3" fill="' + cBg(1) + '" stroke="' + stroke + '" stroke-width="0.8"/>'
        + '<rect x="40" y="28" width="31" height="32" rx="3" fill="' + cBg(2) + '" stroke="' + stroke + '" stroke-width="0.8"/>'
        + '<rect x="5" y="64" width="66" height="32" rx="3" fill="' + (th.cardBgs ? cBg(3) : soft) + '" stroke="' + accent + '" stroke-width="0.8"/>';
    } else if (id === 'daily') {
      inner += '<rect x="5" y="6" width="66" height="12" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.8"/>'
        + '<rect x="5" y="22" width="31" height="76" rx="2" fill="' + cBg(0) + '" stroke="' + accent + '" stroke-width="0.7"/>'
        + '<rect x="40" y="22" width="31" height="34" rx="2" fill="' + (th.cardBgs ? cBg(1) : soft) + '" stroke="' + accent + '" stroke-width="0.7"/>'
        + '<rect x="40" y="60" width="31" height="38" rx="2" fill="' + cBg(2) + '" stroke="' + stroke + '" stroke-width="0.7"/>';
    } else if (id === 'monthly') {
      inner += '<rect x="5" y="6" width="66" height="10" rx="2" fill="' + soft + '" stroke="' + accent + '" stroke-width="0.8"/>';
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 7; c++) {
          inner += '<rect x="' + (5 + c * 9.5) + '" y="' + (20 + r * 14) + '" width="8.3" height="12" rx="1" fill="' + (th.cardBgs && r === 0 ? cBg(c) : 'none') + '" stroke="' + stroke + '" stroke-width="0.5"/>';
        }
      }
    }
    return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">' + inner + '</svg>';
  }

  function fullPageTemplateSvg(id, themeId) {
    const th = getPaperTheme(themeId);
    const ln = th.ln;
    const acc = th.acc;
    const red = th.red;
    const fill = th.fill;
    const txt = th.txt;
    const dotCol = th.isDark ? 'rgba(148,163,184,0.42)' : (th.id === 'classic' ? 'rgba(15,25,45,0.28)' : th.acc);
    function cBg(i) { return th.cardBgs ? th.cardBgs[i % th.cardBgs.length] : 'none'; }
    let sideTabs = '';
    if (th.tabs && id !== 'blank') {
      const tabLabels = ['01', '02', '03', '04', '05', '06'];
      for (let ti = 0; ti < th.tabs.length; ti++) {
        const ty = 112 + ti * 136;
        sideTabs += '<path d="M770,' + ty + ' L786,' + ty + ' Q794,' + ty + ' 794,' + (ty + 8) + ' L794,' + (ty + 114) + ' Q794,' + (ty + 122) + ' 786,' + (ty + 122) + ' L770,' + (ty + 122) + ' Z" fill="' + th.tabs[ti] + '" opacity="' + (th.isDark ? '0.88' : '0.92') + '"/>'
          + '<text x="783" y="' + (ty + 66) + '" text-anchor="middle" fill="' + (th.isDark ? '#0B1220' : '#1E293B') + '" font-size="9.5" font-weight="800" transform="rotate(90 783 ' + (ty + 66) + ')">' + tabLabels[ti] + '</text>';
      }
    }
    if (id === 'blank') {
      return sideTabs ? ('<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">' + sideTabs + '</svg>') : '';
    }
    if (id === 'lined' || id === 'lined-wide') {
      const step = id === 'lined-wide' ? 42 : 32;
      let lines = '<line x1="72" y1="0" x2="72" y2="1123" stroke="' + (id === 'lined-wide' ? acc : red) + '" stroke-width="1.3"/>';
      for (let y = 76; y < 1095; y += step) {
        lines += '<line x1="0" y1="' + y + '" x2="770" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">' + lines + sideTabs + '</svg>';
    }
    if (id === 'grid') {
      let grid = '';
      for (let x = 28; x < 770; x += 28) grid += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="1123" stroke="' + ln + '" stroke-width="0.9"/>';
      for (let y = 28; y < 1123; y += 28) grid += '<line x1="0" y1="' + y + '" x2="770" y2="' + y + '" stroke="' + ln + '" stroke-width="0.9"/>';
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">' + grid + sideTabs + '</svg>';
    }
    if (id === 'dotted') {
      let dots = '';
      for (let y = 32; y < 1100; y += 28) {
        for (let x = 32; x < 762; x += 28) {
          dots += '<circle cx="' + x + '" cy="' + y + '" r="1.4" fill="' + dotCol + '"/>';
        }
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">' + dots + sideTabs + '</svg>';
    }
    if (id === 'cornell') {
      let rows = '';
      for (let y = 172; y < 868; y += 34) {
        rows += '<line x1="252" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      for (let y = 928; y < 1075; y += 34) {
        rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="84" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="64" fill="' + txt + '" font-size="13" font-weight="700">THEMA:</text>'
        + '<text x="540" y="64" fill="' + txt + '" font-size="13" font-weight="700">DATUM:</text>'
        + '<line x1="236" y1="132" x2="236" y2="874" stroke="' + acc + '" stroke-width="1.6"/>'
        + '<text x="42" y="152" fill="' + txt + '" font-size="12" font-weight="700">SCHLÜSSELWÖRTER</text>'
        + '<text x="254" y="152" fill="' + txt + '" font-size="12" font-weight="700">NOTIZEN</text>'
        + rows
        + '<rect x="36" y="886" width="722" height="202" rx="10" fill="' + (th.cardBgs ? cBg(1) : fill) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="912" fill="' + txt + '" font-size="12" font-weight="700">ZUSAMMENFASSUNG</text>'
        + sideTabs + '</svg>';
    }
    if (id === 'vocab') {
      let rows = '';
      for (let y = 148; y < 1088; y += 40) {
        rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="44" rx="8" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="61" fill="' + txt + '" font-size="14" font-weight="700">VOKABELTABELLE DE ↔ VI</text>'
        + '<rect x="36" y="92" width="722" height="36" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<line x1="276" y1="92" x2="276" y2="1088" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<line x1="516" y1="92" x2="516" y2="1088" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<rect x="36" y="92" width="722" height="996" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="52" y="115" fill="' + txt + '" font-size="12" font-weight="700">DEUTSCH (ARTIKEL)</text>'
        + '<text x="292" y="115" fill="' + txt + '" font-size="12" font-weight="700">VIETNAMESISCH</text>'
        + '<text x="532" y="115" fill="' + txt + '" font-size="12" font-weight="700">BEISPIEL / NOTIZ</text>'
        + rows
        + '</svg>';
    }
    if (id === 'rechnung') {
      let grid = '';
      for (let x = 64; x < 758; x += 28) grid += '<line x1="' + x + '" y1="216" x2="' + x + '" y2="924" stroke="' + ln + '" stroke-width="0.9"/>';
      for (let y = 216; y <= 924; y += 28) grid += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="0.9"/>';
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="162" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="60" fill="' + txt + '" font-size="13" font-weight="700">AUFGABE &amp; FORMEL (FACHRECHNEN)</text>'
        + '<rect x="36" y="216" width="722" height="708" stroke="' + acc + '" stroke-width="1.2"/>'
        + grid
        + '<rect x="36" y="944" width="722" height="142" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.6"/>'
        + '<text x="54" y="972" fill="' + txt + '" font-size="13" font-weight="700">ANTWORT / ERGEBNIS (BRUTTO · NETTO · %)</text>'
        + '</svg>';
    }
    if (id === 'mindmap') {
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<line x1="397" y1="540" x2="190" y2="210" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="604" y2="210" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="190" y2="870" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="604" y2="870" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<rect x="44" y="64" width="300" height="230" rx="16" fill="' + cBg(0) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="64" y="92" fill="' + txt + '" font-size="12" font-weight="700">1. HAUPTAST</text>'
        + '<rect x="450" y="64" width="300" height="230" rx="16" fill="' + cBg(1) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="470" y="92" fill="' + txt + '" font-size="12" font-weight="700">2. HAUPTAST</text>'
        + '<rect x="44" y="790" width="300" height="260" rx="16" fill="' + cBg(2) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="64" y="818" fill="' + txt + '" font-size="12" font-weight="700">3. HAUPTAST</text>'
        + '<rect x="450" y="790" width="300" height="260" rx="16" fill="' + cBg(3) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="470" y="818" fill="' + txt + '" font-size="12" font-weight="700">4. HAUPTAST</text>'
        + '<rect x="247" y="458" width="300" height="164" rx="22" fill="' + fill + '" stroke="' + acc + '" stroke-width="2"/>'
        + '<text x="397" y="492" text-anchor="middle" fill="' + txt + '" font-size="14" font-weight="700">HAUPTTHEMA</text>'
        + sideTabs + '</svg>';
    }
    if (id === 'weekly') {
      const days = ['MONTAG', 'DIENSTAG', 'MITTWOCH', 'DONNERSTAG', 'FREITAG', 'SAMSTAG', 'SONNTAG', 'ZIELE & TO-DO'];
      let boxes = '';
      for (let i = 0; i < 8; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 36 + col * 370;
        const y = 96 + row * 246;
        const isGoal = i === 7;
        const cardFill = th.cardBgs ? cBg(i) : (isGoal ? fill : 'none');
        boxes += '<rect x="' + x + '" y="' + y + '" width="352" height="228" rx="12" fill="' + cardFill + '" stroke="' + acc + '" stroke-width="1.4"/>'
          + '<line x1="' + x + '" y1="' + (y + 34) + '" x2="' + (x + 352) + '" y2="' + (y + 34) + '" stroke="' + acc + '" stroke-width="1"/>'
          + '<text x="' + (x + 14) + '" y="' + (y + 22) + '" fill="' + txt + '" font-size="11.5" font-weight="700">' + days[i] + '</text>';
        for (let ly = y + 68; ly < y + 216; ly += 32) {
          boxes += '<line x1="' + (x + 14) + '" y1="' + ly + '" x2="' + (x + 338) + '" y2="' + ly + '" stroke="' + ln + '" stroke-width="0.9"/>';
        }
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">WOCHEN-LERNPLAN</text>'
        + boxes + sideTabs
        + '</svg>';
    }
    if (id === 'spaced') {
      let rows = '';
      for (let y = 148; y < 1070; y += 44) {
        rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
        for (let c = 0; c < 5; c++) {
          rows += '<rect x="' + (438 + c * 62) + '" y="' + (y - 31) + '" width="18" height="18" rx="4" stroke="' + acc + '" stroke-width="1.2"/>';
        }
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">SPACED REPETITION TRACKER (1 · 3 · 7 · 14 · 30 TAGE)</text>'
        + '<rect x="36" y="94" width="722" height="36" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<text x="50" y="117" fill="' + txt + '" font-size="12" font-weight="700">THEMA / LERNFELD</text>'
        + '<text x="434" y="117" fill="' + txt + '" font-size="11" font-weight="700">T+1</text>'
        + '<text x="496" y="117" fill="' + txt + '" font-size="11" font-weight="700">T+3</text>'
        + '<text x="558" y="117" fill="' + txt + '" font-size="11" font-weight="700">T+7</text>'
        + '<text x="616" y="117" fill="' + txt + '" font-size="11" font-weight="700">T+14</text>'
        + '<text x="678" y="117" fill="' + txt + '" font-size="11" font-weight="700">T+30</text>'
        + '<line x1="416" y1="94" x2="416" y2="1080" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<rect x="36" y="94" width="722" height="986" stroke="' + acc + '" stroke-width="1.4"/>'
        + rows + '</svg>';
    }
    if (id === 'recall') {
      let rows = '';
      for (let y = 160; y < 1080; y += 52) rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">ACTIVE RECALL · PRÜFUNGSFRAGEN &amp; ANTWORTEN</text>'
        + '<rect x="36" y="94" width="722" height="36" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<text x="52" y="117" fill="' + txt + '" font-size="12" font-weight="700">FRAGE / STICHWORT</text>'
        + '<text x="392" y="117" fill="' + txt + '" font-size="12" font-weight="700">ANTWORT / ERKLÄRUNG</text>'
        + '<line x1="376" y1="94" x2="376" y2="1082" stroke="' + acc + '" stroke-width="1.5"/>'
        + '<rect x="36" y="94" width="722" height="988" stroke="' + acc + '" stroke-width="1.4"/>'
        + rows + '</svg>';
    }
    if (id === 'feynman') {
      const titles = ['1. THEMA & KERNKONZEPT', '2. EINFACH ERKLÄREN (WIE FÜR EIN KIND)', '3. WISSENSLÜCKEN & SCHWIERIGE PUNKTE', '4. KURZE ZUSAMMENFASSUNG & MERKSATZ'];
      let boxes = '';
      for (let i = 0; i < 4; i++) {
        const y = 96 + i * 246;
        boxes += '<rect x="36" y="' + y + '" width="722" height="228" rx="12" fill="' + (th.cardBgs ? cBg(i) : (i === 0 || i === 3 ? fill : 'none')) + '" stroke="' + acc + '" stroke-width="1.4"/>'
          + '<text x="54" y="' + (y + 26) + '" fill="' + txt + '" font-size="12.5" font-weight="700">' + titles[i] + '</text>';
        for (let ly = y + 60; ly < y + 216; ly += 34) boxes += '<line x1="52" y1="' + ly + '" x2="742" y2="' + ly + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">FEYNMAN-METHODE · VERSTEHEN STATT AUSWENDIG LERNEN</text>'
        + boxes + sideTabs + '</svg>';
    }
    if (id === 'grammatik') {
      let rows = '';
      for (let y = 152; y < 1080; y += 44) rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">DEUTSCH-GRAMMATIK · VERBEN &amp; BEISPIELSÄTZE</text>'
        + '<rect x="36" y="94" width="722" height="36" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<text x="48" y="117" fill="' + txt + '" font-size="11.5" font-weight="700">INFINITIV</text>'
        + '<text x="208" y="117" fill="' + txt + '" font-size="11.5" font-weight="700">PRÄTERITUM</text>'
        + '<text x="368" y="117" fill="' + txt + '" font-size="11.5" font-weight="700">PERFEKT</text>'
        + '<text x="528" y="117" fill="' + txt + '" font-size="11.5" font-weight="700">BEISPIELSATZ</text>'
        + '<line x1="196" y1="94" x2="196" y2="1082" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<line x1="356" y1="94" x2="356" y2="1082" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<line x1="516" y1="94" x2="516" y2="1082" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<rect x="36" y="94" width="722" height="988" stroke="' + acc + '" stroke-width="1.4"/>'
        + rows + '</svg>';
    }
    if (id === 'daily') {
      let hours = '';
      for (let h = 6; h <= 22; h++) {
        const y = 148 + (h - 6) * 56;
        hours += '<line x1="36" y1="' + y + '" x2="410" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>'
          + '<text x="48" y="' + (y - 10) + '" fill="' + txt + '" font-size="11" font-weight="700">' + String(h).padStart(2, '0') + ':00</text>';
      }
      let todos = '';
      for (let i = 0; i < 8; i++) {
        const y = 396 + i * 38;
        todos += '<rect x="446" y="' + (y - 14) + '" width="15" height="15" rx="3" stroke="' + acc + '" stroke-width="1.2"/>'
          + '<line x1="470" y1="' + y + '" x2="742" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="52" rx="12" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="66" fill="' + txt + '" font-size="15" font-weight="700">TAGESPLANER PRO</text>'
        + '<text x="540" y="66" fill="' + txt + '" font-size="12.5" font-weight="700">DATUM:</text>'
        + '<rect x="36" y="102" width="374" height="984" rx="12" fill="' + cBg(0) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="50" y="124" fill="' + txt + '" font-size="12" font-weight="700">ZEITPLAN (06:00 – 22:00)</text>' + hours
        + '<rect x="428" y="102" width="330" height="220" rx="12" fill="' + (th.cardBgs ? cBg(1) : fill) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="444" y="128" fill="' + txt + '" font-size="12" font-weight="700">TOP 3 PRIORITÄTEN HEUTE</text>'
        + '<line x1="444" y1="180" x2="742" y2="180" stroke="' + ln + '" stroke-width="1"/>'
        + '<line x1="444" y1="234" x2="742" y2="234" stroke="' + ln + '" stroke-width="1"/>'
        + '<line x1="444" y1="288" x2="742" y2="288" stroke="' + ln + '" stroke-width="1"/>'
        + '<rect x="428" y="340" width="330" height="360" rx="12" fill="' + cBg(2) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="444" y="366" fill="' + txt + '" font-size="12" font-weight="700">TO-DO LISTE</text>' + todos
        + '<rect x="428" y="718" width="330" height="368" rx="12" fill="' + cBg(3) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="444" y="744" fill="' + txt + '" font-size="12" font-weight="700">NOTIZEN &amp; REFLEXION</text>'
        + sideTabs + '</svg>';
    }
    if (id === 'monthly') {
      const wds = ['MO', 'DI', 'MI', 'DO', 'FR', 'SA', 'SO'];
      let cells = '';
      for (let c = 0; c < 7; c++) {
        cells += '<text x="' + (76 + c * 103) + '" y="116" text-anchor="middle" fill="' + txt + '" font-size="12" font-weight="700">' + wds[c] + '</text>';
      }
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < 7; c++) {
          cells += '<rect x="' + (36 + c * 103) + '" y="' + (128 + r * 154) + '" width="103" height="154" stroke="' + acc + '" stroke-width="1"/>';
        }
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="52" rx="12" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="66" fill="' + txt + '" font-size="15" font-weight="700">MONATSKALENDER</text>'
        + '<text x="540" y="66" fill="' + txt + '" font-size="12.5" font-weight="700">MONAT / JAHR:</text>'
        + cells
        + '<rect x="36" y="916" width="722" height="170" rx="12" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="944" fill="' + txt + '" font-size="12.5" font-weight="700">MONATSZIELE &amp; PRÜFUNGSTERMINE</text>'
        + '</svg>';
    }
    if (id === 'habit') {
      let grid = '';
      for (let r = 0; r < 12; r++) {
        const y = 148 + r * 68;
        grid += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      for (let d = 1; d <= 31; d++) {
        const x = 230 + (d - 1) * 17;
        grid += '<line x1="' + x + '" y1="96" x2="' + x + '" y2="964" stroke="' + ln + '" stroke-width="0.7"/>';
        if (d % 2 === 1) grid += '<text x="' + (x + 8) + '" y="124" text-anchor="middle" fill="' + txt + '" font-size="8.5" font-weight="700">' + d + '</text>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="48" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="63" fill="' + txt + '" font-size="14" font-weight="700">HABIT TRACKER · 31 TAGE GEWOHNHEITEN</text>'
        + '<rect x="36" y="96" width="722" height="868" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="52" y="126" fill="' + txt + '" font-size="12" font-weight="700">GEWOHNHEIT / LERNZIEL</text>'
        + grid
        + '<rect x="36" y="982" width="722" height="104" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="1010" fill="' + txt + '" font-size="12" font-weight="700">MONATS-FAZIT &amp; BELOHNUNG</text>'
        + '</svg>';
    }
    if (id === 'focus') {
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="50" rx="12" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="65" fill="' + txt + '" font-size="15" font-weight="700">FOKUS &amp; SMART LIFE PLANER (ADHD-FREUNDLICH)</text>'
        + '<rect x="36" y="102" width="350" height="310" rx="14" fill="' + (th.cardBgs ? cBg(0) : fill) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="130" fill="' + txt + '" font-size="12.5" font-weight="700">BRAIN DUMP (ALLES AUS DEM KOPF)</text>'
        + '<rect x="408" y="102" width="350" height="310" rx="14" fill="' + cBg(1) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="426" y="130" fill="' + txt + '" font-size="12.5" font-weight="700">HEUTE WICHTIG (MAX. 3 AUFGABEN)</text>'
        + '<rect x="36" y="432" width="722" height="230" rx="14" fill="' + cBg(2) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="460" fill="' + txt + '" font-size="12.5" font-weight="700">POMODORO FOKUS-BLÖCKE (25 MIN. ARBEITEN · 5 MIN. PAUSE)</text>'
        + '<rect x="36" y="682" width="722" height="404" rx="14" fill="' + (th.cardBgs ? cBg(3) : fill) + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="710" fill="' + txt + '" font-size="12.5" font-weight="700">KLEINE SCHRITTE, NOTIZEN &amp; ERFOLGE</text>'
        + sideTabs + '</svg>';
    }
    return '';
  }

  function buildTemplatePickerHtml(selectedId, selectedThemeId) {
    const activeTheme = selectedThemeId || 'classic';
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    let themeBar = '<div class="an-tpl-group-lbl">' + (isVi ? 'Bảng màu Pastel & Chế độ tối (áp dụng cho mọi mẫu)' : 'Farbstil · Pastel & Dark Mode (für alle Vorlagen)') + '</div>'
      + '<div class="an-theme-bar">';
    PAPER_THEMES.forEach(function (th) {
      themeBar += '<button type="button" class="an-theme-chip' + (th.id === activeTheme ? ' is-active' : '') + '" data-pick-theme="' + th.id + '">'
        + '<span class="an-theme-dot" style="background:' + th.swatch + '"></span>'
        + '<span>' + esc(th.name) + '</span>'
        + '</button>';
    });
    themeBar += '</div>';

    function renderGroup(groupKey, title) {
      let s = '<div class="an-tpl-group-lbl">' + title + '</div><div class="an-tpl-grid">';
      PAPER_TEMPLATES.filter(function (t) { return t.group === groupKey; }).forEach(function (t) {
        const active = t.id === selectedId ? ' is-active' : '';
        s += '<button type="button" class="an-tpl-card' + active + '" data-pick-tpl="' + t.id + '">'
          + '<span class="an-tpl-thumb" data-tpl-thumb="' + t.id + '">' + templateThumbSvg(t.id, activeTheme) + '</span>'
          + '<span class="an-tpl-name">' + esc(t.name) + '</span>'
          + '<span class="an-tpl-sub">' + esc(t.sub) + '</span>'
          + '</button>';
      });
      return s + '</div>';
    }
    return themeBar
      + renderGroup('basic', 'Standardpapier')
      + renderGroup('study', 'Lernvorlagen für Azubis')
      + renderGroup('planner', 'Digital Planner & Tracker');
  }

  /* ===== Modals (Add Year, Add Fach, New Notebook, Template Gallery) ===== */
  function openModal(title, bodyHtml, onConfirm, opts) {
    const modal = document.getElementById('anModal');
    const card = document.getElementById('anModalCard');
    const titleEl = document.getElementById('anModalTitle');
    const bodyEl = document.getElementById('anModalBody');
    const okBtn = document.getElementById('anModalOk');
    if (!modal || !titleEl || !bodyEl || !okBtn) return;

    if (card) card.classList.toggle('an-tpl-modal-card', !!(opts && opts.wide));
    okBtn.textContent = (opts && opts.okText) ? opts.okText : 'Erstellen';
    titleEl.textContent = title;
    bodyEl.innerHTML = bodyHtml;
    modal.classList.add('is-open');

    const firstInput = bodyEl.querySelector('input');
    if (firstInput) setTimeout(function () { firstInput.focus(); }, 40);

    okBtn.onclick = function () {
      if (onConfirm()) closeModal();
    };
  }

  function closeModal() {
    const modal = document.getElementById('anModal');
    if (modal) modal.classList.remove('is-open');
  }

  function openAddYearModal() {
    openModal('Neues Jahr / Neue Gruppe',
      '<div class="an-field"><label for="mYearName">Name</label><input id="mYearName" type="text" placeholder="z. B. 4. Jahr / Prüfungsvorbereitung"></div>'
      + '<div class="an-field"><label for="mYearSub">Kurzbeschreibung</label><input id="mYearSub" type="text" placeholder="z. B. Eigene Lernnotizen"></div>',
      function () {
        const name = (document.getElementById('mYearName').value || '').trim();
        const sub = (document.getElementById('mYearSub').value || '').trim();
        if (!name) { toast('Bitte einen Namen eingeben'); return false; }
        const id = uid('yr');
        state.years.push({ id: id, name: name, subtitle: sub || 'Eigene Gruppe', faecher: [] });
        activeYearId = id;
        activeFachId = null;
        scheduleSave(true);
        renderShelf();
        toast(name + ' hinzugefügt');
        return true;
      }
    );
  }

  function openAddFachModal() {
    const year = getYear(activeYearId);
    if (!year) return;
    openModal('Fach hinzufügen · ' + year.name,
      '<div class="an-field"><label for="mFachCode">Kürzel</label><input id="mFachCode" type="text" maxlength="14" placeholder="z. B. BfK-1, Küche, Wein"></div>'
      + '<div class="an-field"><label for="mFachName">Fachname</label><input id="mFachName" type="text" placeholder="z. B. Fachrechnen / Weinkunde"></div>'
      + '<div class="an-field"><label for="mFachDesc">Beschreibung (optional)</label><input id="mFachDesc" type="text" placeholder="z. B. Formeln, Arbeitsblätter"></div>',
      function () {
        const code = (document.getElementById('mFachCode').value || '').trim();
        const name = (document.getElementById('mFachName').value || '').trim();
        const desc = (document.getElementById('mFachDesc').value || '').trim();
        if (!code && !name) { toast('Bitte Kürzel oder Fachnamen eingeben'); return false; }
        year.faecher.push({
          id: uid('fach'),
          code: code || name.slice(0, 6).toUpperCase(),
          name: name || code,
          desc: desc || 'Eigenes Fach',
          icon: 'folder',
          isDefault: false
        });
        scheduleSave(true);
        renderShelf();
        toast('Fach ' + (code || name) + ' hinzugefügt');
        return true;
      }
    );
  }

  function openNewBookModal() {
    const found = findFach(activeFachId);
    if (!found) { toast('Bitte zuerst ein Fach öffnen'); return; }
    let pickedPaper = 'lined';
    let pickedTheme = 'classic';
    let pickedCover = 'bright';
    let pickedCoverColor = '#38BDF8';
    let showCover = true;
    let orientation = 'portrait';
    let activeTab = 'cover';

    function buildCoverSection() {
      let swatches = '<div class="an-cov-colors">';
      COVER_COLORS.forEach(function (c) {
        swatches += '<button type="button" class="an-cov-dot' + (c.id === pickedCoverColor ? ' is-active' : '') + '" data-cov-col="' + c.id + '" style="background:' + c.id + '" title="' + esc(c.name) + '"></button>';
      });
      swatches += '</div>';
      let cards = '<div class="an-cov-grid">';
      COVER_STYLES.forEach(function (st) {
        cards += '<button type="button" class="an-cov-card' + (st.id === pickedCover ? ' is-active' : '') + '" data-cov-style="' + st.id + '">'
          + '<span class="an-cov-thumb" data-cov-thumb="' + st.id + '">' + coverThumbSvg(st.id, pickedCoverColor, '') + '</span>'
          + '<span class="an-cov-name">' + esc(st.name) + '</span>'
          + '</button>';
      });
      cards += '</div>';
      return '<div class="an-tpl-group-lbl">Umschlagfarbe</div>' + swatches
        + '<div class="an-tpl-group-lbl">Umschlagvorlagen</div>' + cards;
    }

    const bodyHtml = '<div class="an-gn-newbook-top">'
      + '<div class="an-gn-newbook-previews">'
      + '<button type="button" class="an-gn-prev-tab is-active" data-nb-tab="cover">'
      + '<span class="an-gn-prev-lbl">UMSCHLAG</span>'
      + '<span class="an-gn-prev-box" id="anNbCoverPrev">' + coverThumbSvg(pickedCover, pickedCoverColor, '') + '</span>'
      + '</button>'
      + '<button type="button" class="an-gn-prev-tab" data-nb-tab="paper">'
      + '<span class="an-gn-prev-lbl">PAPIER</span>'
      + '<span class="an-gn-prev-box" id="anNbPaperPrev">' + templateThumbSvg(pickedPaper, pickedTheme) + '</span>'
      + '</button>'
      + '</div>'
      + '<div class="an-gn-newbook-fields">'
      + '<div class="an-field"><label for="mBookTitle">Titel</label><input id="mBookTitle" type="text" placeholder="z. B. LF 2 · Warenannahme &amp; FIFO"></div>'
      + '<div class="an-gn-newbook-row">'
      + '<label class="an-switch-row"><input type="checkbox" id="mBookShowCover" checked><span>Umschlag anzeigen</span></label>'
      + '<select id="mBookOrient" class="an-select-sm"><option value="portrait">Hochformat (A4)</option><option value="landscape">Querformat (A4)</option></select>'
      + '</div>'
      + '</div></div>'
      + '<div id="anNbPanelCover">' + buildCoverSection() + '</div>'
      + '<div id="anNbPanelPaper" style="display:none">' + buildTemplatePickerHtml(pickedPaper, pickedTheme) + '</div>';

    openModal('Neues Notizbuch · ' + found.fach.code,
      bodyHtml,
      function () {
        const title = (document.getElementById('mBookTitle').value || '').trim() || ('Notiz ' + found.fach.code + ' · ' + fmtDate(Date.now()));
        const sc = document.getElementById('mBookShowCover');
        const ori = document.getElementById('mBookOrient');
        showCover = sc ? sc.checked : true;
        orientation = ori ? ori.value : 'portrait';
        const book = createNotebook(found.fach.id, title, [{ id: uid('pg'), paper: pickedPaper, paperTheme: pickedTheme, bgImage: null, strokes: [], textBoxes: [] }]);
        book.kind = 'notebook';
        book.cover = pickedCover;
        book.coverColor = pickedCoverColor;
        book.showCover = showCover;
        book.orientation = orientation;
        scheduleSave(true);
        openEditor(book.id);
        return true;
      },
      { wide: true, okText: 'Notizbuch erstellen' }
    );
    const bodyEl = document.getElementById('anModalBody');
    if (bodyEl) {
      const pCov = document.getElementById('anNbPanelCover');
      const pPap = document.getElementById('anNbPanelPaper');
      const covPrev = document.getElementById('anNbCoverPrev');
      const papPrev = document.getElementById('anNbPaperPrev');

      bodyEl.querySelectorAll('[data-nb-tab]').forEach(function (t) {
        t.addEventListener('click', function () {
          activeTab = t.getAttribute('data-nb-tab') || 'cover';
          bodyEl.querySelectorAll('[data-nb-tab]').forEach(function (x) { x.classList.toggle('is-active', x === t); });
          if (pCov) pCov.style.display = activeTab === 'cover' ? '' : 'none';
          if (pPap) pPap.style.display = activeTab === 'paper' ? '' : 'none';
        });
      });

      function refreshCovers() {
        if (covPrev) covPrev.innerHTML = coverThumbSvg(pickedCover, pickedCoverColor, '');
        bodyEl.querySelectorAll('[data-cov-thumb]').forEach(function (el) {
          el.innerHTML = coverThumbSvg(el.getAttribute('data-cov-thumb') || 'bright', pickedCoverColor, '');
        });
      }
      bodyEl.querySelectorAll('[data-cov-col]').forEach(function (dot) {
        dot.addEventListener('click', function () {
          pickedCoverColor = dot.getAttribute('data-cov-col') || '#38BDF8';
          bodyEl.querySelectorAll('[data-cov-col]').forEach(function (d) { d.classList.toggle('is-active', d === dot); });
          refreshCovers();
        });
      });
      bodyEl.querySelectorAll('[data-cov-style]').forEach(function (card) {
        card.addEventListener('click', function () {
          pickedCover = card.getAttribute('data-cov-style') || 'bright';
          bodyEl.querySelectorAll('[data-cov-style]').forEach(function (c) { c.classList.toggle('is-active', c === card); });
          refreshCovers();
        });
      });
      bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (card) {
        card.addEventListener('click', function () {
          pickedPaper = card.getAttribute('data-pick-tpl') || 'lined';
          bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (c) {
            c.classList.toggle('is-active', c.getAttribute('data-pick-tpl') === pickedPaper);
          });
          if (papPrev) papPrev.innerHTML = templateThumbSvg(pickedPaper, pickedTheme);
        });
      });
      bodyEl.querySelectorAll('[data-pick-theme]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          pickedTheme = chip.getAttribute('data-pick-theme') || 'classic';
          bodyEl.querySelectorAll('[data-pick-theme]').forEach(function (c) {
            c.classList.toggle('is-active', c.getAttribute('data-pick-theme') === pickedTheme);
          });
          bodyEl.querySelectorAll('[data-tpl-thumb]').forEach(function (thEl) {
            thEl.innerHTML = templateThumbSvg(thEl.getAttribute('data-tpl-thumb') || 'lined', pickedTheme);
          });
          if (papPrev) papPrev.innerHTML = templateThumbSvg(pickedPaper, pickedTheme);
        });
      });
    }
  }

  function openNewWhiteboardModal() {
    const found = findFach(activeFachId);
    if (!found) { toast('Bitte zuerst ein Fach öffnen'); return; }
    let pickedWb = 'wb-swot';
    let pickedTheme = 'classic';

    let themeBar = '<div class="an-theme-bar">';
    PAPER_THEMES.forEach(function (th) {
      themeBar += '<button type="button" class="an-theme-chip' + (th.id === pickedTheme ? ' is-active' : '') + '" data-wb-theme="' + th.id + '">'
        + '<span class="an-theme-dot" style="background:' + th.swatch + '"></span>'
        + '<span>' + esc(th.name) + '</span></button>';
    });
    themeBar += '</div>';

    function wbGroup(key, title) {
      let s = '<div class="an-tpl-group-lbl">' + title + '</div><div class="an-wb-grid">';
      WHITEBOARD_TEMPLATES.filter(function (t) { return t.group === key; }).forEach(function (t) {
        s += '<button type="button" class="an-wb-card' + (t.id === pickedWb ? ' is-active' : '') + '" data-pick-wb="' + t.id + '">'
          + '<span class="an-wb-thumb" data-wb-thumb="' + t.id + '">' + whiteboardThumbSvg(t.id, pickedTheme) + '</span>'
          + '<span class="an-tpl-name">' + esc(t.name) + '</span>'
          + '<span class="an-tpl-sub">' + esc(t.sub) + '</span>'
          + '</button>';
      });
      return s + '</div>';
    }

    openModal('Neues Whiteboard · ' + found.fach.code,
      '<div class="an-field"><label for="mWbTitle">Name</label><input id="mWbTitle" type="text" placeholder="z. B. SWOT · Restaurantkonzept"></div>'
      + '<div class="an-tpl-group-lbl">Hintergrundfarbe</div>' + themeBar
      + wbGroup('basic', 'Leer')
      + wbGroup('collab', 'Zusammenarbeit')
      + wbGroup('plan', 'Planung &amp; Diagramme'),
      function () {
        const title = (document.getElementById('mWbTitle').value || '').trim() || (whiteboardLabel(pickedWb) + ' · ' + fmtDate(Date.now()));
        const book = createNotebook(found.fach.id, title, [{ id: uid('pg'), paper: pickedWb, paperTheme: pickedTheme, bgImage: null, strokes: [], textBoxes: [] }]);
        book.kind = 'whiteboard';
        book.orientation = 'landscape';
        scheduleSave(true);
        openEditor(book.id);
        return true;
      },
      { wide: true, okText: 'Whiteboard erstellen' }
    );
    const bodyEl = document.getElementById('anModalBody');
    if (bodyEl) {
      bodyEl.querySelectorAll('[data-pick-wb]').forEach(function (card) {
        card.addEventListener('click', function () {
          pickedWb = card.getAttribute('data-pick-wb') || 'wb-blank';
          bodyEl.querySelectorAll('[data-pick-wb]').forEach(function (c) { c.classList.toggle('is-active', c === card); });
        });
      });
      bodyEl.querySelectorAll('[data-wb-theme]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          pickedTheme = chip.getAttribute('data-wb-theme') || 'classic';
          bodyEl.querySelectorAll('[data-wb-theme]').forEach(function (c) { c.classList.toggle('is-active', c === chip); });
          bodyEl.querySelectorAll('[data-wb-thumb]').forEach(function (el) {
            el.innerHTML = whiteboardThumbSvg(el.getAttribute('data-wb-thumb') || 'wb-blank', pickedTheme);
          });
        });
      });
    }
  }

  function openTemplateGalleryModal() {
    const pg = getCurrentPage();
    if (!pg) return;
    let pickedPaper = pg.paper || 'lined';
    let pickedTheme = pg.paperTheme || 'classic';
    openModal('Papier- & Lernvorlagen',
      buildTemplatePickerHtml(pickedPaper, pickedTheme),
      function () {
        pg.paper = pickedPaper;
        pg.paperTheme = pickedTheme;
        const book = getBook(activeBookId);
        if (book) book.updatedAt = Date.now();
        if (pickedTheme === 'dark' && (penColor === '#1E293B' || penColor === '#0F172A' || penColor === '#000000')) {
          penColor = '#F8FAFC';
          syncToolbarUI();
        } else if (pickedTheme !== 'dark' && penColor === '#F8FAFC') {
          penColor = '#1E293B';
          syncToolbarUI();
        }
        renderEditorPage();
        scheduleSave(true);
        const thObj = getPaperTheme(pickedTheme);
        toast('Vorlage angewendet: ' + paperLabel(pickedPaper) + ' · ' + thObj.name);
        return true;
      },
      { wide: true, okText: 'Auf diese Seite anwenden' }
    );
    const bodyEl = document.getElementById('anModalBody');
    if (bodyEl) {
      bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (card) {
        card.addEventListener('click', function () {
          pickedPaper = card.getAttribute('data-pick-tpl') || 'lined';
          bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (c) {
            c.classList.toggle('is-active', c.getAttribute('data-pick-tpl') === pickedPaper);
          });
        });
      });
      bodyEl.querySelectorAll('[data-pick-theme]').forEach(function (chip) {
        chip.addEventListener('click', function () {
          pickedTheme = chip.getAttribute('data-pick-theme') || 'classic';
          bodyEl.querySelectorAll('[data-pick-theme]').forEach(function (c) {
            c.classList.toggle('is-active', c.getAttribute('data-pick-theme') === pickedTheme);
          });
          bodyEl.querySelectorAll('[data-tpl-thumb]').forEach(function (thEl) {
            thEl.innerHTML = templateThumbSvg(thEl.getAttribute('data-tpl-thumb') || 'lined', pickedTheme);
          });
        });
      });
    }
  }

  function createNotebook(fachId, title, pages) {
    const now = Date.now();
    const book = {
      id: uid('nb'),
      fachId: fachId,
      title: title,
      createdAt: now,
      updatedAt: now,
      pages: pages && pages.length ? pages : [{ id: uid('pg'), paper: 'lined', bgImage: null, strokes: [], textBoxes: [] }]
    };
    state.notebooks.unshift(book);
    scheduleSave(true);
    return book;
  }

  function ensurePdfJs() {
    if (w.pdfjsLib) return Promise.resolve(w.pdfjsLib);
    return new Promise(function (resolve, reject) {
      const s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      s.onload = function () {
        if (w.pdfjsLib) resolve(w.pdfjsLib);
        else reject(new Error('PDF.js konnte nicht initialisiert werden'));
      };
      s.onerror = function () { reject(new Error('PDF.js konnte nicht geladen werden (Internetverbindung prüfen)')); };
      document.head.appendChild(s);
    });
  }

  /* ===== PDF / Image Import (iOS Safari compatible, no cross-origin worker error) ===== */
  async function handleFileImport(file, mode) {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    const isImg = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(file.name || '');
    if (!isPdf && !isImg) {
      toast('Nur PDF oder Bilder (PNG/JPG/WEBP) werden unterstützt');
      return;
    }

    toast(isPdf ? 'PDF wird geöffnet...' : 'Bild wird geladen...');
    let newPages = [];

    try {
      if (isImg) {
        const dataUrl = await compressImageFile(file, 1400);
        if (mode === 'page' && activeBookId) {
          // Insert image directly onto current page as draggable & resizable object
          const pg = getCurrentPage();
          const book = getBook(activeBookId);
          if (!pg) return;
          pushUndo();
          pg.images = pg.images || [];
          const newImgId = uid('img');
          pg.images.push({
            id: newImgId,
            x: 110,
            y: 140,
            w: 360,
            rot: 0,
            isSticker: false,
            src: dataUrl
          });
          selectedImgId = newImgId;
          if (book) book.updatedAt = Date.now();
          renderTextBoxes(false);
          scheduleSave(true);
          toast('Bild eingefügt (ziehen & unten rechts skalieren)');
          return;
        }
        newPages.push({ id: uid('pg'), paper: 'blank', bgImage: dataUrl, strokes: [], textBoxes: [], stickies: [], images: [] });
      } else {
        const pdfjs = await ensurePdfJs();
        const buf = await file.arrayBuffer();
        const bytes = new Uint8Array(buf);
        // disableWorker: true prevents Safari cross-origin Web Worker SecurityError on HTTP LAN
        const loadingTask = pdfjs.getDocument({
          data: bytes,
          disableWorker: true,
          useWorkerFetch: false,
          isEvalSupported: false
        });
        const pdf = await loadingTask.promise;
        const maxPages = Math.min(pdf.numPages, 40);
        for (let i = 1; i <= maxPages; i++) {
          toast('PDF-Import: Seite ' + i + ' / ' + maxPages + '...');
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1.4 });
          const c = document.createElement('canvas');
          c.width = Math.round(vp.width);
          c.height = Math.round(vp.height);
          await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
          newPages.push({
            id: uid('pg'),
            paper: 'blank',
            bgImage: c.toDataURL('image/jpeg', 0.82),
            strokes: [],
            textBoxes: [],
            stickies: [],
            images: []
          });
        }
        if (pdf.numPages > 40) toast('Erste 40 Seiten der PDF für optimale Leistung importiert');
      }

      if (mode === 'book' && activeFachId) {
        const title = (file.name || 'Dokument').replace(/\.[^.]+$/, '');
        const book = createNotebook(activeFachId, title, newPages);
        openEditor(book.id);
        toast('Neues Notizbuch (' + newPages.length + ' Seiten) aus ' + file.name + ' erstellt');
      } else if (mode === 'page') {
        // ALWAYS auto-create new page(s) right after the current page for PDF imports
        const book = getBook(activeBookId);
        if (!book) return;
        const insertAt = activePageIdx + 1;
        book.pages.splice.apply(book.pages, [insertAt, 0].concat(newPages));
        activePageIdx = insertAt;
        book.updatedAt = Date.now();
        undoStack = [];
        redoStack = [];
        renderEditorPage();
        scheduleSave(true);
        toast(newPages.length + ' neue Seiten aus PDF erstellt');
      }
    } catch (err) {
      toast('Fehler beim Lesen der Datei: ' + (err && err.message ? err.message : 'Unbekannt'));
    }
  }

  function compressImageFile(file, maxDim) {
    return new Promise(function (resolve, reject) {
      const objUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = function () {
        try {
          let w0 = img.naturalWidth || img.width || 800;
          let h0 = img.naturalHeight || img.height || 600;
          if (w0 > maxDim || h0 > maxDim) {
            const r = Math.min(maxDim / w0, maxDim / h0);
            w0 = Math.round(w0 * r);
            h0 = Math.round(h0 * r);
          }
          const c = document.createElement('canvas');
          c.width = w0;
          c.height = h0;
          c.getContext('2d').drawImage(img, 0, 0, w0, h0);
          URL.revokeObjectURL(objUrl);
          resolve(c.toDataURL('image/jpeg', 0.85));
        } catch (e) {
          URL.revokeObjectURL(objUrl);
          reject(e);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        // Fallback to FileReader if objectURL failed
        const reader = new FileReader();
        reader.onerror = function () { reject(new Error('Bild konnte nicht gelesen werden')); };
        reader.onload = function () { resolve(reader.result); };
        reader.readAsDataURL(file);
      };
      img.src = objUrl;
    });
  }

  /* ===== EDITOR ENGINE ===== */
  function getCurrentPage() {
    const book = getBook(activeBookId);
    if (!book || !book.pages || !book.pages.length) return null;
    if (activePageIdx >= book.pages.length) activePageIdx = book.pages.length - 1;
    if (activePageIdx < 0) activePageIdx = 0;
    return book.pages[activePageIdx];
  }

  function openEditor(bookId) {
    const book = getBook(bookId);
    if (!book) return;
    activeBookId = bookId;
    activePageIdx = 0;
    undoStack = [];
    redoStack = [];
    selectedTboxId = null;

    const ed = document.getElementById('anEditor');
    if (ed) ed.classList.add('is-open');

    const titleEl = document.getElementById('anEdTitle');
    if (titleEl) titleEl.textContent = book.title;

    const badgeEl = document.getElementById('anEdBadge');
    const found = findFach(book.fachId);
    if (badgeEl) badgeEl.textContent = found ? (found.year.name + ' · ' + found.fach.code) : 'Note';

    fitZoomToStage();
    renderEditorPage();
    syncToolbarUI();
  }

  function closeEditor() {
    scheduleSave(true);
    const ed = document.getElementById('anEditor');
    if (ed) ed.classList.remove('is-open');
    activeBookId = null;
    renderShelf();
  }

  function fitZoomToStage() {
    const stage = document.getElementById('anStage');
    if (!stage) return;
    const avail = Math.max(300, stage.clientWidth - 36);
    zoom = Math.min(1, Math.max(0.45, Number((avail / PAGE_W).toFixed(2))));
    applyZoom();
  }

  function applyZoom() {
    const wrap = document.getElementById('anPageWrap');
    const lbl = document.getElementById('anZoomLbl');
    if (wrap) wrap.style.transform = 'scale(' + zoom + ')';
    if (lbl) lbl.textContent = Math.round(zoom * 100) + '%';
  }

  function clonePageContent(pg) {
    return JSON.stringify({
      strokes: pg.strokes || [],
      textBoxes: pg.textBoxes || [],
      stickies: pg.stickies || [],
      images: pg.images || [],
      bgImage: pg.bgImage || null,
      paper: pg.paper || 'lined'
    });
  }

  function pushUndo() {
    const pg = getCurrentPage();
    if (!pg) return;
    undoStack.push(clonePageContent(pg));
    if (undoStack.length > 30) undoStack.shift();
    redoStack = [];
    syncUndoRedoBtns();
  }

  function doUndo() {
    const pg = getCurrentPage();
    if (!pg || !undoStack.length) return;
    redoStack.push(clonePageContent(pg));
    const prev = JSON.parse(undoStack.pop());
    pg.strokes = prev.strokes;
    pg.textBoxes = prev.textBoxes;
    pg.stickies = prev.stickies || [];
    pg.images = prev.images || [];
    pg.bgImage = prev.bgImage;
    pg.paper = prev.paper;
    renderEditorPage();
    scheduleSave();
    syncUndoRedoBtns();
  }

  function doRedo() {
    const pg = getCurrentPage();
    if (!pg || !redoStack.length) return;
    undoStack.push(clonePageContent(pg));
    const next = JSON.parse(redoStack.pop());
    pg.strokes = next.strokes;
    pg.textBoxes = next.textBoxes;
    pg.stickies = next.stickies || [];
    pg.images = next.images || [];
    pg.bgImage = next.bgImage;
    pg.paper = next.paper;
    renderEditorPage();
    scheduleSave();
    syncUndoRedoBtns();
  }

  function syncUndoRedoBtns() {
    const u = document.getElementById('anUndoBtn');
    const r = document.getElementById('anRedoBtn');
    if (u) u.disabled = undoStack.length === 0;
    if (r) r.disabled = redoStack.length === 0;
  }

  function renderEditorPage() {
    const book = getBook(activeBookId);
    const pg = getCurrentPage();
    if (!book || !pg) return;

    syncPageDimsForBook(book);
    const wrap = document.getElementById('anPageWrap');
    const th = getPaperTheme(pg.paperTheme || 'classic');
    if (wrap) {
      wrap.setAttribute('data-paper', pg.paper || 'lined');
      wrap.setAttribute('data-paper-theme', th.id);
      wrap.style.backgroundColor = th.bg;
    }

    const tplLayer = document.getElementById('anTplLayer');
    if (tplLayer) {
      tplLayer.innerHTML = (book.kind === 'whiteboard' || String(pg.paper || '').indexOf('wb-') === 0)
        ? fullWhiteboardSvg(pg.paper || 'wb-blank', th.id)
        : fullPageTemplateSvg(pg.paper || 'lined', th.id);
    }

    const activePaperLbl = document.getElementById('anActivePaperLbl');
    if (activePaperLbl) {
      activePaperLbl.textContent = (book.kind === 'whiteboard' || String(pg.paper || '').indexOf('wb-') === 0)
        ? whiteboardLabel(pg.paper || 'wb-blank')
        : paperLabel(pg.paper || 'lined');
    }

    const srcBtn = document.getElementById('anEdSourceBtn');
    if (srcBtn) {
      srcBtn.style.display = book.sourceHash ? '' : 'none';
      srcBtn.setAttribute('data-source-hash', book.sourceHash || '');
    }

    const bgImg = document.getElementById('anBgImg');
    if (bgImg) {
      if (pg.bgImage) {
        bgImg.src = pg.bgImage;
        bgImg.style.display = 'block';
      } else {
        bgImg.removeAttribute('src');
        bgImg.style.display = 'none';
      }
    }

    const pageInfo = document.getElementById('anPageInfo');
    if (pageInfo) pageInfo.textContent = 'Seite ' + (activePageIdx + 1) + ' / ' + book.pages.length;

    const prevBtn = document.getElementById('anPrevPage');
    const nextBtn = document.getElementById('anNextPage');
    if (prevBtn) prevBtn.disabled = activePageIdx <= 0;
    renderThumbRail();
    if (nextBtn) nextBtn.disabled = activePageIdx >= book.pages.length - 1;

    redrawCanvas();
    renderTextBoxes();
    syncUndoRedoBtns();
  }

  /* ===== Canvas Rendering (Smooth Quadratic Ink & Multiply Highlighter) ===== */
  function redrawCanvas() {
    const canvas = document.getElementById('anCanvas');
    const pg = getCurrentPage();
    if (!canvas || !pg) return;

    const dpr = Math.min(w.devicePixelRatio || 1, 2);
    if (canvas.width !== PAGE_W * dpr || canvas.height !== PAGE_H * dpr) {
      canvas.width = PAGE_W * dpr;
      canvas.height = PAGE_H * dpr;
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, PAGE_W, PAGE_H);

    (pg.strokes || []).forEach(function (st) {
      drawStroke(ctx, st);
    });
    if (currentStroke) {
      drawStroke(ctx, currentStroke);
    }
  }

  function drawStroke(ctx, st) {
    const pts = st.pts || [];
    if (!pts.length) return;

    const nib = st.nib || (st.type === 'highlighter' ? 'highlighter' : 'ballpen');
    const baseSize = st.size || 3.5;
    const alpha = typeof st.opacity === 'number' ? st.opacity : 1;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = st.color || '#1E293B';
    ctx.fillStyle = st.color || '#1E293B';

    if (st.type === 'shape' && pts.length >= 2) {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = baseSize;
      drawShapeStroke(ctx, st.shape || 'line', pts[0], pts[pts.length - 1]);
      ctx.restore();
      return;
    }

    if (st.type === 'highlighter' || nib === 'highlighter') {
      ctx.globalAlpha = Math.min(0.35, alpha * 0.35);
      ctx.globalCompositeOperation = 'multiply';
      ctx.lineWidth = baseSize;
      strokeQuadratic(ctx, pts);
      ctx.restore();
      return;
    }

    if (nib === 'pencil') {
      ctx.globalAlpha = alpha * 0.58;
      ctx.lineWidth = baseSize;
      strokeQuadratic(ctx, pts);
      // Subtle second offset pass for soft graphite texture
      ctx.globalAlpha = alpha * 0.28;
      ctx.lineWidth = Math.max(1, baseSize * 0.65);
      ctx.translate(0.7, 0.5);
      strokeQuadratic(ctx, pts);
      ctx.restore();
      return;
    }

    if (nib === 'fountain' || nib === 'brush') {
      const pSens = (typeof st.pressure === 'number' ? st.pressure : 65) / 100;
      ctx.globalAlpha = alpha;
      drawVariableWidthStroke(ctx, pts, baseSize, nib, pSens);
      ctx.restore();
      return;
    }

    // Default: ballpen (clean constant width)
    ctx.globalAlpha = alpha;
    ctx.lineWidth = baseSize;
    strokeQuadratic(ctx, pts);
    ctx.restore();
  }

  function drawShapeStroke(ctx, kind, a, b) {
    ctx.beginPath();
    if (kind === 'line') {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else if (kind === 'arrow') {
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      const len = Math.max(12, (ctx.lineWidth || 3) * 4);
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - len * Math.cos(ang - Math.PI / 6), b.y - len * Math.sin(ang - Math.PI / 6));
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - len * Math.cos(ang + Math.PI / 6), b.y - len * Math.sin(ang + Math.PI / 6));
      ctx.stroke();
    } else if (kind === 'rect') {
      ctx.strokeRect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    } else if (kind === 'circle') {
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      const rx = Math.max(2, Math.abs(b.x - a.x) / 2);
      const ry = Math.max(2, Math.abs(b.y - a.y) / 2);
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'triangle') {
      const mx = (a.x + b.x) / 2;
      ctx.moveTo(mx, Math.min(a.y, b.y));
      ctx.lineTo(Math.max(a.x, b.x), Math.max(a.y, b.y));
      ctx.lineTo(Math.min(a.x, b.x), Math.max(a.y, b.y));
      ctx.closePath();
      ctx.stroke();
    }
  }

  function strokeQuadratic(ctx, pts) {
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, (ctx.lineWidth || 3) / 2, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) / 2;
      const my = (pts[i].y + pts[i + 1].y) / 2;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
    ctx.stroke();
  }

  function drawVariableWidthStroke(ctx, pts, baseSize, nib, pSens) {
    if (pts.length === 1) {
      ctx.beginPath();
      ctx.arc(pts[0].x, pts[0].y, baseSize * 0.5, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    const isBrush = nib === 'brush';
    const minFactor = isBrush ? Math.max(0.18, 1 - pSens * 0.82) : Math.max(0.35, 1 - pSens * 0.6);
    const maxFactor = isBrush ? (1 + pSens * 0.65) : (1 + pSens * 0.35);

    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const dist = Math.hypot(p1.x - p0.x, p1.y - p0.y);
      // Velocity-based + real stylus pressure modulation
      const hasRealPressure = typeof p1.p === 'number' && p1.p !== 0.5 && p1.p > 0.01;
      const velFactor = Math.max(0, Math.min(1, 1 - dist / 26));
      const pressureVal = hasRealPressure ? p1.p : velFactor;

      // Taper start & end subtly like fountain/brush nib
      const t = i / Math.max(1, pts.length - 1);
      const taperStart = Math.min(1, i / 3);
      const taperEnd = Math.min(1, (pts.length - 1 - i) / 3 + 0.35);
      const taper = Math.min(taperStart, taperEnd);

      const widthFactor = (minFactor + (maxFactor - minFactor) * pressureVal) * (0.45 + 0.55 * taper);
      ctx.lineWidth = Math.max(0.8, baseSize * widthFactor);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  function canvasPoint(e) {
    const canvas = document.getElementById('anCanvas');
    const rect = canvas.getBoundingClientRect();
    return {
      x: Number((((e.clientX - rect.left) / rect.width) * PAGE_W).toFixed(1)),
      y: Number((((e.clientY - rect.top) / rect.height) * PAGE_H).toFixed(1)),
      p: typeof e.pressure === 'number' && e.pressure > 0 ? Number(e.pressure.toFixed(2)) : 0.5
    };
  }

  function eraseNear(pt) {
    const pg = getCurrentPage();
    if (!pg || !pg.strokes || !pg.strokes.length) return;
    const radius = eraserSize || 20;
    const before = pg.strokes.length;
    pg.strokes = pg.strokes.filter(function (st) {
      return !(st.pts || []).some(function (p) {
        return Math.hypot(p.x - pt.x, p.y - pt.y) <= radius + (st.size || 3) / 2;
      });
    });
    if (pg.strokes.length !== before) {
      redrawCanvas();
      const book = getBook(activeBookId);
      if (book) book.updatedAt = Date.now();
      scheduleSave();
    }
  }

  function initCanvasEvents() {
    const canvas = document.getElementById('anCanvas');
    if (!canvas) return;

    // Prevent iOS/iPadOS Safari long-press text selection ("Copy All"), callout & accidental scroll while writing
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('selectstart', function (e) { e.preventDefault(); });
    canvas.addEventListener('touchstart', function (e) {
      if (tool === 'pan') return;
      // Single touch = drawing -> block Safari text-selection/callout/scroll.
      // 2+ fingers -> allow native pinch-zoom / 2-finger scroll!
      if (e.touches && e.touches.length === 1) {
        e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', function (e) {
      if (tool === 'pan') return;
      if (e.touches && e.touches.length === 1) {
        e.preventDefault();
      }
    }, { passive: false });

    let lastPenTime = 0;

    canvas.addEventListener('pointerdown', function (e) {
      if (tool === 'pan') return;
      if (e.button && e.button !== 0) return;

      // Basic Apple Pencil palm rejection: if stylus was just active, ignore stray finger palm touches for 600ms
      if (e.pointerType === 'pen') {
        lastPenTime = Date.now();
      } else if (e.pointerType === 'touch' && (Date.now() - lastPenTime) < 600) {
        return;
      }

      // If a second finger touches down mid-stroke (e.g., pinch-zoom), cancel current stroke cleanly
      if (isDrawing && activePointerId !== null && e.pointerId !== activePointerId) {
        isDrawing = false;
        currentStroke = null;
        activePointerId = null;
        redrawCanvas();
        return;
      }

      e.preventDefault();
      const pt = canvasPoint(e);
      if (tool === 'text') {
        addTextBox(pt.x, pt.y, '');
        return;
      }
      if (tool === 'sticky') {
        addStickyNote(pt.x, pt.y);
        return;
      }

      selectedTboxId = null;
      selectedImgId = null;
      syncTextBoxSelection();
      syncImgBoxSelection();

      activePointerId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      isDrawing = true;

      if (tool === 'eraser') {
        pushUndo();
        eraseNear(pt);
        return;
      }

      pushUndo();
      if (tool === 'shape') {
        currentStroke = {
          id: uid('st'),
          type: 'shape',
          shape: activeShape,
          color: penColor,
          size: penSize,
          opacity: penOpacity / 100,
          pts: [pt, pt]
        };
      } else {
        currentStroke = {
          id: uid('st'),
          type: tool === 'highlighter' ? 'highlighter' : 'pen',
          nib: tool === 'highlighter' ? 'highlighter' : penNib,
          color: penColor,
          size: tool === 'highlighter' ? Math.max(14, penSize * 4) : penSize,
          opacity: penOpacity / 100,
          pressure: penPressure,
          pts: [pt]
        };
      }
      redrawCanvas();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!isDrawing || e.pointerId !== activePointerId) return;
      e.preventDefault();
      const pt = canvasPoint(e);
      if (tool === 'eraser') {
        eraseNear(pt);
        return;
      }
      if (!currentStroke) return;
      const pts = currentStroke.pts;
      if ((straightLine || tool === 'shape') && tool !== 'eraser') {
        if (pts.length === 1) pts.push(pt);
        else pts[1] = pt;
        redrawCanvas();
        return;
      }
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.6) {
        // Apply stabilization smoothing (0..100%)
        const k = (penSmooth / 100) * 0.65;
        const smPt = (last && k > 0) ? {
          x: Number((last.x * k + pt.x * (1 - k)).toFixed(1)),
          y: Number((last.y * k + pt.y * (1 - k)).toFixed(1)),
          p: pt.p
        } : pt;
        pts.push(smPt);
        redrawCanvas();
      }
    });

    function finishStroke(e) {
      if (!isDrawing || (activePointerId !== null && e.pointerId !== activePointerId)) return;
      isDrawing = false;
      activePointerId = null;
      if (currentStroke) {
        const pg = getCurrentPage();
        const book = getBook(activeBookId);
        if (pg) {
          pg.strokes = pg.strokes || [];
          pg.strokes.push(currentStroke);
        }
        if (book) book.updatedAt = Date.now();
        currentStroke = null;
        redrawCanvas();
        scheduleSave();
      }
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }

  /* ===== Text Boxes (Editable, Draggable, Font Switching) ===== */
  function fontCss(fontKey) {
    if (fontKey === 'serif') return 'var(--font-serif-note)';
    if (fontKey === 'hand') return 'var(--font-hand)';
    if (fontKey === 'mono') return 'var(--font-mono)';
    return 'var(--font, "Urbanist", system-ui, sans-serif)';
  }

  function addTextBox(x, y, initialText) {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg) return;
    pushUndo();
    const tb = {
      id: uid('tb'),
      x: Math.max(20, Math.min(PAGE_W - 180, Math.round(x))),
      y: Math.max(20, Math.min(PAGE_H - 80, Math.round(y))),
      text: initialText || '',
      font: textCfg.font,
      size: textCfg.size,
      bold: textCfg.bold,
      italic: textCfg.italic,
      color: textCfg.color
    };
    pg.textBoxes = pg.textBoxes || [];
    pg.textBoxes.push(tb);
    if (book) book.updatedAt = Date.now();
    selectedTboxId = tb.id;
    renderTextBoxes(true);
    scheduleSave();
  }

  function renderTextBoxes(focusSelected) {
    const layer = document.getElementById('anTextLayer');
    const pg = getCurrentPage();
    if (!layer || !pg) return;

    layer.innerHTML = '';
    (pg.textBoxes || []).forEach(function (tb) {
      const box = document.createElement('div');
      box.className = 'an-tbox' + (tb.id === selectedTboxId ? ' is-selected' : '');
      box.setAttribute('data-tb', tb.id);
      box.style.left = tb.x + 'px';
      box.style.top = tb.y + 'px';

      const bar = document.createElement('div');
      bar.className = 'an-tbox__bar';
      bar.innerHTML = IC.move + '<span>Verschieben</span><button type="button" data-del-tb="' + esc(tb.id) + '" title="Textfeld löschen">' + IC.x + '</button>';

      const content = document.createElement('div');
      content.className = 'an-tbox__content';
      content.contentEditable = 'true';
      content.textContent = tb.text || '';
      content.style.fontFamily = fontCss(tb.font);
      content.style.fontSize = (tb.size || 18) + 'px';
      content.style.fontWeight = tb.bold ? '700' : '400';
      content.style.fontStyle = tb.italic ? 'italic' : 'normal';
      content.style.color = tb.color || '#0F172A';

      content.addEventListener('focus', function () {
        selectedTboxId = tb.id;
        textCfg = { font: tb.font || 'ui', size: tb.size || 18, bold: !!tb.bold, italic: !!tb.italic, color: tb.color || '#0F172A' };
        syncTextBoxSelection();
        syncTextBarUI();
      });

      content.addEventListener('input', function () {
        tb.text = content.textContent || '';
        const book = getBook(activeBookId);
        if (book) book.updatedAt = Date.now();
        scheduleSave();
      });

      // Dragging the textbox by its top bar
      bar.addEventListener('pointerdown', function (e) {
        if (e.target.closest('[data-del-tb]')) return;
        e.preventDefault();
        selectedTboxId = tb.id;
        syncTextBoxSelection();
        const startX = e.clientX, startY = e.clientY;
        const origX = tb.x, origY = tb.y;
        function onMove(ev) {
          tb.x = Math.max(8, Math.min(PAGE_W - 100, Math.round(origX + (ev.clientX - startX) / zoom)));
          tb.y = Math.max(8, Math.min(PAGE_H - 40, Math.round(origY + (ev.clientY - startY) / zoom)));
          box.style.left = tb.x + 'px';
          box.style.top = tb.y + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          scheduleSave();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
      });

      bar.querySelector('[data-del-tb]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        pg.textBoxes = pg.textBoxes.filter(function (item) { return item.id !== tb.id; });
        if (selectedTboxId === tb.id) selectedTboxId = null;
        renderTextBoxes();
        scheduleSave();
      });

      box.appendChild(bar);
      box.appendChild(content);
      layer.appendChild(box);

      if (focusSelected && tb.id === selectedTboxId) {
        setTimeout(function () { content.focus(); }, 20);
      }
    });

    // Also render Draggable Pastel Sticky Notes on the same overlay layer
    (pg.stickies || []).forEach(function (sn) {
      const card = document.createElement('div');
      card.className = 'an-sticky';
      card.style.left = sn.x + 'px';
      card.style.top = sn.y + 'px';
      card.style.background = sn.color || '#FEF08A';

      const head = document.createElement('div');
      head.className = 'an-sticky__head';
      head.innerHTML = '<span>Notiz</span><button type="button" data-del-sn="' + esc(sn.id) + '" title="Haftnotiz löschen">' + IC.x + '</button>';

      const body = document.createElement('div');
      body.className = 'an-sticky__body';
      body.contentEditable = 'true';
      body.textContent = sn.text || '';
      body.addEventListener('input', function () {
        sn.text = body.textContent || '';
        const book = getBook(activeBookId);
        if (book) book.updatedAt = Date.now();
        scheduleSave();
      });

      head.addEventListener('pointerdown', function (e) {
        if (e.target.closest('[data-del-sn]')) return;
        e.preventDefault();
        const sx = e.clientX, sy = e.clientY;
        const ox = sn.x, oy = sn.y;
        function onMove(ev) {
          sn.x = Math.max(8, Math.min(PAGE_W - 196, Math.round(ox + (ev.clientX - sx) / zoom)));
          sn.y = Math.max(8, Math.min(PAGE_H - 120, Math.round(oy + (ev.clientY - sy) / zoom)));
          card.style.left = sn.x + 'px';
          card.style.top = sn.y + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          scheduleSave();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
      });

      head.querySelector('[data-del-sn]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        pg.stickies = (pg.stickies || []).filter(function (item) { return item.id !== sn.id; });
        renderTextBoxes();
        scheduleSave();
      });

      card.appendChild(head);
      card.appendChild(body);
      layer.appendChild(card);
    });

    // Also render Draggable, Resizable & Rotatable Inserted Images / Stickers on the page
    const SVG_MINUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    const SVG_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>';
    const SVG_ROT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>';

    (pg.images || []).forEach(function (im) {
      const box = document.createElement('div');
      box.className = 'an-img-box'
        + (im.isSticker ? ' is-sticker' : '')
        + (im.id === selectedImgId ? ' is-selected' : '');
      box.setAttribute('data-img-id', im.id);
      box.style.left = im.x + 'px';
      box.style.top = im.y + 'px';
      box.style.width = (im.w || 360) + 'px';

      const bar = document.createElement('div');
      bar.className = 'an-img-box__bar';
      bar.innerHTML = ''
        + '<button type="button" data-img-smaller="' + esc(im.id) + '" title="Verkleinern">' + SVG_MINUS + '</button>'
        + '<button type="button" data-img-bigger="' + esc(im.id) + '" title="Vergrößern">' + SVG_PLUS + '</button>'
        + '<button type="button" data-img-rot="' + esc(im.id) + '" title="Drehen (+15°)">' + SVG_ROT + '</button>'
        + '<button type="button" data-del-img="' + esc(im.id) + '" title="Löschen">' + IC.x + '</button>';

      const imgEl = document.createElement('img');
      imgEl.src = im.src;
      imgEl.alt = im.isSticker ? 'Sticker' : 'Eingefügtes Bild';
      if (im.rot) imgEl.style.transform = 'rotate(' + im.rot + 'deg)';

      // Drag anywhere on the image/sticker box (except action buttons or corner handles) to reposition
      box.addEventListener('pointerdown', function (e) {
        if (e.target.closest('button') || e.target.closest('.an-img-box__resize')) return;
        e.preventDefault();
        e.stopPropagation();
        selectedImgId = im.id;
        selectedTboxId = null;
        syncTextBoxSelection();
        syncImgBoxSelection();
        const sx = e.clientX, sy = e.clientY;
        const ox = im.x, oy = im.y;
        let moved = false;
        function onMove(ev) {
          const dx = (ev.clientX - sx) / zoom;
          const dy = (ev.clientY - sy) / zoom;
          if (!moved && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
            pushUndo();
            moved = true;
          }
          im.x = Math.max(0, Math.min(PAGE_W - 24, Math.round(ox + dx)));
          im.y = Math.max(0, Math.min(PAGE_H - 24, Math.round(oy + dy)));
          box.style.left = im.x + 'px';
          box.style.top = im.y + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          w.removeEventListener('pointercancel', onUp);
          if (moved) scheduleSave();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
        w.addEventListener('pointercancel', onUp);
      });

      // 4 corner resize handles (nw, ne, sw, se)
      ['nw', 'ne', 'sw', 'se'].forEach(function (corner) {
        const handle = document.createElement('div');
        handle.className = 'an-img-box__resize an-img-box__resize--' + corner;
        handle.title = 'Ziehen zum Skalieren';
        handle.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          e.stopPropagation();
          selectedImgId = im.id;
          syncImgBoxSelection();
          pushUndo();
          const sx = e.clientX;
          const ox = im.x;
          const ow = im.w || 360;
          const fromLeft = corner === 'nw' || corner === 'sw';
          function onMove(ev) {
            const dx = (ev.clientX - sx) / zoom;
            const rawW = fromLeft ? (ow - dx) : (ow + dx);
            const nextW = Math.max(36, Math.min(PAGE_W - 16, Math.round(rawW)));
            if (fromLeft) {
              im.x = Math.max(0, Math.round(ox + (ow - nextW)));
              box.style.left = im.x + 'px';
            }
            im.w = nextW;
            box.style.width = im.w + 'px';
          }
          function onUp() {
            w.removeEventListener('pointermove', onMove);
            w.removeEventListener('pointerup', onUp);
            w.removeEventListener('pointercancel', onUp);
            scheduleSave();
          }
          w.addEventListener('pointermove', onMove);
          w.addEventListener('pointerup', onUp);
          w.addEventListener('pointercancel', onUp);
        });
        box.appendChild(handle);
      });

      // Quick +/-/rotate/delete buttons on floating mini bar
      bar.querySelector('[data-img-smaller]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        im.w = Math.max(36, Math.round((im.w || 140) - 24));
        box.style.width = im.w + 'px';
        scheduleSave();
      });
      bar.querySelector('[data-img-bigger]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        im.w = Math.min(PAGE_W - 16, Math.round((im.w || 140) + 24));
        box.style.width = im.w + 'px';
        scheduleSave();
      });
      bar.querySelector('[data-img-rot]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        im.rot = ((im.rot || 0) + 15) % 360;
        imgEl.style.transform = im.rot ? ('rotate(' + im.rot + 'deg)') : '';
        scheduleSave();
      });
      bar.querySelector('[data-del-img]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        pg.images = (pg.images || []).filter(function (item) { return item.id !== im.id; });
        if (selectedImgId === im.id) selectedImgId = null;
        renderTextBoxes(false);
        scheduleSave();
      });

      box.appendChild(bar);
      box.appendChild(imgEl);
      layer.appendChild(box);
    });

    syncTextBarUI();
  }

  function addStickyNote(x, y) {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg) return;
    pushUndo();
    pg.stickies = pg.stickies || [];
    pg.stickies.push({
      id: uid('sn'),
      x: Math.max(16, Math.min(PAGE_W - 210, Math.round(x - 90))),
      y: Math.max(16, Math.min(PAGE_H - 160, Math.round(y - 20))),
      color: stickyColor,
      text: ''
    });
    if (book) book.updatedAt = Date.now();
    renderTextBoxes(false);
    scheduleSave();
  }

  function syncTextBoxSelection() {
    document.querySelectorAll('#anTextLayer .an-tbox').forEach(function (el) {
      el.classList.toggle('is-selected', el.getAttribute('data-tb') === selectedTboxId);
    });
    syncTextBarUI();
  }

  function syncImgBoxSelection() {
    document.querySelectorAll('#anTextLayer .an-img-box').forEach(function (el) {
      el.classList.toggle('is-selected', el.getAttribute('data-img-id') === selectedImgId);
    });
  }

  function syncTextBarUI() {
    const fontSel = document.getElementById('anFontSelect');
    const sizeSel = document.getElementById('anFontSize');
    const boldBtn = document.getElementById('anFontBold');
    const italBtn = document.getElementById('anFontItalic');
    const textCol = document.getElementById('anTextColor');
    if (fontSel) fontSel.value = textCfg.font;
    if (sizeSel) sizeSel.value = String(textCfg.size);
    if (boldBtn) boldBtn.classList.toggle('is-active', !!textCfg.bold);
    if (italBtn) italBtn.classList.toggle('is-active', !!textCfg.italic);
    if (textCol) textCol.value = textCfg.color || '#0F172A';
  }

  function applyTextStyleToSelected() {
    const pg = getCurrentPage();
    if (!pg || !selectedTboxId) return;
    const tb = (pg.textBoxes || []).find(function (item) { return item.id === selectedTboxId; });
    if (!tb) return;
    tb.font = textCfg.font;
    tb.size = textCfg.size;
    tb.bold = textCfg.bold;
    tb.italic = textCfg.italic;
    tb.color = textCfg.color;
    renderTextBoxes(false);
    scheduleSave();
  }

  function syncToolbarUI() {
    document.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-tool') === tool);
    });
    const canvas = document.getElementById('anCanvas');
    if (canvas) {
      canvas.classList.toggle('mode-pan', tool === 'pan');
      canvas.classList.toggle('mode-text', tool === 'text');
      canvas.classList.toggle('mode-eraser', tool === 'eraser');
    }
    const textLayer = document.getElementById('anTextLayer');
    if (textLayer) {
      textLayer.classList.toggle('is-drawing', tool === 'pen' || tool === 'highlighter' || tool === 'eraser' || tool === 'shape');
    }
    document.querySelectorAll('[data-color]').forEach(function (sw) {
      sw.classList.toggle('is-active', sw.getAttribute('data-color') === penColor);
    });

    // Morph the AzubiNotes Floating Contextual Pill based on active tool
    const pillMap = {
      pen: 'anPillPen',
      highlighter: 'anPillHighlight',
      eraser: 'anPillEraser',
      text: 'anPillText',
      shape: 'anPillShape',
      sticky: 'anPillSticky'
    };
    const activePillId = pillMap[tool] || (selectedTboxId ? 'anPillText' : '');
    ['anPillPen', 'anPillHighlight', 'anPillEraser', 'anPillText', 'anPillShape', 'anPillSticky'].forEach(function (pid) {
      const el = document.getElementById(pid);
      if (el) el.classList.toggle('is-show', pid === activePillId);
    });

    syncTextBarUI();
  }

  function readImageAsDataUrl(file) {
    return compressImageFile(file, 1600);
  }

  /* ===== Render Any Page to High-Res PNG Data URL ===== */
  function loadImageAsync(src) {
    return new Promise(function (resolve) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  async function renderPageToDataUrl(pg) {
    const out = document.createElement('canvas');
    out.width = PAGE_W;
    out.height = PAGE_H;
    const ctx = out.getContext('2d');

    const th = getPaperTheme(pg.paperTheme || 'classic');
    ctx.fillStyle = th.bg || '#FFFDF8';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Draw paper pattern if no bgImage
    if (!pg.bgImage) {
      const svgStr = fullPageTemplateSvg(pg.paper || 'lined', th.id);
      if (svgStr) {
        const svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
        const tplImg = await loadImageAsync(svgUrl);
        if (tplImg) ctx.drawImage(tplImg, 0, 0, PAGE_W, PAGE_H);
      }
    } else {
      const bgImg = await loadImageAsync(pg.bgImage);
      if (bgImg) {
        const scale = Math.min(PAGE_W / bgImg.width, PAGE_H / bgImg.height);
        const dw = bgImg.width * scale, dh = bgImg.height * scale;
        ctx.drawImage(bgImg, (PAGE_W - dw) / 2, (PAGE_H - dh) / 2, dw, dh);
      }
    }

    // Draw inserted images
    const imgs = pg.images || [];
    for (let i = 0; i < imgs.length; i++) {
      const im = imgs[i];
      const loaded = await loadImageAsync(im.src);
      if (loaded) {
        const wPx = im.w || 260;
        const hPx = wPx * ((loaded.height || 1) / (loaded.width || 1));
        const xPx = im.x || 80;
        const yPx = im.y || 120;
        if (im.rot) {
          ctx.save();
          ctx.translate(xPx + wPx / 2, yPx + hPx / 2);
          ctx.rotate((im.rot * Math.PI) / 180);
          ctx.drawImage(loaded, -wPx / 2, -hPx / 2, wPx, hPx);
          ctx.restore();
        } else {
          ctx.drawImage(loaded, xPx, yPx, wPx, hPx);
        }
      }
    }

    // Draw strokes
    (pg.strokes || []).forEach(function (st) { drawStroke(ctx, st); });

    // Draw sticky notes
    (pg.stickyNotes || []).forEach(function (sn) {
      ctx.save();
      ctx.fillStyle = sn.color || '#FEF08A';
      ctx.fillRect(sn.x || 80, sn.y || 120, 196, 148);
      ctx.strokeStyle = 'rgba(15,25,45,0.14)';
      ctx.strokeRect(sn.x || 80, sn.y || 120, 196, 148);
      ctx.fillStyle = '#0b1220';
      ctx.font = '500 14px sans-serif';
      const lines = String(sn.text || '').split('\n');
      lines.forEach(function (ln, idx) {
        ctx.fillText(ln, (sn.x || 80) + 10, (sn.y || 120) + 34 + idx * 20, 176);
      });
      ctx.restore();
    });

    // Draw text boxes
    (pg.textBoxes || []).forEach(function (tb) {
      ctx.save();
      ctx.fillStyle = tb.color || '#0F172A';
      const fam = tb.font === 'serif' ? 'Georgia, serif' : (tb.font === 'mono' ? 'monospace' : (tb.font === 'hand' ? 'cursive' : 'sans-serif'));
      ctx.font = (tb.italic ? 'italic ' : '') + (tb.bold ? '700 ' : '400 ') + (tb.size || 18) + 'px ' + fam;
      const lines = String(tb.text || '').split('\n');
      lines.forEach(function (ln, idx) {
        ctx.fillText(ln, tb.x + 8, tb.y + (tb.size || 18) + 6 + idx * ((tb.size || 18) * 1.45));
      });
      ctx.restore();
    });

    return out.toDataURL('image/png');
  }

  /* ===== Export Current Page as PNG ===== */
  async function exportCurrentPagePNG() {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg || !book) return;
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    const dataUrl = await renderPageToDataUrl(pg);
    const a = document.createElement('a');
    a.download = (book.title || 'AzubiNote').replace(/[^\w\-]+/g, '_') + '_p' + (activePageIdx + 1) + '.png';
    a.href = dataUrl;
    a.click();
    toast(isVi ? ('Đã xuất ảnh PNG trang ' + (activePageIdx + 1)) : ('Seite ' + (activePageIdx + 1) + ' als PNG exportiert'));
  }

  /* ===== Export All Pages / Print Notebook (A4 PDF) ===== */
  async function exportOrPrintAllPages(mode) {
    const book = getBook(activeBookId);
    if (!book || !book.pages || !book.pages.length) return;
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    const host = document.getElementById('anPrintAllPages');
    if (!host) return;
    toast(isVi ? ('Đang chuẩn bị ' + book.pages.length + ' trang...') : ('Bereite ' + book.pages.length + ' Seiten vor...'));
    host.innerHTML = '';
    for (let i = 0; i < book.pages.length; i++) {
      const url = await renderPageToDataUrl(book.pages[i]);
      const wrap = document.createElement('div');
      wrap.className = 'an-print-page';
      const img = document.createElement('img');
      img.src = url;
      img.alt = 'Seite ' + (i + 1);
      wrap.appendChild(img);
      host.appendChild(wrap);
    }
    setTimeout(function () {
      w.print();
    }, 120);
  }

  /* ===== Share Current Page / Notebook (Web Share API + Fallback) ===== */
  async function shareCurrentNotebook() {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg || !book) return;
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    try {
      const dataUrl = await renderPageToDataUrl(pg);
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const fname = (book.title || 'AzubiNote').replace(/[^\w\-]+/g, '_') + '_p' + (activePageIdx + 1) + '.png';
      const file = new File([blob], fname, { type: 'image/png' });
      if (navigator.share && (!navigator.canShare || navigator.canShare({ files: [file] }))) {
        await navigator.share({
          title: book.title || 'AzubiNotes',
          text: (book.title || 'AzubiNotes') + ' (AzubiHub)',
          files: [file]
        });
        return;
      }
      if (navigator.share) {
        await navigator.share({ title: book.title || 'AzubiNotes', url: w.location.href });
        return;
      }
      // Fallback: download PNG
      const a = document.createElement('a');
      a.download = fname;
      a.href = dataUrl;
      a.click();
      toast(isVi ? 'Đã tải ảnh trang để chia sẻ' : 'Seite zum Teilen heruntergeladen');
    } catch (e) {
      if (e && e.name === 'AbortError') return;
      toast(isVi ? 'Không thể mở bảng chia sẻ' : 'Teilen nicht verfügbar');
    }
  }

  /* ===== FLOATING WIDGET 1: QUICK TRANSLATE (DE <-> VI) ===== */
  let trDir = 'de-vi'; // de-vi | vi-de
  let lastTranslation = '';

  function lookupOfflineDict(text, dir) {
    const q = text.trim().toLowerCase();
    if (!q) return null;
    for (let i = 0; i < OFFLINE_DICT.length; i++) {
      const de = OFFLINE_DICT[i][0];
      const vi = OFFLINE_DICT[i][1];
      if (dir === 'de-vi' && de.toLowerCase() === q) return vi;
      if (dir === 'vi-de' && vi.toLowerCase().includes(q)) return de;
    }
    return null;
  }

  async function runQuickTranslate() {
    const inp = document.getElementById('anTrInput');
    const out = document.getElementById('anTrOut');
    const meta = document.getElementById('anTrMeta');
    if (!inp || !out) return;
    const text = (inp.value || '').trim();
    if (!text) {
      out.textContent = 'Deutsches oder vietnamesisches Wort eingeben...';
      if (meta) meta.textContent = '';
      lastTranslation = '';
      return;
    }

    const offlineHit = lookupOfflineDict(text, trDir);
    if (offlineHit) {
      out.textContent = offlineHit;
      lastTranslation = text + ' → ' + offlineHit;
      if (meta) meta.textContent = 'AzubiHub Fachwörterbuch (Offline)';
      return;
    }

    out.textContent = 'Wird übersetzt...';
    if (meta) meta.textContent = '';
    const pair = trDir === 'de-vi' ? 'de|vi' : 'vi|de';
    try {
      const url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + encodeURIComponent(pair);
      const res = await fetch(url);
      const data = await res.json();
      const translated = data && data.responseData && data.responseData.translatedText;
      if (translated) {
        out.textContent = translated;
        lastTranslation = text + ' → ' + translated;
        if (meta) meta.textContent = 'Online-Übersetzung (' + (trDir === 'de-vi' ? 'DE → VI' : 'VI → DE') + ')';
      } else {
        out.textContent = 'Keine passende Übersetzung gefunden.';
      }
    } catch (_) {
      out.textContent = 'Offline — ohne Internetverbindung ist nur das integrierte Fachwörterbuch verfügbar.';
      if (meta) meta.textContent = 'Offline mode';
    }
  }

  function initTranslateWidget() {
    const widget = document.getElementById('anTranslateWidget');
    const toggleBtn = document.getElementById('anToggleTranslate');
    const closeBtn = document.getElementById('anTrClose');
    const swapBtn = document.getElementById('anTrSwap');
    const dirLbl = document.getElementById('anTrDirLbl');
    const goBtn = document.getElementById('anTrGo');
    const insertBtn = document.getElementById('anTrInsert');
    const inp = document.getElementById('anTrInput');

    if (toggleBtn && widget) {
      toggleBtn.addEventListener('click', function () {
        const open = widget.classList.toggle('is-open');
        toggleBtn.classList.toggle('is-active', open);
        if (open && inp) setTimeout(function () { inp.focus(); }, 40);
      });
    }
    if (closeBtn && widget) {
      closeBtn.addEventListener('click', function () {
        widget.classList.remove('is-open');
        if (toggleBtn) toggleBtn.classList.remove('is-active');
      });
    }
    if (swapBtn && dirLbl) {
      swapBtn.addEventListener('click', function () {
        trDir = trDir === 'de-vi' ? 'vi-de' : 'de-vi';
        dirLbl.textContent = trDir === 'de-vi' ? 'Deutsch → Vietnamesisch' : 'Vietnamesisch → Deutsch';
        runQuickTranslate();
      });
    }
    if (goBtn) goBtn.addEventListener('click', runQuickTranslate);
    if (inp) {
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          runQuickTranslate();
        }
      });
    }
    if (insertBtn) {
      insertBtn.addEventListener('click', function () {
        if (!lastTranslation) { toast('Noch keine Übersetzung zum Einfügen'); return; }
        addTextBox(80, 120, lastTranslation);
        toast('Übersetzung in die Notiz eingefügt');
      });
    }

    // Quick sample chips
    document.querySelectorAll('.an-tr-chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        if (inp) inp.value = ch.textContent;
        trDir = 'de-vi';
        if (dirLbl) dirLbl.textContent = 'Deutsch → Vietnamesisch';
        runQuickTranslate();
      });
    });

    makeWidgetDraggable(widget);
  }

  /* ===== FLOATING WIDGET 2: MINI CALCULATOR (+ Gastronomie VAT) ===== */
  let calcVal = '0';
  let calcExpr = '';
  let calcResetNext = false;

  function renderCalc() {
    const dVal = document.getElementById('anCalcVal');
    const dExpr = document.getElementById('anCalcExpr');
    if (dVal) dVal.textContent = calcVal;
    if (dExpr) dExpr.textContent = calcExpr;
  }

  function safeEval(exprStr) {
    const clean = String(exprStr || '').replace(/×/g, '*').replace(/÷/g, '/').replace(/,/g, '.').replace(/[^0-9+\-*/.() ]/g, '');
    if (!clean.trim()) return 0;
    const fn = new Function('return (' + clean + ')');
    const res = fn();
    if (typeof res !== 'number' || !isFinite(res)) return 0;
    return Math.round(res * 10000) / 10000;
  }

  function handleCalcKey(k) {
    if (k === 'C') {
      calcVal = '0';
      calcExpr = '';
      calcResetNext = false;
    } else if (k === 'BS') {
      calcVal = calcVal.length > 1 ? calcVal.slice(0, -1) : '0';
    } else if (k === '=') {
      try {
        const full = calcExpr ? (calcExpr + ' ' + calcVal) : calcVal;
        const r = safeEval(full);
        calcExpr = full + ' =';
        calcVal = String(r);
        calcResetNext = true;
      } catch (_) {
        calcVal = 'Fehler';
        calcResetNext = true;
      }
    } else if (['+', '-', '×', '÷'].includes(k)) {
      if (calcExpr && calcExpr.endsWith('=')) calcExpr = '';
      calcExpr = (calcExpr ? calcExpr + ' ' : '') + calcVal + ' ' + k;
      calcResetNext = true;
    } else if (k === '%') {
      const n = parseFloat(calcVal) || 0;
      calcVal = String(Math.round((n / 100) * 10000) / 10000);
    } else if (k === 'VAT7') {
      const n = parseFloat(calcVal) || 0;
      calcExpr = n + ' + 7% MwSt =';
      calcVal = String(Math.round(n * 1.07 * 100) / 100);
      calcResetNext = true;
    } else if (k === 'VAT19') {
      const n = parseFloat(calcVal) || 0;
      calcExpr = n + ' + 19% MwSt =';
      calcVal = String(Math.round(n * 1.19 * 100) / 100);
      calcResetNext = true;
    } else if (k === 'NET19') {
      const n = parseFloat(calcVal) || 0;
      calcExpr = n + ' ÷ 1.19 (Netto) =';
      calcVal = String(Math.round((n / 1.19) * 100) / 100);
      calcResetNext = true;
    } else if (k === '.') {
      if (calcResetNext) { calcVal = '0.'; calcResetNext = false; }
      else if (!calcVal.includes('.')) calcVal += '.';
    } else {
      if (calcResetNext || calcVal === '0' || calcVal === 'Fehler') {
        calcVal = k;
        calcResetNext = false;
      } else {
        calcVal += k;
      }
    }
    renderCalc();
  }

  function initCalcWidget() {
    const widget = document.getElementById('anCalcWidget');
    const toggleBtn = document.getElementById('anToggleCalc');
    const closeBtn = document.getElementById('anCalcClose');
    const insertBtn = document.getElementById('anCalcInsert');

    if (toggleBtn && widget) {
      toggleBtn.addEventListener('click', function () {
        const open = widget.classList.toggle('is-open');
        toggleBtn.classList.toggle('is-active', open);
      });
    }
    if (closeBtn && widget) {
      closeBtn.addEventListener('click', function () {
        widget.classList.remove('is-open');
        if (toggleBtn) toggleBtn.classList.remove('is-active');
      });
    }
    if (widget) {
      widget.querySelectorAll('[data-calc]').forEach(function (btn) {
        btn.addEventListener('click', function () { handleCalcKey(btn.getAttribute('data-calc')); });
      });
    }
    if (insertBtn) {
      insertBtn.addEventListener('click', function () {
        const txt = (calcExpr && calcExpr.endsWith('=')) ? (calcExpr + ' ' + calcVal) : calcVal;
        addTextBox(90, 160, txt);
        toast('Rechenergebnis in die Notiz eingefügt');
      });
    }
    makeWidgetDraggable(widget);
    renderCalc();
  }

  /* ===== PEN STUDIO (Nib Settings & Live Stroke Preview) ===== */
  const NIB_LABELS = {
    fountain: 'Füller',
    ballpen: 'Kugelschreiber',
    brush: 'Pinsel',
    pencil: 'Bleistift'
  };

  function setPenSize(val) {
    penSize = Math.max(1, Math.min(18, Number(val) || 3.5));
    const topRange = document.getElementById('anPenSize');
    const studioRange = document.getElementById('anStudioSize');
    const lbl = document.getElementById('anValSize');
    if (topRange) topRange.value = String(penSize);
    if (studioRange) studioRange.value = String(penSize);
    if (lbl) lbl.textContent = penSize + ' px';
    document.querySelectorAll('[data-size-preset]').forEach(function (b) {
      b.classList.toggle('is-active', Number(b.getAttribute('data-size-preset')) === penSize);
    });
    renderPenPreview();
  }

  function renderPenPreview() {
    const canvas = document.getElementById('anPenPreview');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w0 = canvas.width;
    const h0 = canvas.height;
    ctx.clearRect(0, 0, w0, h0);

    // Subtle baseline
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 25, 45, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(14, h0 / 2);
    ctx.lineTo(w0 - 14, h0 / 2);
    ctx.stroke();
    ctx.restore();

    // Generate a smooth calligraphic S-wave sample stroke
    const pts = [];
    const steps = 36;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = 22 + t * (w0 - 44);
      const y = straightLine ? (h0 / 2) : (h0 / 2 + Math.sin(t * Math.PI * 2.2) * 14);
      const p = 0.25 + 0.7 * Math.sin(t * Math.PI);
      pts.push({ x: x, y: y, p: p });
    }
    drawStroke(ctx, {
      type: 'pen',
      nib: penNib,
      color: penColor,
      size: penSize,
      opacity: penOpacity / 100,
      pressure: penPressure,
      pts: pts
    });
  }

  function initPenStudio() {
    const pop = document.getElementById('anPenPopover');
    const toggleBtn = document.getElementById('anTogglePenStudio');
    const closeBtn = document.getElementById('anPenClose');
    const activeNibLbl = document.getElementById('anActiveNibLbl');

    if (toggleBtn && pop) {
      toggleBtn.addEventListener('click', function () {
        const open = pop.classList.toggle('is-open');
        toggleBtn.classList.toggle('is-active', open);
        if (open) renderPenPreview();
      });
    }
    if (closeBtn && pop) {
      closeBtn.addEventListener('click', function () {
        pop.classList.remove('is-open');
        if (toggleBtn) toggleBtn.classList.remove('is-active');
      });
    }

    document.querySelectorAll('[data-nib]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        penNib = btn.getAttribute('data-nib') || 'fountain';
        tool = 'pen';
        document.querySelectorAll('[data-nib]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-nib') === penNib);
        });
        if (activeNibLbl) activeNibLbl.textContent = NIB_LABELS[penNib] || 'Stift';
        syncToolbarUI();
        renderPenPreview();
      });
    });

    document.querySelectorAll('[data-size-preset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        setPenSize(Number(btn.getAttribute('data-size-preset')));
      });
    });

    const studioSize = document.getElementById('anStudioSize');
    if (studioSize) {
      studioSize.addEventListener('input', function () { setPenSize(Number(studioSize.value)); });
    }

    const studioSmooth = document.getElementById('anStudioSmooth');
    const valSmooth = document.getElementById('anValSmooth');
    if (studioSmooth) {
      studioSmooth.addEventListener('input', function () {
        penSmooth = Number(studioSmooth.value) || 0;
        if (valSmooth) valSmooth.textContent = penSmooth + '%';
        renderPenPreview();
      });
    }

    const studioPress = document.getElementById('anStudioPress');
    const valPress = document.getElementById('anValPress');
    if (studioPress) {
      studioPress.addEventListener('input', function () {
        penPressure = Number(studioPress.value) || 0;
        if (valPress) valPress.textContent = penPressure + '%';
        renderPenPreview();
      });
    }

    const studioOp = document.getElementById('anStudioOpacity');
    const valOp = document.getElementById('anValOpacity');
    if (studioOp) {
      studioOp.addEventListener('input', function () {
        penOpacity = Number(studioOp.value) || 100;
        if (valOp) valOp.textContent = penOpacity + '%';
        renderPenPreview();
      });
    }

    const straightCb = document.getElementById('anStraightLine');
    if (straightCb) {
      straightCb.addEventListener('change', function () {
        straightLine = !!straightCb.checked;
        renderPenPreview();
      });
    }

    makeWidgetDraggable(pop);
    renderPenPreview();
  }

  /* ===== Draggable Floating Widgets ===== */
  function makeWidgetDraggable(widget) {
    if (!widget) return;
    const head = widget.querySelector('.an-widget__head');
    if (!head) return;
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const rect = widget.getBoundingClientRect();
      const offX = e.clientX - rect.left;
      const offY = e.clientY - rect.top;
      widget.style.right = 'auto';
      widget.style.bottom = 'auto';
      widget.style.left = rect.left + 'px';
      widget.style.top = rect.top + 'px';

      function onMove(ev) {
        const nx = Math.max(8, Math.min(w.innerWidth - rect.width - 8, ev.clientX - offX));
        const ny = Math.max(8, Math.min(w.innerHeight - 60, ev.clientY - offY));
        widget.style.left = nx + 'px';
        widget.style.top = ny + 'px';
      }
      function onUp() {
        w.removeEventListener('pointermove', onMove);
        w.removeEventListener('pointerup', onUp);
      }
      w.addEventListener('pointermove', onMove);
      w.addEventListener('pointerup', onUp);
    });
  }

  /* ===== Bind Global & Editor Controls ===== */
  function bindEvents() {
    // Sync theme with AzubiHub
    try {
      const savedTheme = localStorage.getItem('azubi_cirrel_theme');
      if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');
    } catch (_) {}

    const themeBtn = document.getElementById('anThemeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function (e) {
        if (w.CirrelShell && typeof w.CirrelShell.toggleTheme === 'function') {
          w.CirrelShell.toggleTheme(e);
          return;
        }
        const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
        const next = cur === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        try { localStorage.setItem('azubi_cirrel_theme', next); } catch (_) {}
      });
    }

    const searchInp = document.getElementById('anSearchInput');
    if (searchInp) {
      searchInp.addEventListener('input', function () {
        searchQuery = searchInp.value || '';
        renderShelf();
      });
    }

    // Modal close
    const modal = document.getElementById('anModal');
    const modalCancel = document.getElementById('anModalCancel');
    const modalClose = document.getElementById('anModalClose');
    if (modalCancel) modalCancel.addEventListener('click', closeModal);
    if (modalClose) modalClose.addEventListener('click', closeModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

    // File import inputs (separated for iOS Safari)
    const fBook = document.getElementById('anFileInputBook');
    if (fBook) fBook.addEventListener('change', function () { handleFileImport(fBook.files[0], 'book'); });
    const fImg = document.getElementById('anFileInputImg');
    if (fImg) fImg.addEventListener('change', function () { handleFileImport(fImg.files[0], 'page'); });
    const fPdf = document.getElementById('anFileInputPdf');
    if (fPdf) fPdf.addEventListener('change', function () { handleFileImport(fPdf.files[0], 'page'); });

    // Editor Topbar
    const edBack = document.getElementById('anEdBack');
    if (edBack) edBack.addEventListener('click', closeEditor);

    const edTitle = document.getElementById('anEdTitle');
    if (edTitle) {
      edTitle.addEventListener('click', function () {
        const book = getBook(activeBookId);
        if (!book) return;
        const next = prompt('Notizbuch umbenennen:', book.title);
        if (next && next.trim()) {
          book.title = next.trim();
          book.updatedAt = Date.now();
          edTitle.textContent = book.title;
          scheduleSave(true);
        }
      });
    }

    const impPageBtn = document.getElementById('anImportBgBtn');
    if (impPageBtn) impPageBtn.addEventListener('click', function () {
      if (fImg) { fImg.value = ''; fImg.click(); }
    });

    const impPdfBtn = document.getElementById('anImportPdfBtn');
    if (impPdfBtn) impPdfBtn.addEventListener('click', function () {
      if (fPdf) { fPdf.value = ''; fPdf.click(); }
    });

    const expBtn = document.getElementById('anExportPng');
    if (expBtn) expBtn.addEventListener('click', exportCurrentPagePNG);

    // Drawing tools
    document.querySelectorAll('[data-tool]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        tool = btn.getAttribute('data-tool');
        if (tool !== 'text') selectedTboxId = null;
        syncToolbarUI();
        syncTextBoxSelection();
      });
    });

    // Ink swatches + custom color
    document.querySelectorAll('[data-color]').forEach(function (sw) {
      sw.addEventListener('click', function () {
        penColor = sw.getAttribute('data-color');
        const picker = document.getElementById('anCustomColor');
        if (picker) picker.value = penColor;
        textCfg.color = penColor;
        applyTextStyleToSelected();
        syncToolbarUI();
        renderPenPreview();
      });
    });

    const customPicker = document.getElementById('anCustomColor');
    if (customPicker) {
      customPicker.addEventListener('input', function () {
        penColor = customPicker.value;
        textCfg.color = penColor;
        applyTextStyleToSelected();
        syncToolbarUI();
        renderPenPreview();
      });
    }

    const sizeRange = document.getElementById('anPenSize');
    if (sizeRange) {
      sizeRange.addEventListener('input', function () {
        setPenSize(Number(sizeRange.value) || 3.5);
      });
    }

    initPenStudio();

    const undoBtn = document.getElementById('anUndoBtn');
    const redoBtn = document.getElementById('anRedoBtn');
    if (undoBtn) undoBtn.addEventListener('click', doUndo);
    if (redoBtn) redoBtn.addEventListener('click', doRedo);

    const clearBtn = document.getElementById('anClearPage');
    if (clearBtn) {
      clearBtn.addEventListener('click', function () {
        const pg = getCurrentPage();
        if (!pg) return;
        if (!confirm('Alle Zeichnungen, Texte und Haftnotizen auf dieser Seite löschen?')) return;
        pushUndo();
        pg.strokes = [];
        pg.textBoxes = [];
        pg.stickies = [];
        pg.images = [];
        renderEditorPage();
        scheduleSave(true);
      });
    }

    // Eraser size pill buttons
    document.querySelectorAll('[data-eraser-size]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        eraserSize = Number(btn.getAttribute('data-eraser-size')) || 20;
        document.querySelectorAll('[data-eraser-size]').forEach(function (b) {
          b.classList.toggle('is-active', Number(b.getAttribute('data-eraser-size')) === eraserSize);
        });
      });
    });

    // Shape pill buttons
    document.querySelectorAll('[data-shape]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeShape = btn.getAttribute('data-shape') || 'line';
        document.querySelectorAll('[data-shape]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-shape') === activeShape);
        });
      });
    });

    // Sticky note pastel color buttons
    document.querySelectorAll('[data-sticky-color]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        stickyColor = btn.getAttribute('data-sticky-color') || '#FEF08A';
        document.querySelectorAll('[data-sticky-color]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-sticky-color') === stickyColor);
        });
      });
    });

    // Text pill color picker
    const textCol = document.getElementById('anTextColor');
    if (textCol) {
      textCol.addEventListener('input', function () {
        textCfg.color = textCol.value;
        applyTextStyleToSelected();
      });
    }

    // Accessories dropdown menu (Phụ kiện)
    const accBtn = document.getElementById('anToggleAcc');
    const accMenu = document.getElementById('anAccMenu');
    if (accBtn && accMenu) {
      accBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = accMenu.classList.toggle('is-open');
        accBtn.classList.toggle('is-active', open);
      });
      document.addEventListener('click', function (e) {
        if (!accMenu.contains(e.target) && !accBtn.contains(e.target)) {
          accMenu.classList.remove('is-open');
          accBtn.classList.remove('is-active');
        }
      });
    }
    const accTr = document.getElementById('anAccTranslate');
    if (accTr) accTr.addEventListener('click', function () {
      if (accMenu) accMenu.classList.remove('is-open');
      if (accBtn) accBtn.classList.remove('is-active');
      const b = document.getElementById('anToggleTranslate');
      if (b) b.click();
    });
    const accCalc = document.getElementById('anAccCalc');
    if (accCalc) accCalc.addEventListener('click', function () {
      if (accMenu) accMenu.classList.remove('is-open');
      if (accBtn) accBtn.classList.remove('is-active');
      const b = document.getElementById('anToggleCalc');
      if (b) b.click();
    });
    const accRuler = document.getElementById('anAccRuler');
    if (accRuler) accRuler.addEventListener('click', function () {
      straightLine = !straightLine;
      const cb = document.getElementById('anStraightLine');
      if (cb) cb.checked = straightLine;
      const lbl = document.getElementById('anAccRulerLbl');
      if (lbl) lbl.textContent = straightLine ? 'Lineal (Aktiv)' : 'Lineal (Gerade Linien)';
      accRuler.classList.toggle('is-active', straightLine);
      toast(straightLine ? 'Lineal-Modus aktiviert (gerade Linien)' : 'Lineal-Modus deaktiviert');
      if (accMenu) accMenu.classList.remove('is-open');
      if (accBtn) accBtn.classList.remove('is-active');
    });
    const accTpl = document.getElementById('anAccTpl');
    if (accTpl) accTpl.addEventListener('click', function () {
      if (accMenu) accMenu.classList.remove('is-open');
      if (accBtn) accBtn.classList.remove('is-active');
      openTemplateGalleryModal();
    });
    const accGest = document.getElementById('anAccGestures');
    if (accGest) accGest.addEventListener('click', function () {
      if (accMenu) accMenu.classList.remove('is-open');
      if (accBtn) accBtn.classList.remove('is-active');
      openModal('Fingergesten auf iPad / iPhone',
        '<div style="display:flex;flex-direction:column;gap:10px;font-size:.88rem;line-height:1.5">'
        + '<div><strong>2 Finger Doppeltipp:</strong> Rückgängig (Undo)</div>'
        + '<div><strong>3 Finger Doppeltipp:</strong> Wiederholen (Redo)</div>'
        + '<div><strong>3 Finger nach links wischen:</strong> Nächste Seite</div>'
        + '<div><strong>3 Finger nach rechts wischen:</strong> Vorherige Seite</div>'
        + '<div><strong>2 Finger zusammenziehen / spreizen:</strong> Verkleinern / Vergrößern</div>'
        + '</div>',
        function () { return true; },
        { okText: 'Verstanden' }
      );
    });

    // Text style bar
    const fontSel = document.getElementById('anFontSelect');
    const sizeSel = document.getElementById('anFontSize');
    const boldBtn = document.getElementById('anFontBold');
    const italBtn = document.getElementById('anFontItalic');
    if (fontSel) fontSel.addEventListener('change', function () { textCfg.font = fontSel.value; applyTextStyleToSelected(); });
    if (sizeSel) sizeSel.addEventListener('change', function () { textCfg.size = Number(sizeSel.value) || 18; applyTextStyleToSelected(); });
    if (boldBtn) boldBtn.addEventListener('click', function () { textCfg.bold = !textCfg.bold; boldBtn.classList.toggle('is-active', textCfg.bold); applyTextStyleToSelected(); });
    if (italBtn) italBtn.addEventListener('click', function () { textCfg.italic = !textCfg.italic; italBtn.classList.toggle('is-active', textCfg.italic); applyTextStyleToSelected(); });

    // Template gallery trigger
    const tplBtn = document.getElementById('anOpenTplGallery');
    if (tplBtn) tplBtn.addEventListener('click', openTemplateGalleryModal);

    // ===== AzubiNotes Popovers: Add Page & Share/Export =====
    let addPagePos = 'after'; // 'before' | 'after' | 'last'
    const addPopBtn = document.getElementById('anToggleAddPagePop');
    const addPop = document.getElementById('anAddPagePop');
    const sharePopBtn = document.getElementById('anToggleSharePop');
    const sharePop = document.getElementById('anSharePop');

    function closeGnPopovers() {
      if (addPop) addPop.classList.remove('is-open');
      if (addPopBtn) addPopBtn.classList.remove('is-active');
      if (sharePop) sharePop.classList.remove('is-open');
      if (sharePopBtn) sharePopBtn.classList.remove('is-active');
    }

    function insertPagesAtPos(newPages) {
      const book = getBook(activeBookId);
      if (!book || !newPages || !newPages.length) return;
      let idx = book.pages.length;
      if (addPagePos === 'before') idx = Math.max(0, activePageIdx);
      else if (addPagePos === 'after') idx = Math.min(book.pages.length, activePageIdx + 1);
      else idx = book.pages.length;
      book.pages.splice.apply(book.pages, [idx, 0].concat(newPages));
      activePageIdx = idx;
      book.updatedAt = Date.now();
      renderEditorPage();
      scheduleSave(true);
      const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
      toast(isVi
        ? ('Đã thêm ' + newPages.length + ' trang mới')
        : (newPages.length === 1 ? ('Seite ' + (idx + 1) + ' eingefügt') : (newPages.length + ' Seiten eingefügt')));
    }

    function refreshCurTplThumb() {
      const thumb = document.getElementById('anCurTplThumb');
      const pg = getCurrentPage();
      if (!thumb || !pg) return;
      if (pg.bgImage) {
        thumb.innerHTML = '<img src="' + pg.bgImage + '" alt="">';
      } else {
        thumb.innerHTML = templateThumbSvg(pg.paper || 'lined');
      }
    }

    if (addPopBtn && addPop) {
      addPopBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = !addPop.classList.contains('is-open');
        closeGnPopovers();
        if (accMenu) accMenu.classList.remove('is-open');
        if (accBtn) accBtn.classList.remove('is-active');
        if (willOpen) {
          refreshCurTplThumb();
          addPop.classList.add('is-open');
          addPopBtn.classList.add('is-active');
        }
      });
    }
    if (sharePopBtn && sharePop) {
      sharePopBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        const willOpen = !sharePop.classList.contains('is-open');
        closeGnPopovers();
        if (accMenu) accMenu.classList.remove('is-open');
        if (accBtn) accBtn.classList.remove('is-active');
        if (willOpen) {
          sharePop.classList.add('is-open');
          sharePopBtn.classList.add('is-active');
        }
      });
    }
    document.addEventListener('click', function (e) {
      if (addPop && addPop.classList.contains('is-open') && !addPop.contains(e.target) && (!addPopBtn || !addPopBtn.contains(e.target))) {
        addPop.classList.remove('is-open');
        if (addPopBtn) addPopBtn.classList.remove('is-active');
      }
      if (sharePop && sharePop.classList.contains('is-open') && !sharePop.contains(e.target) && (!sharePopBtn || !sharePopBtn.contains(e.target))) {
        sharePop.classList.remove('is-open');
        if (sharePopBtn) sharePopBtn.classList.remove('is-active');
      }
    });

    // Position segmented control (Before / After / Last)
    document.querySelectorAll('#anAddPosSeg [data-add-pos]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        addPagePos = btn.getAttribute('data-add-pos') || 'after';
        document.querySelectorAll('#anAddPosSeg [data-add-pos]').forEach(function (b) {
          b.classList.toggle('is-active', b.getAttribute('data-add-pos') === addPagePos);
        });
      });
    });

    // Quick recent templates (Current / Blank / Grid)
    document.querySelectorAll('#anAddRecentRow [data-quick-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const mode = btn.getAttribute('data-quick-tpl');
        const curPg = getCurrentPage();
        const paper = mode === 'current' ? ((curPg && curPg.paper) || 'lined') : mode;
        insertPagesAtPos([{ id: uid('pg'), paper: paper, bgImage: null, strokes: [], textBoxes: [], stickyNotes: [], images: [] }]);
        closeGnPopovers();
      });
    });

    // Add from full template gallery (inserts new page at selected position)
    const popFromTpl = document.getElementById('anPopAddFromTpl');
    if (popFromTpl) popFromTpl.addEventListener('click', function () {
      closeGnPopovers();
      const curPg = getCurrentPage();
      let pickedPaper = (curPg && curPg.paper) || 'lined';
      const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
      openModal(
        isVi ? 'Thêm trang từ mẫu giấy' : 'Seite aus Vorlage hinzufügen',
        buildTemplatePickerHtml(pickedPaper),
        function () {
          insertPagesAtPos([{ id: uid('pg'), paper: pickedPaper, bgImage: null, strokes: [], textBoxes: [], stickyNotes: [], images: [] }]);
          return true;
        },
        { wide: true, okText: isVi ? 'Thêm trang' : 'Seite hinzufügen' }
      );
      const bodyEl = document.getElementById('anModalBody');
      if (bodyEl) {
        bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (card) {
          card.addEventListener('click', function () {
            pickedPaper = card.getAttribute('data-pick-tpl') || 'lined';
            bodyEl.querySelectorAll('[data-pick-tpl]').forEach(function (c) {
              c.classList.toggle('is-active', c.getAttribute('data-pick-tpl') === pickedPaper);
            });
          });
        });
      }
    });

    // Add Page -> Image / Camera / Import File
    async function addImageFileAsNewPage(file) {
      if (!file) return;
      try {
        const dataUrl = await readImageAsDataUrl(file);
        insertPagesAtPos([{ id: uid('pg'), paper: 'blank', bgImage: dataUrl, strokes: [], textBoxes: [], stickyNotes: [], images: [] }]);
      } catch (e) {
        toast((e && e.message) || 'Bild konnte nicht geladen werden');
      }
    }

    const popAddImg = document.getElementById('anPopAddImg');
    const addImgInp = document.getElementById('anFileInputAddPageImg');
    if (popAddImg && addImgInp) {
      popAddImg.addEventListener('click', function () { closeGnPopovers(); addImgInp.value = ''; addImgInp.click(); });
      addImgInp.addEventListener('change', function () { if (addImgInp.files[0]) addImageFileAsNewPage(addImgInp.files[0]); });
    }

    const popAddCam = document.getElementById('anPopAddCam');
    const addCamInp = document.getElementById('anFileInputCamera');
    if (popAddCam && addCamInp) {
      popAddCam.addEventListener('click', function () { closeGnPopovers(); addCamInp.value = ''; addCamInp.click(); });
      addCamInp.addEventListener('change', function () { if (addCamInp.files[0]) addImageFileAsNewPage(addCamInp.files[0]); });
    }

    // ===== Document Scanner Studio (iPhone / iPad / Mac) =====
    let scanQueue = []; // [{ img, rawUrl, mode: 'bw'|'color'|'orig', rot: 0, contrast: 35, processedUrl }]
    let scanActiveIdx = 0;

    function processScanCanvas(item, targetCanvas) {
      if (!item || !item.img) return '';
      const img = item.img;
      const rot = ((item.rot || 0) % 360 + 360) % 360;
      const swap = (rot === 90 || rot === 270);
      const maxDim = 1500;
      let w0 = img.naturalWidth || img.width || 800;
      let h0 = img.naturalHeight || img.height || 1000;
      const scale = Math.min(1, maxDim / Math.max(w0, h0));
      w0 = Math.round(w0 * scale);
      h0 = Math.round(h0 * scale);

      const c = targetCanvas || document.createElement('canvas');
      c.width = swap ? h0 : w0;
      c.height = swap ? w0 : h0;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate(rot * Math.PI / 180);
      ctx.drawImage(img, -w0 / 2, -h0 / 2, w0, h0);
      ctx.restore();

      const mode = item.mode || 'bw';
      if (mode !== 'orig') {
        const imgData = ctx.getImageData(0, 0, c.width, c.height);
        const d = imgData.data;
        const boost = Number(item.contrast != null ? item.contrast : 35); // 0..80
        // Adaptive white-point & contrast stretch to turn gray paper crisp white
        const whiteCut = Math.max(140, 232 - boost * 0.9);
        const blackCut = Math.min(115, 22 + boost * 0.75);
        const span = Math.max(20, whiteCut - blackCut);
        if (mode === 'bw') {
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            let v = ((lum - blackCut) / span) * 255;
            if (v > 218) v = 255;
            else if (v < 0) v = 0;
            d[i] = d[i + 1] = d[i + 2] = v;
          }
        } else {
          // Color document scan: whiten background, keep ink colors vivid
          for (let i = 0; i < d.length; i += 4) {
            const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
            if (lum >= whiteCut) {
              d[i] = d[i + 1] = d[i + 2] = 255;
            } else {
              for (let ch = 0; ch < 3; ch++) {
                let v = ((d[i + ch] - blackCut * 0.6) / span) * 255;
                d[i + ch] = v < 0 ? 0 : (v > 255 ? 255 : v);
              }
            }
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      item.processedUrl = c.toDataURL('image/jpeg', 0.88);
      return item.processedUrl;
    }

    function openScanStudioModal() {
      const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
      const item = scanQueue[scanActiveIdx];
      if (!item) return;

      const bodyHtml =
        '<div class="an-scan-preview"><canvas id="anScanCanvas"></canvas></div>'
        + '<div class="an-scan-controls">'
          + '<div class="an-scan-modes">'
            + '<button type="button" class="an-scan-mode-btn' + (item.mode === 'bw' ? ' is-active' : '') + '" data-scan-mode="bw">' + (isVi ? 'Scan Đen Trắng' : 'Scan S/W') + '</button>'
            + '<button type="button" class="an-scan-mode-btn' + (item.mode === 'color' ? ' is-active' : '') + '" data-scan-mode="color">' + (isVi ? 'Scan Màu nét' : 'Scan Farbe') + '</button>'
            + '<button type="button" class="an-scan-mode-btn' + (item.mode === 'orig' ? ' is-active' : '') + '" data-scan-mode="orig">' + (isVi ? 'Ảnh gốc' : 'Original') + '</button>'
          + '</div>'
          + '<div class="an-slider-row">'
            + '<div class="an-slider-row__head"><span>' + (isVi ? 'Làm trắng giấy & độ nét' : 'Papier-Aufhellung & Kontrast') + '</span><span id="anScanCVal">' + item.contrast + '%</span></div>'
            + '<input id="anScanContrast" type="range" min="0" max="80" step="5" value="' + item.contrast + '">'
          + '</div>'
          + '<div class="an-scan-bar">'
            + '<button type="button" class="an-btn" id="anScanRotBtn" style="font-size:.8rem;padding:6px 10px">' + (isVi ? 'Xoay 90°' : '90° drehen') + '</button>'
            + '<button type="button" class="an-btn" id="anScanAddMoreBtn" style="font-size:.8rem;padding:6px 10px">+ ' + (isVi ? 'Quét thêm trang' : 'Weitere Seite scannen') + '</button>'
          + '</div>'
          + (scanQueue.length > 1 ? '<div class="an-scan-thumbs" id="anScanThumbs"></div>' : '')
        + '</div>';

      openModal(
        (isVi ? 'Quét tài liệu (Scan) · ' : 'Dokument scannen · ') + scanQueue.length + (isVi ? ' trang' : (scanQueue.length === 1 ? ' Seite' : ' Seiten')),
        bodyHtml,
        function () {
          const pages = scanQueue.map(function (it) {
            const url = it.processedUrl || processScanCanvas(it, null);
            return { id: uid('pg'), paper: 'blank', bgImage: url, strokes: [], textBoxes: [], stickyNotes: [], images: [] };
          });
          insertPagesAtPos(pages);
          scanQueue = [];
          scanActiveIdx = 0;
          return true;
        },
        { wide: true, okText: isVi ? ('Chèn ' + scanQueue.length + ' trang vào sổ') : (scanQueue.length === 1 ? 'Als Seite einfügen' : (scanQueue.length + ' Seiten einfügen')) }
      );

      const canvasEl = document.getElementById('anScanCanvas');
      function redrawScan() {
        const cur = scanQueue[scanActiveIdx];
        if (!cur || !canvasEl) return;
        processScanCanvas(cur, canvasEl);
        const thumbs = document.getElementById('anScanThumbs');
        if (thumbs) {
          thumbs.innerHTML = scanQueue.map(function (q, i) {
            return '<button type="button" class="an-scan-thumb' + (i === scanActiveIdx ? ' is-active' : '') + '" data-scan-idx="' + i + '"><img src="' + (q.processedUrl || q.rawUrl) + '" alt=""></button>';
          }).join('');
          thumbs.querySelectorAll('[data-scan-idx]').forEach(function (b) {
            b.addEventListener('click', function () {
              scanActiveIdx = Number(b.getAttribute('data-scan-idx')) || 0;
              openScanStudioModal();
            });
          });
        }
      }
      redrawScan();

      document.querySelectorAll('[data-scan-mode]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          item.mode = btn.getAttribute('data-scan-mode') || 'bw';
          document.querySelectorAll('[data-scan-mode]').forEach(function (b) {
            b.classList.toggle('is-active', b.getAttribute('data-scan-mode') === item.mode);
          });
          redrawScan();
        });
      });

      const cRange = document.getElementById('anScanContrast');
      const cVal = document.getElementById('anScanCVal');
      if (cRange) cRange.addEventListener('input', function () {
        item.contrast = Number(cRange.value) || 0;
        if (cVal) cVal.textContent = item.contrast + '%';
        redrawScan();
      });

      const rotBtn = document.getElementById('anScanRotBtn');
      if (rotBtn) rotBtn.addEventListener('click', function () {
        item.rot = ((item.rot || 0) + 90) % 360;
        redrawScan();
      });

      const moreBtn = document.getElementById('anScanAddMoreBtn');
      if (moreBtn && addScanInp) moreBtn.addEventListener('click', function () {
        addScanInp.value = '';
        addScanInp.click();
      });
    }

    const popAddScan = document.getElementById('anPopAddScan');
    const addScanInp = document.getElementById('anFileInputScan');
    if (popAddScan && addScanInp) {
      popAddScan.addEventListener('click', function () {
        closeGnPopovers();
        scanQueue = [];
        scanActiveIdx = 0;
        addScanInp.value = '';
        addScanInp.click();
      });
      addScanInp.addEventListener('change', async function () {
        const f = addScanInp.files[0];
        if (!f) return;
        try {
          const rawUrl = await readImageAsDataUrl(f);
          const img = await loadImageAsync(rawUrl);
          if (!img) throw new Error('Bild konnte nicht geladen werden');
          scanQueue.push({ img: img, rawUrl: rawUrl, mode: 'bw', rot: 0, contrast: 35, processedUrl: '' });
          scanActiveIdx = scanQueue.length - 1;
          openScanStudioModal();
        } catch (e) {
          toast((e && e.message) || 'Scan fehlgeschlagen');
        }
      });
    }

    const popAddFile = document.getElementById('anPopAddFile');
    const addFileInp = document.getElementById('anFileInputAddPageFile');
    if (popAddFile && addFileInp) {
      popAddFile.addEventListener('click', function () { closeGnPopovers(); addFileInp.value = ''; addFileInp.click(); });
      addFileInp.addEventListener('change', async function () {
        const f = addFileInp.files[0];
        if (!f) return;
        const nameLower = (f.name || '').toLowerCase();
        const isPdf = f.type === 'application/pdf' || nameLower.endsWith('.pdf');
        if (isPdf) {
          await handleFileImport(f, false);
        } else {
          await addImageFileAsNewPage(f);
        }
      });
    }

    // Share & Export popover actions
    const popShareBtn = document.getElementById('anPopShareLink');
    if (popShareBtn) popShareBtn.addEventListener('click', function () { closeGnPopovers(); shareCurrentNotebook(); });
    const popExpPageBtn = document.getElementById('anPopExportPage');
    if (popExpPageBtn) popExpPageBtn.addEventListener('click', function () { closeGnPopovers(); exportCurrentPagePNG(); });
    const popExpAllBtn = document.getElementById('anPopExportAll');
    if (popExpAllBtn) popExpAllBtn.addEventListener('click', function () { closeGnPopovers(); exportOrPrintAllPages('pdf'); });
    const popPrintBtn = document.getElementById('anPopPrint');
    if (popPrintBtn) popPrintBtn.addEventListener('click', function () { closeGnPopovers(); exportOrPrintAllPages('print'); });

    const prevPg = document.getElementById('anPrevPage');
    const nextPg = document.getElementById('anNextPage');
    const addPg = document.getElementById('anAddPage');
    const delPg = document.getElementById('anDelPage');
    if (prevPg) prevPg.addEventListener('click', function () {
      if (activePageIdx > 0) { activePageIdx--; undoStack = []; redoStack = []; selectedTboxId = null; renderEditorPage(); }
    });
    if (nextPg) nextPg.addEventListener('click', function () {
      const book = getBook(activeBookId);
      if (book && activePageIdx < book.pages.length - 1) { activePageIdx++; undoStack = []; redoStack = []; selectedTboxId = null; renderEditorPage(); }
    });
    if (addPg) addPg.addEventListener('click', function () {
      const book = getBook(activeBookId);
      const cur = getCurrentPage();
      if (!book) return;
      const nextPaper = (cur && cur.paper && cur.paper !== 'blank') ? cur.paper : 'lined';
      book.pages.push({ id: uid('pg'), paper: nextPaper, bgImage: null, strokes: [], textBoxes: [], stickyNotes: [], images: [] });
      activePageIdx = book.pages.length - 1;
      book.updatedAt = Date.now();
      undoStack = [];
      redoStack = [];
      renderEditorPage();
      scheduleSave(true);
      toast('Seite ' + book.pages.length + ' hinzugefügt');
    });
    if (delPg) delPg.addEventListener('click', function () {
      const book = getBook(activeBookId);
      if (!book || book.pages.length <= 1) { toast('Ein Notizbuch muss mindestens 1 Seite haben'); return; }
      if (!confirm('Aktuelle Seite löschen?')) return;
      book.pages.splice(activePageIdx, 1);
      if (activePageIdx >= book.pages.length) activePageIdx = book.pages.length - 1;
      book.updatedAt = Date.now();
      undoStack = [];
      redoStack = [];
      renderEditorPage();
      scheduleSave(true);
    });

    // Zoom controls
    const zIn = document.getElementById('anZoomIn');
    const zOut = document.getElementById('anZoomOut');
    const zFit = document.getElementById('anZoomFit');
    if (zIn) zIn.addEventListener('click', function () { zoom = Math.min(2, Number((zoom + 0.15).toFixed(2))); applyZoom(); });
    if (zOut) zOut.addEventListener('click', function () { zoom = Math.max(0.45, Number((zoom - 0.15).toFixed(2))); applyZoom(); });
    if (zFit) zFit.addEventListener('click', fitZoomToStage);

    // Keyboard shortcuts inside editor
    w.addEventListener('keydown', function (e) {
      if (!activeBookId) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.target.isContentEditable && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA') {
        e.preventDefault();
        if (e.shiftKey) doRedo(); else doUndo();
      }
    });

    initCanvasEvents();
    initMultiTouchGestures();
    initTranslateWidget();
    initCalcWidget();
  }

  /* ===== MULTI-TOUCH GESTURES (iPad / iPhone) =====
     - 2-finger double tap  -> Undo (Back)
     - 3-finger double tap  -> Redo
     - 3-finger swipe left  -> Next page
     - 3-finger swipe right -> Previous page
     - 2-finger pinch       -> Smooth Zoom (45%..200%)
     ================================================= */
  function initMultiTouchGestures() {
    const stage = document.getElementById('anStage');
    if (!stage) return;

    let g = {
      active: false,
      maxFingers: 0,
      startTime: 0,
      startX: 0,
      startY: 0,
      lastX: 0,
      lastY: 0,
      moved: false,
      pinchStartDist: 0,
      pinchStartZoom: 1,
      swiped: false
    };
    let last2Tap = 0;
    let last3Tap = 0;

    function avgPoint(touches) {
      let x = 0, y = 0;
      for (let i = 0; i < touches.length; i++) {
        x += touches[i].clientX;
        y += touches[i].clientY;
      }
      return { x: x / touches.length, y: y / touches.length };
    }

    function cancelAccidentalStroke() {
      if (isDrawing) {
        isDrawing = false;
        currentStroke = null;
        activePointerId = null;
        redrawCanvas();
      }
    }

    stage.addEventListener('touchstart', function (e) {
      if (!activeBookId) return;
      const n = e.touches.length;
      if (n >= 2) {
        cancelAccidentalStroke();
        const pt = avgPoint(e.touches);
        if (!g.active) {
          g.active = true;
          g.startTime = Date.now();
          g.startX = pt.x;
          g.startY = pt.y;
          g.lastX = pt.x;
          g.lastY = pt.y;
          g.moved = false;
          g.swiped = false;
          g.maxFingers = n;
        } else {
          if (n > g.maxFingers) g.maxFingers = n;
        }
        if (n === 2) {
          g.pinchStartDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          g.pinchStartZoom = zoom;
        }
      }
    }, { passive: true });

    stage.addEventListener('touchmove', function (e) {
      if (!activeBookId || !g.active) return;
      const n = e.touches.length;
      if (n < 2) return;
      if (n > g.maxFingers) g.maxFingers = n;

      const pt = avgPoint(e.touches);
      g.lastX = pt.x;
      g.lastY = pt.y;
      const dx = pt.x - g.startX;
      const dy = pt.y - g.startY;
      if (Math.hypot(dx, dy) > 16) g.moved = true;

      // 3-finger horizontal swipe -> Prev / Next Page
      if (n === 3 && !g.swiped && Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        e.preventDefault();
        g.swiped = true;
        const book = getBook(activeBookId);
        if (!book) return;
        if (dx < 0) {
          if (activePageIdx < book.pages.length - 1) {
            activePageIdx++;
            undoStack = [];
            redoStack = [];
            selectedTboxId = null;
            renderEditorPage();
            toast('Seite ' + (activePageIdx + 1) + ' / ' + book.pages.length);
          } else {
            toast('Letzte Seite erreicht — auf + tippen für eine neue Seite');
          }
        } else {
          if (activePageIdx > 0) {
            activePageIdx--;
            undoStack = [];
            redoStack = [];
            selectedTboxId = null;
            renderEditorPage();
            toast('Seite ' + (activePageIdx + 1) + ' / ' + book.pages.length);
          } else {
            toast('Bereits auf der ersten Seite');
          }
        }
        return;
      }

      // 2-finger pinch-to-zoom
      if (n === 2 && g.pinchStartDist > 20) {
        const curDist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const ratio = curDist / g.pinchStartDist;
        if (Math.abs(ratio - 1) > 0.06) {
          e.preventDefault();
          g.moved = true;
          zoom = Math.max(0.45, Math.min(2, Number((g.pinchStartZoom * ratio).toFixed(2))));
          applyZoom();
        }
      }
    }, { passive: false });

    stage.addEventListener('touchend', function (e) {
      if (!activeBookId || !g.active) return;
      if (e.touches.length > 0) return;

      const dt = Date.now() - g.startTime;
      const now = Date.now();

      // Quick tap without dragging
      if (!g.moved && !g.swiped && dt < 280) {
        if (g.maxFingers === 2) {
          if (now - last2Tap < 380) {
            last2Tap = 0;
            if (undoStack.length) {
              doUndo();
              toast('Rückgängig (Undo)');
            } else {
              toast('Keine weiteren Schritte zum Rückgängigmachen');
            }
          } else {
            last2Tap = now;
          }
        } else if (g.maxFingers === 3) {
          if (now - last3Tap < 380) {
            last3Tap = 0;
            if (redoStack.length) {
              doRedo();
              toast('Wiederholen (Redo)');
            } else {
              toast('Keine weiteren Schritte zum Wiederholen');
            }
          } else {
            last3Tap = now;
          }
        }
      }

      g.active = false;
      g.maxFingers = 0;
      g.pinchStartDist = 0;
    }, { passive: true });
  }

  /* ===== Open File directly from Profile Uploaded Files (?openFile=id) ===== */
  async function handleOpenFileFromProfile() {
    const params = new URLSearchParams(w.location.search || '');
    const fileId = params.get('openFile');
    if (!fileId || !w.indexedDB) return;
    try {
      const rec = await new Promise(function (resolve) {
        const rq = w.indexedDB.open('AzubiProfileFilesDB', 1);
        rq.onerror = function () { resolve(null); };
        rq.onsuccess = function () {
          try {
            const db = rq.result;
            if (!db.objectStoreNames.contains('files')) { resolve(null); return; }
            const tx = db.transaction('files', 'readonly');
            const g = tx.objectStore('files').get(fileId);
            g.onsuccess = function () { resolve(g.result || null); };
            g.onerror = function () { resolve(null); };
          } catch (_) { resolve(null); }
        };
      });
      if (!rec || !rec.dataUrl) return;
      const y1 = state.years[0];
      let targetFach = (y1.faecher || []).find(function (f) { return f.code === rec.fach; });
      if (!targetFach) {
        targetFach = { id: uid('fach'), code: rec.fach || 'Dateien', name: rec.fach || 'Hochgeladene Dateien', desc: 'Aus dem Profil geöffnet', icon: 'folder', isDefault: false };
        y1.faecher.push(targetFach);
      }
      activeYearId = y1.id;
      activeFachId = targetFach.id;
      scheduleSave(true);

      const res = await fetch(rec.dataUrl);
      const blob = await res.blob();
      const file = new File([blob], rec.name || 'document', { type: rec.type || blob.type });
      try { history.replaceState(null, '', w.location.pathname); } catch (_) {}
      await handleFileImport(file, 'book');
    } catch (_) {
      toast('Datei aus dem Profil konnte nicht geöffnet werden');
    }
  }

  function syncNotesLang() {
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    const setTxt = function (sel, de, vi) {
      const el = document.querySelector(sel);
      if (el) el.textContent = isVi ? vi : de;
    };
    setTxt('.an-brand__sub', 'AzubiHub · Notizbücher nach Fach', 'AzubiHub · Sổ tay theo Fach');
    const srch = document.getElementById('anSearchInput');
    if (srch) srch.placeholder = isVi ? 'Tìm sổ ghi chú, môn học...' : 'Notizbücher, Fächer suchen...';
    setTxt('.an-topbar a.an-btn span', 'Zu AzubiHub', 'Về AzubiHub');
    setTxt('#anAddYearBtn span', 'Jahr hinzufügen', 'Thêm năm');
    setTxt('#anBtnAddFach span', 'Fach hinzufügen', 'Thêm môn (Fach)');
    setTxt('#anCardAddFach strong', 'Neues Fach erstellen', 'Thêm môn học mới');
    setTxt('#anImportFileBook span', 'PDF / Bild importieren', 'Nhập PDF / Ảnh');
    setTxt('#anNewBookBtn span', 'Neues Notizbuch', 'Tạo sổ mới');
    setTxt('#anAddPage span', 'Seite hinzufügen', 'Thêm trang');
    setTxt('#anModalCancel', 'Abbrechen', 'Hủy');
    setTxt('#anTrGo', 'Übersetzen', 'Dịch ngay');
    setTxt('#anTrInsert', 'In Notiz einfügen', 'Chèn vào Note');
    setTxt('#anCalcInsert', 'Ergebnis in Notiz einfügen', 'Chèn kết quả vào Note');
    setTxt('#anAccMenu .an-acc-title', 'Zubehör', 'Phụ kiện');
    // AzubiNotes Popovers (Add Page & Share/Export)
    setTxt('#anAddPopTitle', 'Seite hinzufügen', 'Thêm trang');
    setTxt('#anAddPosBefore', 'Davor', 'Trước');
    setTxt('#anAddPosAfter', 'Danach', 'Sau');
    setTxt('#anAddPosLast', 'Letzte Seite', 'Trang cuối');
    setTxt('#anAddPopRecentTitle', 'Zuletzt verwendete Vorlagen', 'Mẫu giấy gần đây');
    setTxt('#anAddPopRecentHint', 'Vorlagen übernehmen die Eigenschaften der aktuellen Seite.', 'Các mẫu giấy hiển thị ở đây kế thừa thuộc tính của trang hiện tại.');
    setTxt('#anAddTplCurLbl', 'Aktuelle Vorlage', 'Mẫu giấy hiện tại');
    setTxt('#anAddTplBlankLbl', 'Blanko', 'Trơn');
    setTxt('#anAddTplGridLbl', 'Kariert', 'Giấy kẻ ô');
    setTxt('#anPopAddFromTplLbl', 'Aus Vorlage hinzufügen…', 'Thêm từ mẫu…');
    setTxt('#anPopAddImgLbl', 'Bild', 'Hình ảnh');
    setTxt('#anPopAddCamLbl', 'Foto aufnehmen', 'Chụp ảnh');
    setTxt('#anPopAddScanLbl', 'Dokument scannen', 'Quét tài liệu (Scan)');
    setTxt('#anPopAddFileLbl', 'Datei importieren', 'Nhập tệp');
    setTxt('#anSharePopTitle', 'Teilen & Exportieren', 'Chia sẻ và xuất');
    setTxt('#anShareGrpCollab', 'Zusammenarbeit', 'Cộng tác');
    setTxt('#anPopShareLbl', 'Teilen…', 'Chia sẻ…');
    setTxt('#anPopShareSub', 'Notizbuch teilen oder als Datei senden', 'Chia sẻ hoặc gửi trang ghi chú');
    setTxt('#anShareGrpExport', 'Exportieren', 'Xuất');
    setTxt('#anPopExpPageLbl', 'Diese Seite exportieren', 'Xuất trang này');
    setTxt('#anPopExpAllLbl', 'Alle Seiten exportieren (PDF)', 'Xuất tất cả (PDF)');
    setTxt('#anPopPrintLbl', 'Drucken', 'In');
    setTxt('#anPopSendBhLbl', 'In Berichtsheft übernehmen', 'Chuyển vào Berichtsheft');
    setTxt('#anPopSendBhSub', 'Als Berufsschule-Eintrag für heute speichern', 'Lưu làm buổi học Berufsschule hôm nay');
    setTxt('#anEdSourceLbl', 'Thema öffnen', 'Mở bài gốc');
    setTxt('#anSplitClipLbl', 'In Notiz', 'Gửi sang Note');
    setTxt('#anTrSaveBm', 'Merken', 'Lưu từ');
    setTxt('#anThumbRailTitle', 'Seiten', 'Các trang');
    setTxt('#anThumbAddLbl', 'Neue Seite', 'Thêm trang');
    setTxt('#anStickerTitle', 'Sticker & Elemente', 'Ảnh dán (Stickers)');
    setTxt('#anStTabRecent', 'Zuletzt', 'Gần đây');
    setTxt('#anStTabStudy', 'Studium', 'Học tập');
    setTxt('#anStTabCute', 'Cute 3D', 'Cute 3D');
    setTxt('#anStTabCustom', 'Eigene', 'Của tôi');
    setTxt('#anAddCustomStickerLbl', 'Eigenes Bild als Sticker hinzufügen', 'Thêm ảnh của bạn làm sticker');
  }

  /* ===== AzubiNotes Sticker Library (Studium Badges, Washi Tape, Fluent 3D Cute, Custom) ===== */
  function makeBadgeSvgUrl(label, bg, fg, border) {
    const s = '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="84" viewBox="0 0 240 84">'
      + '<rect x="4" y="4" width="232" height="76" rx="22" fill="' + bg + '" stroke="' + border + '" stroke-width="4"/>'
      + '<text x="120" y="51" text-anchor="middle" font-family="system-ui,-apple-system,sans-serif" font-size="28" font-weight="800" fill="' + fg + '" letter-spacing="1.5">' + label + '</text>'
      + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }

  function makeWashiSvgUrl(bg, stripe) {
    const s = '<svg xmlns="http://www.w3.org/2000/svg" width="280" height="64" viewBox="0 0 280 64">'
      + '<defs><pattern id="p" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="20" stroke="' + stripe + '" stroke-width="8"/></pattern></defs>'
      + '<polygon points="6,6 274,6 268,20 276,34 268,48 274,58 6,58 12,44 4,30 12,18" fill="' + bg + '" fill-opacity="0.82"/>'
      + '<polygon points="6,6 274,6 268,20 276,34 268,48 274,58 6,58 12,44 4,30 12,18" fill="url(#p)" fill-opacity="0.45"/>'
      + '</svg>';
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  }

  const STUDY_STICKERS = [
    { id: 'st-wichtig', name: 'WICHTIG!', wide: true, w: 190, src: makeBadgeSvgUrl('WICHTIG!', '#FEE2E2', '#B91C1C', '#F87171') },
    { id: 'st-merke', name: 'MERKE!', wide: true, w: 190, src: makeBadgeSvgUrl('MERKE!', '#FEF3C7', '#B45309', '#FBBF24') },
    { id: 'st-pruefung', name: 'PRÜFUNG', wide: true, w: 200, src: makeBadgeSvgUrl('PRÜFUNG', '#DBEAFE', '#1D4ED8', '#60A5FA') },
    { id: 'st-todo', name: 'TO-DO', wide: true, w: 180, src: makeBadgeSvgUrl('TO-DO', '#DCFCE7', '#15803D', '#4ADE80') },
    { id: 'st-tipp', name: 'TIPP', wide: true, w: 170, src: makeBadgeSvgUrl('TIPP', '#F3E8FF', '#7E22CE', '#C084FC') },
    { id: 'st-100', name: '100% TOP', wide: true, w: 190, src: makeBadgeSvgUrl('100% TOP', '#FCE7F3', '#BE185D', '#F472B6') },
    { id: 'st-frage', name: 'FRAGE?', wide: true, w: 180, src: makeBadgeSvgUrl('FRAGE?', '#E0F2FE', '#0369A1', '#38BDF8') },
    { id: 'st-done', name: 'ERLEDIGT', wide: true, w: 195, src: makeBadgeSvgUrl('ERLEDIGT', '#D1FAE5', '#047857', '#34D399') },
    { id: 'ws-pink', name: 'Washi Rosa', wide: true, w: 220, src: makeWashiSvgUrl('#FBCFE8', '#F472B6') },
    { id: 'ws-blue', name: 'Washi Blau', wide: true, w: 220, src: makeWashiSvgUrl('#BFDBFE', '#60A5FA') },
    { id: 'ws-mint', name: 'Washi Mint', wide: true, w: 220, src: makeWashiSvgUrl('#BBF7D0', '#4ADE80') },
    { id: 'ws-yellow', name: 'Washi Gelb', wide: true, w: 220, src: makeWashiSvgUrl('#FEF08A', '#FACC15') }
  ];

  // Open-source 3D PNG stickers from microsoft/fluentui-emoji (MIT License)
  const FLUENT_BASE = 'https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/';
  const CUTE_3D_STICKERS = [
    { id: 'f-books', name: 'Books', src: FLUENT_BASE + 'Books/3D/books_3d.png' },
    { id: 'f-bulb', name: 'Idea', src: FLUENT_BASE + 'Light%20bulb/3D/light_bulb_3d.png' },
    { id: 'f-coffee', name: 'Coffee', src: FLUENT_BASE + 'Hot%20beverage/3D/hot_beverage_3d.png' },
    { id: 'f-clock', name: 'Pomodoro', src: FLUENT_BASE + 'Alarm%20clock/3D/alarm_clock_3d.png' },
    { id: 'f-trophy', name: 'Trophy', src: FLUENT_BASE + 'Trophy/3D/trophy_3d.png' },
    { id: 'f-star', name: 'Star', src: FLUENT_BASE + 'Glowing%20star/3D/glowing_star_3d.png' },
    { id: 'f-cat', name: 'Cat', src: FLUENT_BASE + 'Cat%20face/3D/cat_face_3d.png' },
    { id: 'f-bear', name: 'Bear', src: FLUENT_BASE + 'Teddy%20bear/3D/teddy_bear_3d.png' },
    { id: 'f-blossom', name: 'Blossom', src: FLUENT_BASE + 'Cherry%20blossom/3D/cherry_blossom_3d.png' },
    { id: 'f-heart', name: 'Heart', src: FLUENT_BASE + 'Sparkling%20heart/3D/sparkling_heart_3d.png' },
    { id: 'f-rocket', name: 'Rocket', src: FLUENT_BASE + 'Rocket/3D/rocket_3d.png' },
    { id: 'f-check', name: 'Check', src: FLUENT_BASE + 'Check%20mark%20button/3D/check_mark_button_3d.png' },
    { id: 'f-pencil', name: 'Pencil', src: FLUENT_BASE + 'Pencil/3D/pencil_3d.png' },
    { id: 'f-memo', name: 'Memo', src: FLUENT_BASE + 'Memo/3D/memo_3d.png' },
    { id: 'f-grad', name: 'Graduation', src: FLUENT_BASE + 'Graduation%20cap/3D/graduation_cap_3d.png' },
    { id: 'f-fire', name: 'Streak', src: FLUENT_BASE + 'Fire/3D/fire_3d.png' },
    { id: 'f-cook', name: 'Cooking', src: FLUENT_BASE + 'Cooking/3D/cooking_3d.png' },
    { id: 'f-wine', name: 'Wine', src: FLUENT_BASE + 'Wine%20glass/3D/wine_glass_3d.png' },
    { id: 'f-plate', name: 'Service', src: FLUENT_BASE + 'Fork%20and%20knife%20with%20plate/3D/fork_and_knife_with_plate_3d.png' },
    { id: 'f-ribbon', name: 'Ribbon', src: FLUENT_BASE + 'Ribbon/3D/ribbon_3d.png' }
  ];

  let stickerTab = 'study';
  function loadRecentStickers() {
    try { return JSON.parse(localStorage.getItem('azubi_recent_stickers_v1') || '[]'); } catch (_) { return []; }
  }
  function saveRecentSticker(item) {
    try {
      const list = loadRecentStickers().filter(function (x) { return x.id !== item.id; });
      list.unshift({ id: item.id, name: item.name, src: item.src, wide: !!item.wide, w: item.w || 120 });
      localStorage.setItem('azubi_recent_stickers_v1', JSON.stringify(list.slice(0, 16)));
    } catch (_) {}
  }
  function loadCustomStickers() {
    try { return JSON.parse(localStorage.getItem('azubi_custom_stickers_v1') || '[]'); } catch (_) { return []; }
  }
  function saveCustomStickers(list) {
    try { localStorage.setItem('azubi_custom_stickers_v1', JSON.stringify(list.slice(0, 24))); } catch (_) {}
  }

  function placeStickerOnPage(item) {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg || !item || !item.src) return;
    pushUndo();
    pg.images = pg.images || [];
    const offset = (pg.images.length % 5) * 28;
    const newId = uid('im');
    pg.images.push({
      id: newId,
      src: item.src,
      x: 220 + offset,
      y: 180 + offset,
      w: item.w || 120,
      rot: 0,
      isSticker: true
    });
    selectedImgId = newId;
    selectedTboxId = null;
    if (book) book.updatedAt = Date.now();
    saveRecentSticker(item);
    renderTextBoxes(false);
    scheduleSave(true);
    const pop = document.getElementById('anStickerPop');
    const btn = document.getElementById('anToggleStickers');
    if (pop) pop.classList.remove('is-open');
    if (btn) btn.classList.remove('is-active');
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    toast(isVi ? 'Đã dán sticker (kéo thả & chỉnh cỡ góc dưới phải)' : 'Sticker eingefügt (ziehen & unten rechts skalieren)');
  }

  function renderStickerGrid() {
    const grid = document.getElementById('anStickerGrid');
    const addBtn = document.getElementById('anAddCustomStickerBtn');
    if (!grid) return;
    if (addBtn) addBtn.style.display = stickerTab === 'custom' ? '' : 'none';
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());

    let items = [];
    if (stickerTab === 'recent') items = loadRecentStickers();
    else if (stickerTab === 'study') items = STUDY_STICKERS;
    else if (stickerTab === 'cute') items = CUTE_3D_STICKERS;
    else items = loadCustomStickers();

    if (!items.length) {
      grid.innerHTML = '<div class="an-sticker-empty">'
        + (stickerTab === 'recent'
          ? (isVi ? 'Chưa có ảnh dán gần đây. Hãy chọn ở tab Học tập hoặc Cute 3D.' : 'Noch keine zuletzt verwendeten Sticker. Wähle unter „Studium“ oder „Cute 3D“.')
          : (isVi ? 'Chưa có sticker riêng. Bấm nút bên dưới để tải ảnh PNG lên.' : 'Noch keine eigenen Sticker. Unten ein Bild hinzufügen.'))
        + '</div>';
      return;
    }

    grid.innerHTML = items.map(function (it, idx) {
      return '<button type="button" class="an-sticker-item' + (it.wide ? ' an-sticker-item--wide' : '') + '" data-st-idx="' + idx + '" title="' + esc(it.name || 'Sticker') + '">'
        + '<img src="' + esc(it.src) + '" alt="' + esc(it.name || '') + '" loading="lazy">'
        + '</button>';
    }).join('');

    grid.querySelectorAll('[data-st-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const it = items[Number(btn.getAttribute('data-st-idx'))];
        if (it) placeStickerOnPage(it);
      });
    });
  }

  function bindStickersPopover() {
    const btn = document.getElementById('anToggleStickers');
    const pop = document.getElementById('anStickerPop');
    const customBtn = document.getElementById('anAddCustomStickerBtn');
    const customInp = document.getElementById('anFileInputCustomSticker');
    if (btn && pop) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const open = pop.classList.toggle('is-open');
        btn.classList.toggle('is-active', open);
        if (open) renderStickerGrid();
      });
      document.addEventListener('click', function (e) {
        if (pop.classList.contains('is-open') && !pop.contains(e.target) && !btn.contains(e.target)) {
          pop.classList.remove('is-open');
          btn.classList.remove('is-active');
        }
      });
    }
    document.querySelectorAll('#anStickerTabs [data-stab]').forEach(function (t) {
      t.addEventListener('click', function () {
        stickerTab = t.getAttribute('data-stab') || 'study';
        document.querySelectorAll('#anStickerTabs [data-stab]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-stab') === stickerTab);
        });
        renderStickerGrid();
      });
    });
    if (customBtn && customInp) {
      customBtn.addEventListener('click', function () { customInp.value = ''; customInp.click(); });
      customInp.addEventListener('change', async function () {
        const f = customInp.files[0];
        if (!f) return;
        try {
          const url = await compressImageFile(f, 360);
          const list = loadCustomStickers();
          list.unshift({ id: 'cs_' + Date.now(), name: (f.name || 'Sticker').replace(/\.[^.]+$/, ''), src: url, w: 140 });
          saveCustomStickers(list);
          renderStickerGrid();
        } catch (_) {}
      });
    }
  }

  /* ===== Page Thumbnails Left Rail (AzubiNotes / Slides View) ===== */
  function buildMiniStrokesSvg(pg) {
    const strokes = (pg && pg.strokes) || [];
    const texts = (pg && pg.textBoxes) || [];
    if (!strokes.length && !texts.length) return '';
    let parts = '';
    strokes.slice(0, 60).forEach(function (st) {
      if (!st || !st.points || st.points.length < 2) return;
      const d = st.points.filter(function (_, idx) { return idx % 2 === 0 || idx === st.points.length - 1; })
        .map(function (pt, idx) { return (idx === 0 ? 'M' : 'L') + Math.round(pt.x) + ' ' + Math.round(pt.y); })
        .join(' ');
      const op = st.tool === 'highlighter' ? '0.35' : '0.9';
      const sw = st.tool === 'highlighter' ? Math.max(12, (st.size || 5) * 3) : Math.max(3, (st.size || 3) * 1.4);
      parts += '<path d="' + d + '" stroke="' + esc(st.color || '#1E293B') + '" stroke-width="' + sw + '" stroke-opacity="' + op + '" stroke-linecap="round" stroke-linejoin="round" fill="none"/>';
    });
    texts.slice(0, 12).forEach(function (tb) {
      parts += '<rect x="' + Math.round(tb.x || 70) + '" y="' + Math.round(tb.y || 90) + '" width="' + Math.min(580, Math.max(120, Math.round(tb.w || 260))) + '" height="22" rx="4" fill="rgba(15,25,45,0.22)"/>';
    });
    return '<svg class="an-thumb-card__strokes" viewBox="0 0 794 1123" preserveAspectRatio="none" aria-hidden="true">' + parts + '</svg>';
  }

  function renderThumbRail() {
    const ws = document.getElementById('anWorkspace');
    const host = document.getElementById('anThumbList');
    const book = getBook(activeBookId);
    if (!host || !book || !ws || !ws.classList.contains('is-thumbs')) return;

    const canDel = (book.pages || []).length > 1;
    host.innerHTML = (book.pages || []).map(function (pg, i) {
      const isAct = i === activePageIdx;
      const base = pg.bgImage
        ? '<img src="' + pg.bgImage + '" alt="">'
        : templateThumbSvg(pg.paper || 'lined', pg.paperTheme || 'classic');
      const delBtn = canDel
        ? '<button type="button" class="an-thumb-del" data-thumb-del="' + i + '" title="Seite löschen">' + IC.x + '</button>'
        : '';
      return '<div class="an-thumb-item' + (isAct ? ' is-active' : '') + '" data-thumb-idx="' + i + '" role="button" tabindex="0">'
        + '<div class="an-thumb-card">' + base + buildMiniStrokesSvg(pg) + delBtn + '</div>'
        + '<span class="an-thumb-num">' + (i + 1) + '</span>'
        + '</div>';
    }).join('');

    host.querySelectorAll('[data-thumb-idx]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-thumb-del]')) return;
        const idx = Number(el.getAttribute('data-thumb-idx'));
        if (!isNaN(idx) && idx !== activePageIdx) {
          activePageIdx = idx;
          undoStack = [];
          redoStack = [];
          selectedTboxId = null;
          renderEditorPage();
        }
      });
    });

    host.querySelectorAll('[data-thumb-del]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const idx = Number(btn.getAttribute('data-thumb-del'));
        const b = getBook(activeBookId);
        if (!b || b.pages.length <= 1 || isNaN(idx)) return;
        if (!confirm((w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi()) ? ('Xóa trang ' + (idx + 1) + '?') : ('Seite ' + (idx + 1) + ' löschen?'))) return;
        b.pages.splice(idx, 1);
        if (activePageIdx >= b.pages.length) activePageIdx = b.pages.length - 1;
        b.updatedAt = Date.now();
        renderEditorPage();
        scheduleSave(true);
      });
    });

    const activeEl = host.querySelector('.an-thumb-item.is-active');
    if (activeEl && activeEl.scrollIntoView) {
      activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }

  /* ===== Split-View Study Mode, Clipping, Berichtsheft & Deep-Link ===== */
  function openSplitView(targetHash) {
    const ws = document.getElementById('anWorkspace');
    const btn = document.getElementById('anToggleSplit');
    const frame = document.getElementById('anHubFrame');
    const sel = document.getElementById('anSplitRoute');
    if (!ws || !frame) return;
    ws.classList.add('is-split');
    if (btn) btn.classList.add('is-active');
    const h = targetHash || (sel && sel.value) || '#/';
    const desired = './index.html?embed=1' + (h.startsWith('#') ? h : ('#/' + h.replace(/^\/+/, '')));
    if (frame.getAttribute('data-loaded-url') !== desired) {
      frame.src = desired;
      frame.setAttribute('data-loaded-url', desired);
    }
    if (sel) {
      for (let i = 0; i < sel.options.length; i++) {
        if (h.startsWith(sel.options[i].value) && sel.options[i].value !== '#/') {
          sel.selectedIndex = i;
          break;
        }
      }
    }
    setTimeout(fitZoomToStage, 120);
  }

  function closeSplitView() {
    const ws = document.getElementById('anWorkspace');
    const btn = document.getElementById('anToggleSplit');
    if (ws) ws.classList.remove('is-split');
    if (btn) btn.classList.remove('is-active');
    setTimeout(fitZoomToStage, 120);
  }

  function sendCurrentNoteToBerichtsheft() {
    const book = getBook(activeBookId);
    const pg = getCurrentPage();
    if (!book || !pg) return;
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    try {
      const key = 'azubi_ihk_berichtsheft_v2';
      let bh = null;
      try { bh = JSON.parse(localStorage.getItem(key) || 'null'); } catch (_) {}
      if (!bh || typeof bh !== 'object') {
        bh = { profile: { vorname: 'Azubi', nachname: '', betrieb: 'Ausbildungsbetrieb' }, weeks: {}, history: [] };
      }
      bh.weeks = bh.weeks || {};

      // Compute current week Monday ISO and day index (0=Mon..6=Sun)
      const now = new Date();
      const dayOfWeek = (now.getDay() + 6) % 7;
      const mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
      const pad = function (n) { return String(n).padStart(2, '0'); };
      const monIso = mon.getFullYear() + '-' + pad(mon.getMonth() + 1) + '-' + pad(mon.getDate());

      if (!bh.weeks[monIso]) {
        bh.weeks[monIso] = {
          status: 'entwurf',
          abteilung: 'Berufsschule',
          days: [0, 1, 2, 3, 4, 5, 6].map(function () { return { type: 'Keine Auswahl', entries: [] }; }),
          sigAzubi: '',
          sigBetrieb: ''
        };
      }
      const wk = bh.weeks[monIso];
      const dayRec = wk.days[dayOfWeek] || { type: 'Berufsschule', entries: [] };
      if (dayRec.type === 'Keine Auswahl') dayRec.type = 'Berufsschule';
      dayRec.entries = dayRec.entries || [];

      const textSnippets = []
        .concat((pg.textBoxes || []).map(function (tb) { return String(tb.text || '').trim(); }))
        .concat((pg.stickyNotes || []).map(function (sn) { return String(sn.text || '').trim(); }))
        .filter(Boolean);
      const summary = textSnippets.length
        ? (book.title + ': ' + textSnippets.slice(0, 3).join(' · ').slice(0, 220))
        : ('Berufsschule · ' + book.title + ' (AzubiNotes)');

      dayRec.entries.push({ id: 'bh_' + Date.now(), text: summary, hours: 1, mins: 30 });
      wk.days[dayOfWeek] = dayRec;
      localStorage.setItem(key, JSON.stringify(bh));
      toast(isVi ? 'Đã chuyển nội dung vào Berichtsheft hôm nay!' : 'Als Berufsschule-Eintrag ins Berichtsheft übernommen!');
    } catch (_) {
      toast(isVi ? 'Không thể lưu vào Berichtsheft' : 'Speichern ins Berichtsheft fehlgeschlagen');
    }
  }

  function bindHubBridge() {
    const splitBtn = document.getElementById('anToggleSplit');
    const splitClose = document.getElementById('anSplitClose');
    const splitRoute = document.getElementById('anSplitRoute');
    const splitClip = document.getElementById('anSplitClipBtn');
    const srcBtn = document.getElementById('anEdSourceBtn');
    const sendBhBtn = document.getElementById('anPopSendBh');
    const saveBmBtn = document.getElementById('anTrSaveBm');

    if (splitBtn) {
      splitBtn.addEventListener('click', function () {
        const ws = document.getElementById('anWorkspace');
        if (ws && ws.classList.contains('is-split')) closeSplitView();
        else {
          const book = getBook(activeBookId);
          openSplitView((book && book.sourceHash) || (splitRoute && splitRoute.value) || '#/');
        }
      });
    }
    if (splitClose) splitClose.addEventListener('click', closeSplitView);
    if (splitRoute) {
      splitRoute.addEventListener('change', function () { openSplitView(splitRoute.value); });
    }
    if (srcBtn) {
      srcBtn.addEventListener('click', function () {
        const h = srcBtn.getAttribute('data-source-hash');
        if (h) openSplitView(h);
      });
    }
    if (sendBhBtn) {
      sendBhBtn.addEventListener('click', function () {
        const sp = document.getElementById('anSharePop');
        if (sp) sp.classList.remove('is-open');
        const spBtn = document.getElementById('anToggleSharePop');
        if (spBtn) spBtn.classList.remove('is-active');
        sendCurrentNoteToBerichtsheft();
      });
    }
    if (saveBmBtn) {
      saveBmBtn.addEventListener('click', function () {
        const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
        if (!lastTranslation) {
          toast(isVi ? 'Chưa có bản dịch để lưu' : 'Noch keine Übersetzung zum Merken');
          return;
        }
        try {
          const pl = (localStorage.getItem(PLAYER_LS_KEY) || 'guest').trim().toLowerCase();
          const k = 'azubi_saved_items_' + pl;
          const list = JSON.parse(localStorage.getItem(k) || '[]');
          list.unshift({ id: 'bm_' + Date.now(), title: lastTranslation, text: lastTranslation, createdAt: Date.now() });
          localStorage.setItem(k, JSON.stringify(list.slice(0, 80)));
          toast(isVi ? 'Đã lưu từ vựng vào Hồ sơ (Đã lưu)!' : 'Im Profil unter „Gespeichert“ gemerkt!');
        } catch (_) {}
      });
    }

    // Clip selected text from Split-View iframe into active note
    if (splitClip) {
      splitClip.addEventListener('click', function () {
        const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
        const frame = document.getElementById('anHubFrame');
        let txt = '';
        try {
          const sel = frame && frame.contentWindow && frame.contentWindow.getSelection();
          txt = sel ? String(sel.toString() || '').trim() : '';
          if (!txt && frame && frame.contentDocument) {
            const hEl = frame.contentDocument.querySelector('.view.active h1, .view.active h2, .view.active h3, .view.active p');
            if (hEl) txt = (hEl.textContent || '').trim();
          }
        } catch (_) {}
        if (!txt) {
          toast(isVi ? 'Bôi đen đoạn chữ bên bài học rồi bấm lại' : 'Text im Thema markieren und erneut klicken');
          return;
        }
        addTextBox(70, 90 + ((getCurrentPage() && (getCurrentPage().textBoxes || []).length) % 6) * 44, txt.slice(0, 420));
        toast(isVi ? 'Đã chèn đoạn trích vào sổ!' : 'Ausschnitt in die Notiz eingefügt!');
      });
    }

    // Receive clip messages from embedded index.html (?embed=1)
    w.addEventListener('message', function (e) {
      if (e.origin !== w.location.origin) return;
      const d = e.data;
      if (!d || typeof d !== 'object') return;
      if (d.type === 'azubi:clip' && d.text) {
        const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
        addTextBox(70, 90 + ((getCurrentPage() && (getCurrentPage().textBoxes || []).length) % 6) * 44, String(d.text).trim().slice(0, 420));
        toast(isVi ? 'Đã gửi từ bài học sang Note!' : 'Aus dem Thema in die Notiz eingefügt!');
      }
    });

    // Draggable Split-View divider (mouse + touch)
    const div = document.getElementById('anSplitDivider');
    const hub = document.getElementById('anSplitHub');
    const ws = document.getElementById('anWorkspace');
    if (div && hub && ws) {
      let dragging = false;
      function onMove(clientX) {
        const rect = ws.getBoundingClientRect();
        const pct = Math.max(25, Math.min(75, ((clientX - rect.left) / rect.width) * 100));
        hub.style.width = pct.toFixed(1) + '%';
      }
      div.addEventListener('pointerdown', function (e) {
        dragging = true;
        ws.classList.add('is-resizing');
        div.setPointerCapture(e.pointerId);
      });
      div.addEventListener('pointermove', function (e) {
        if (dragging) onMove(e.clientX);
      });
      div.addEventListener('pointerup', function () {
        if (!dragging) return;
        dragging = false;
        ws.classList.remove('is-resizing');
        fitZoomToStage();
      });
    }
  }

  function handleDeepLinkFromHub() {
    const params = new URLSearchParams(w.location.search || '');
    if (params.get('embed') === '1') {
      document.body.classList.add('is-embed');
    }
    const topic = (params.get('topic') || '').trim();
    const fachCode = (params.get('fach') || '').trim();
    const titleParam = (params.get('title') || '').trim();
    const sourceHash = (params.get('hash') || '').trim();
    const wantSplit = params.get('split') === '1';

    if (!topic && !sourceHash) return;

    const y1 = state.years[0] || defaultState().years[0];
    if (!state.years.length) state.years.push(y1);
    const code = (fachCode || 'AzubiHub').slice(0, 14);
    let targetFach = (y1.faecher || []).find(function (f) {
      return String(f.code || '').toLowerCase() === code.toLowerCase();
    });
    if (!targetFach) {
      targetFach = {
        id: uid('fach'),
        code: code,
        name: code,
        desc: 'AzubiHub · Verknüpfte Notizen',
        icon: 'folder',
        isDefault: false
      };
      y1.faecher.push(targetFach);
    }

    // Find existing notebook linked to this topic/hash, or create a fresh one
    let book = state.notebooks.find(function (b) {
      return (sourceHash && b.sourceHash === sourceHash) || (topic && b.sourceTopic === topic);
    });
    if (!book) {
      const bookTitle = titleParam || (code + ' · ' + (topic || 'Notiz'));
      book = createNotebook(targetFach.id, bookTitle, [
        { id: uid('pg'), paper: 'lined', bgImage: null, strokes: [], textBoxes: [], stickyNotes: [], images: [] }
      ]);
      book.sourceHash = sourceHash || '';
      book.sourceTopic = topic || '';
      scheduleSave(true);
    }
    activeYearId = y1.id;
    activeFachId = targetFach.id;
    openEditor(book.id);
    if (wantSplit && sourceHash) {
      openSplitView(sourceHash);
    }
  }

  function handleFehlerheftImport() {
    const params = new URLSearchParams(w.location.search || '');
    if (params.get('fehler') !== '1') return;
    let items = [];
    try {
      items = JSON.parse(localStorage.getItem('azubi_fehler_queue') || '[]');
      localStorage.removeItem('azubi_fehler_queue');
    } catch (_) {}
    if (!Array.isArray(items) || !items.length) return;

    const y1 = state.years[0] || defaultState().years[0];
    if (!state.years.length) state.years.push(y1);
    let targetFach = (y1.faecher || []).find(function (f) {
      return String(f.code || '').toLowerCase() === 'fehlerheft';
    });
    if (!targetFach) {
      targetFach = { id: uid('fach'), code: 'Fehlerheft', name: 'Fehlerheft · Prüfungsfehler', desc: 'Gesammelte Quiz-Fehler zum Wiederholen', icon: 'folder', isDefault: false };
      y1.faecher.push(targetFach);
    }
    let book = state.notebooks.find(function (b) { return b.sourceTopic === 'fehlerheft'; });
    const headerBox = {
      id: uid('tb'), x: 84, y: 38, w: 650,
      text: 'Fehlerheft · ' + fmtDate(Date.now()) + ' (' + items.length + ' Fragen)',
      font: 'ui', size: 20, bold: true, italic: false, color: '#DC2626'
    };
    const boxes = [headerBox].concat(items.slice(0, 8).map(function (txt, i) {
      return {
        id: uid('tb'), x: 84, y: 92 + i * 116, w: 660,
        text: (i + 1) + '. ' + String(txt || '').slice(0, 260),
        font: 'ui', size: 15, bold: false, italic: false, color: '#0F172A'
      };
    }));
    const newPage = { id: uid('pg'), paper: 'lined', bgImage: null, strokes: [], textBoxes: boxes, stickyNotes: [], images: [] };
    if (!book) {
      book = createNotebook(targetFach.id, 'Fehlerheft · Prüfungsfehler', [newPage]);
      book.sourceTopic = 'fehlerheft';
    } else {
      book.pages.push(newPage);
      book.updatedAt = Date.now();
    }
    activeYearId = y1.id;
    activeFachId = targetFach.id;
    openEditor(book.id);
    activePageIdx = book.pages.length - 1;
    renderEditorPage();
    scheduleSave(true);
    try { history.replaceState(null, '', w.location.pathname); } catch (_) {}
    toast((w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi())
      ? ('Đã gom ' + items.length + ' câu sai vào Fehlerheft!')
      : (items.length + ' Fehler ins Fehlerheft übernommen!'));
  }

  /* ===== Boot ===== */
  async function bootState() {
    state = await loadState();
    if (!state.years || !state.years.length) state = defaultState();
    activeYearId = state.years[0].id;
    renderShelf();
    syncNotesLang();
  }
  document.addEventListener('DOMContentLoaded', async function () {
    bindEvents();
    bindHubBridge();
    const thumbBtn = document.getElementById('anToggleThumbs');
    const thumbClose = document.getElementById('anThumbClose');
    const thumbAdd = document.getElementById('anThumbAddBtn');
    const wsEl = document.getElementById('anWorkspace');
    if (thumbBtn && wsEl) {
      thumbBtn.addEventListener('click', function () {
        const open = wsEl.classList.toggle('is-thumbs');
        thumbBtn.classList.toggle('is-active', open);
        if (open) renderThumbRail();
        setTimeout(fitZoomToStage, 100);
      });
    }
    if (thumbClose && wsEl) {
      thumbClose.addEventListener('click', function () {
        wsEl.classList.remove('is-thumbs');
        if (thumbBtn) thumbBtn.classList.remove('is-active');
        setTimeout(fitZoomToStage, 100);
      });
    }
    if (thumbAdd) {
      thumbAdd.addEventListener('click', function () {
        const b = document.getElementById('anAddPage');
        if (b) b.click();
      });
    }

    const syncBtn = document.getElementById('anCloudSyncBtn');
    if (syncBtn) syncBtn.addEventListener('click', function () { syncNotesTwoWay(true); });
    bindStickersPopover();
    await bootState();
    handleDeepLinkFromHub();
    handleFehlerheftImport();
    handleOpenFileFromProfile();
    syncNotesTwoWay(false);
    w.addEventListener('azubi:langchange', function () {
      renderShelf();
      syncNotesLang();
    });
    /* Signing out / switching nickname in another tab (or via the shell) must not
       leave the previous person's notebook on screen. */
    w.addEventListener('storage', async function (e) {
      if (e.key && e.key !== PLAYER_LS_KEY) return;
      const next = stateKey();
      if (next === scopeKey) return;
      /* Close the editor without saving: the open notebook belongs to the
         previous nickname and must not be written into the new bucket. */
      clearTimeout(_saveTimer);
      const ed = document.getElementById('anEditor');
      if (ed) ed.classList.remove('is-open');
      activeBookId = null;
      scopeKey = next;
      await bootState();
    });
  });

  /* Exposed bridge for companion Studio modules (Text Doc, Flashcards CSV, Audio, Focus Timer) */
  w.AzubiNotesBridge = {
    getState: function () { return state; },
    getActiveFachId: function () { return activeFachId; },
    getActiveBook: function () { return getBook(activeBookId); },
    getBook: getBook,
    findFach: findFach,
    save: function (immediate) { scheduleSave(!!immediate); },
    uid: uid,
    esc: esc,
    fmtDate: fmtDate,
    toast: toast,
    renderShelf: renderShelf,
    openEditor: openEditor,
    renderEditorPage: renderEditorPage,
    isDrawingNow: function () { return !!isDrawing; },
    getActiveBookId: function () { return activeBookId; },
    openNewBookModal: openNewBookModal,
    openNewWhiteboardModal: openNewWhiteboardModal,
    openAddFachModal: openAddFachModal,
    createQuickNote: function () {
      const fid = activeFachId || (state.years[0] && state.years[0].faecher[0] && state.years[0].faecher[0].id);
      if (!fid) { toast('Bitte zuerst ein Fach öffnen'); return; }
      const b = createNotebook(fid, 'Schnellnotiz · ' + fmtDate(Date.now()), [{ id: uid('pg'), paper: 'lined', paperTheme: 'classic', bgImage: null, strokes: [], textBoxes: [] }]);
      b.kind = 'notebook';
      b.showCover = false;
      scheduleSave(true);
      openEditor(b.id);
    },
    insertTextIntoCurrentNote: function (txt) {
      if (activeBookId && txt) {
        addTextBox(120, 160, txt);
      }
    },
    IC: IC
  };

  /* Exposed for verification only. */
  w.AzubiNotesStore = {
    STATE_KEY: STATE_KEY,
    stateKey: stateKey,
    slugPlayer: slugPlayer,
    loadState: loadState,
    persistState: persistState,
    readBlob: readBlob,
    writeBlob: writeBlob,
    getScope: function () { return scopeKey; },
    resetScope: function () { scopeKey = null; }
  };

})(window);
