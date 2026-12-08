/* ==========================================================================
   AzubiNotes · GoodNotes-style Study Notebook Engine for AzubiHub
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
  const PAGE_W = 794;
  const PAGE_H = 1123;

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
        { id: 'y1', name: '1. Lehrjahr', subtitle: 'Năm nhất', faecher: [] },
        { id: 'y2', name: '2. Lehrjahr', subtitle: 'Năm hai', faecher: [] },
        { id: 'y3', name: '3. Lehrjahr', subtitle: 'Năm ba', faecher: [] }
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
    setSaveLabel('Đang lưu...');
    clearTimeout(_saveTimer);
    if (immediate) {
      persistState();
    } else {
      _saveTimer = setTimeout(persistState, 420);
    }
  }

  async function persistState() {
    if (!scopeKey) scopeKey = stateKey();
    const ok = await writeBlob(scopeKey, state);
    setSaveLabel(ok ? 'Đã lưu' : 'Bộ nhớ đầy');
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
    html += '<button type="button" class="an-btn" id="anAddYearBtn">' + IC.plus + '<span>Thêm năm</span></button>';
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
      + '<div><h2>' + esc(year.name) + '</h2><p>' + esc(year.subtitle || 'Chọn môn học để mở sổ ghi chú') + '</p></div>'
      + '<div class="an-sec-actions">'
      + '<button type="button" class="an-btn an-btn--primary" id="anBtnAddFach">' + IC.plus + '<span>Thêm môn (Fach)</span></button>'
      + '</div></div>';

    html += '<div class="an-fach-grid">';
    (year.faecher || []).forEach(function (f) {
      const books = booksInFach(f.id);
      const ic = IC[f.icon] || IC.book;
      const delBtn = f.isDefault ? '' : '<button type="button" class="an-fach-card__del" data-del-fach="' + esc(f.id) + '" title="Xóa môn này">' + IC.trash + '</button>';
      html += '<div class="an-fach-card" data-open-fach="' + esc(f.id) + '">'
        + delBtn
        + '<div class="an-fach-card__top">'
        + '<span class="an-fach-card__ic">' + ic + '</span>'
        + '<span class="an-fach-card__code">' + esc(f.code) + '</span>'
        + '</div>'
        + '<div class="an-fach-card__title">' + esc(f.name) + '</div>'
        + '<div class="an-fach-card__desc">' + esc(f.desc || 'Sổ ghi chú môn học') + '</div>'
        + '<div class="an-fach-card__foot"><span>' + books.length + ' cuốn sổ</span><span>Mở →</span></div>'
        + '</div>';
    });

    html += '<button type="button" class="an-fach-card an-fach-card--add" id="anCardAddFach">'
      + IC.plus
      + '<strong>Thêm môn học mới</strong>'
      + '<span style="font-size:.78rem">Tự thêm Fach vào ' + esc(year.name) + '</span>'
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
        if (!confirm('Xóa môn học này và toàn bộ sổ ghi chú bên trong?')) return;
        year.faecher = year.faecher.filter(function (f) { return f.id !== fid; });
        state.notebooks = state.notebooks.filter(function (b) { return b.fachId !== fid; });
        scheduleSave(true);
        renderShelf();
        toast('Đã xóa môn học');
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
      + '<button type="button" class="an-btn" id="anImportFileBook">' + IC.file + '<span>Nhập PDF / Ảnh</span></button>'
      + '<button type="button" class="an-btn an-btn--primary" id="anNewBookBtn">' + IC.plus + '<span>Tạo sổ ghi chú mới</span></button>'
      + '</div></div>';

    if (!books.length) {
      html += '<div class="an-empty">'
        + IC.book
        + '<strong>Chưa có cuốn sổ nào trong môn ' + esc(fach.code) + '</strong>'
        + '<p style="font-size:.84rem;max-width:420px">Bấm "Tạo sổ ghi chú mới" để bắt đầu viết tay, gõ chữ, hoặc nhập PDF/ảnh bài học trên lớp để chú thích trực tiếp.</p>'
        + '<button type="button" class="an-btn an-btn--primary" id="anEmptyNewBook">' + IC.plus + '<span>Tạo sổ đầu tiên</span></button>'
        + '</div>';
    } else {
      html += '<div class="an-book-grid">';
      books.forEach(function (b) {
        const pCount = (b.pages || []).length;
        const firstPaper = (b.pages && b.pages[0] && b.pages[0].paper) ? b.pages[0].paper : 'lined';
        html += '<div class="an-book" data-open-book="' + esc(b.id) + '">'
          + '<div class="an-book__cover">'
          + '<div class="an-book__spine"></div>'
          + '<div class="an-book__cover-paper" style="padding:0;overflow:hidden">' + templateThumbSvg(firstPaper) + '</div>'
          + '</div>'
          + '<div class="an-book__body">'
          + '<div class="an-book__title">' + esc(b.title) + '</div>'
          + '<div class="an-book__meta">'
          + '<span>' + pCount + ' trang · ' + esc(paperLabel(firstPaper)) + '</span>'
          + '<button type="button" class="an-book__del" data-del-book="' + esc(b.id) + '" title="Xóa sổ">' + IC.trash + '</button>'
          + '</div>'
          + '</div></div>';
      });
      html += '</div>';
    }

    host.innerHTML = html;

    const backBtn = document.getElementById('anBackToYear');
    if (backBtn) backBtn.addEventListener('click', function () { activeFachId = null; renderShelf(); });
    const newBtn = document.getElementById('anNewBookBtn');
    if (newBtn) newBtn.addEventListener('click', openNewBookModal);
    const emptyBtn = document.getElementById('anEmptyNewBook');
    if (emptyBtn) emptyBtn.addEventListener('click', openNewBookModal);
    const impBtn = document.getElementById('anImportFileBook');
    if (impBtn) impBtn.addEventListener('click', function () {
      const inp = document.getElementById('anFileInputBook');
      if (inp) { inp.value = ''; inp.click(); }
    });

    host.querySelectorAll('[data-open-book]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-del-book]')) return;
        openEditor(el.getAttribute('data-open-book'));
      });
    });

    host.querySelectorAll('[data-del-book]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        const bid = btn.getAttribute('data-del-book');
        if (!confirm('Xóa cuốn sổ ghi chú này?')) return;
        state.notebooks = state.notebooks.filter(function (b) { return b.id !== bid; });
        scheduleSave(true);
        renderShelf();
        toast('Đã xóa sổ ghi chú');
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

    let html = '<div class="an-sec-head"><div><h2>Kết quả tìm kiếm</h2><p>Tìm thấy ' + matchedBooks.length + ' cuốn sổ cho "' + esc(searchQuery) + '"</p></div></div>';
    if (!matchedBooks.length) {
      html += '<div class="an-empty">' + IC.book + '<strong>Không tìm thấy sổ ghi chú nào phù hợp</strong></div>';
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

  /* ===== 10 GoodNotes-style Paper & Study Templates ===== */
  const PAPER_TEMPLATES = [
    { id: 'lined', group: 'basic', name: 'Kẻ ngang chuẩn', sub: 'Liniert mit Rand' },
    { id: 'lined-wide', group: 'basic', name: 'Kẻ ngang rộng', sub: 'Thoáng cho bút cảm ứng' },
    { id: 'grid', group: 'basic', name: 'Ô ly 5mm (Caro)', sub: 'Kariert · Fachrechnen' },
    { id: 'dotted', group: 'basic', name: 'Chấm bi (Dotted)', sub: 'Bullet & sơ đồ' },
    { id: 'blank', group: 'basic', name: 'Giấy trắng trơn', sub: 'Tự do / nền PDF' },
    { id: 'cornell', group: 'study', name: 'Cornell Notes', sub: 'Từ khóa · Ghi bài · Tóm tắt' },
    { id: 'vocab', group: 'study', name: 'Từ vựng DE ↔ VI', sub: '3 cột Đức · Việt · Ví dụ' },
    { id: 'rechnung', group: 'study', name: 'Phiếu Fachrechnen', sub: 'Đề · Ô ly tính · Đáp số' },
    { id: 'mindmap', group: 'study', name: 'Khung Mindmap', sub: 'Sơ đồ tư duy 4 nhánh' },
    { id: 'weekly', group: 'study', name: 'Lịch ôn thi tuần', sub: 'Thứ 2 – CN · Mục tiêu' }
  ];

  function paperLabel(p) {
    const f = PAPER_TEMPLATES.find(function (t) { return t.id === p; });
    return f ? f.name : 'Kẻ ngang chuẩn';
  }

  function templateThumbSvg(id) {
    const stroke = 'rgba(15,25,45,0.22)';
    const accent = 'rgba(0,122,255,0.45)';
    const soft = 'rgba(0,122,255,0.08)';
    let inner = '';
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
          inner += '<rect x="' + (6 + c * 35) + '" y="' + (8 + r * 23) + '" width="31" height="19" rx="2" fill="' + (r === 3 && c === 1 ? soft : 'none') + '" stroke="' + (r === 3 && c === 1 ? accent : stroke) + '" stroke-width="0.8"/>';
        }
      }
    }
    return '<svg viewBox="0 0 78 104" fill="none" aria-hidden="true">' + inner + '</svg>';
  }

  function fullPageTemplateSvg(id) {
    const ln = 'rgba(15,25,45,0.12)';
    const acc = 'rgba(0,122,255,0.34)';
    const fill = 'rgba(0,122,255,0.05)';
    const txt = 'rgba(15,25,45,0.48)';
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
        + '<text x="54" y="64" fill="' + txt + '" font-size="13" font-weight="700">THEMA / CHỦ ĐỀ:</text>'
        + '<text x="540" y="64" fill="' + txt + '" font-size="13" font-weight="700">DATUM:</text>'
        + '<line x1="236" y1="132" x2="236" y2="874" stroke="' + acc + '" stroke-width="1.6"/>'
        + '<text x="42" y="152" fill="' + txt + '" font-size="12" font-weight="700">SCHLÜSSELWÖRTER / TỪ KHÓA</text>'
        + '<text x="254" y="152" fill="' + txt + '" font-size="12" font-weight="700">NOTIZEN / NỘI DUNG GHI CHÉP</text>'
        + rows
        + '<rect x="36" y="886" width="722" height="202" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="912" fill="' + txt + '" font-size="12" font-weight="700">ZUSAMMENFASSUNG / TÓM TẮT CỐT LÕI</text>'
        + '</svg>';
    }
    if (id === 'vocab') {
      let rows = '';
      for (let y = 148; y < 1088; y += 40) {
        rows += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="1"/>';
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="44" rx="8" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="61" fill="' + txt + '" font-size="14" font-weight="700">VOKABELN / BẢNG TỪ VỰNG DE ↔ VI</text>'
        + '<rect x="36" y="92" width="722" height="36" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.2"/>'
        + '<line x1="276" y1="92" x2="276" y2="1088" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<line x1="516" y1="92" x2="516" y2="1088" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<rect x="36" y="92" width="722" height="996" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="52" y="115" fill="' + txt + '" font-size="12" font-weight="700">DEUTSCH (ARTIKEL)</text>'
        + '<text x="292" y="115" fill="' + txt + '" font-size="12" font-weight="700">TIẾNG VIỆT</text>'
        + '<text x="532" y="115" fill="' + txt + '" font-size="12" font-weight="700">BEISPIEL / GHI CHÚ</text>'
        + rows
        + '</svg>';
    }
    if (id === 'rechnung') {
      let grid = '';
      for (let x = 64; x < 758; x += 28) grid += '<line x1="' + x + '" y1="216" x2="' + x + '" y2="924" stroke="' + ln + '" stroke-width="0.9"/>';
      for (let y = 216; y <= 924; y += 28) grid += '<line x1="36" y1="' + y + '" x2="758" y2="' + y + '" stroke="' + ln + '" stroke-width="0.9"/>';
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="162" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="60" fill="' + txt + '" font-size="13" font-weight="700">AUFGABE &amp; FORMEL / ĐỀ BÀI &amp; CÔNG THỨC (FACHRECHNEN)</text>'
        + '<rect x="36" y="216" width="722" height="708" stroke="' + acc + '" stroke-width="1.2"/>'
        + grid
        + '<rect x="36" y="944" width="722" height="142" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.6"/>'
        + '<text x="54" y="972" fill="' + txt + '" font-size="13" font-weight="700">ANTWORT / KẾT QUẢ CUỐI CÙNG (BRUTTO · NETTO · %)</text>'
        + '</svg>';
    }
    if (id === 'mindmap') {
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<line x1="397" y1="540" x2="190" y2="210" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="604" y2="210" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="190" y2="870" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<line x1="397" y1="540" x2="604" y2="870" stroke="' + acc + '" stroke-width="2" stroke-dasharray="6 5"/>'
        + '<rect x="44" y="64" width="300" height="230" rx="16" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="64" y="92" fill="' + txt + '" font-size="12" font-weight="700">1. NHÁNH CHÍNH</text>'
        + '<rect x="450" y="64" width="300" height="230" rx="16" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="470" y="92" fill="' + txt + '" font-size="12" font-weight="700">2. NHÁNH CHÍNH</text>'
        + '<rect x="44" y="790" width="300" height="260" rx="16" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="64" y="818" fill="' + txt + '" font-size="12" font-weight="700">3. NHÁNH CHÍNH</text>'
        + '<rect x="450" y="790" width="300" height="260" rx="16" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="470" y="818" fill="' + txt + '" font-size="12" font-weight="700">4. NHÁNH CHÍNH</text>'
        + '<rect x="247" y="458" width="300" height="164" rx="22" fill="' + fill + '" stroke="' + acc + '" stroke-width="2"/>'
        + '<text x="397" y="492" text-anchor="middle" fill="' + txt + '" font-size="14" font-weight="700">HAUPTTHEMA / CHỦ ĐỀ TRUNG TÂM</text>'
        + '</svg>';
    }
    if (id === 'weekly') {
      const days = ['MONTAG · THỨ 2', 'DIENSTAG · THỨ 3', 'MITTWOCH · THỨ 4', 'DONNERSTAG · THỨ 5', 'FREITAG · THỨ 6', 'SAMSTAG · THỨ 7', 'SONNTAG · CHỦ NHẬT', 'ZIELE & TO-DO · MỤC TIÊU TUẦN'];
      let boxes = '';
      for (let i = 0; i < 8; i++) {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 36 + col * 370;
        const y = 96 + row * 246;
        const isGoal = i === 7;
        boxes += '<rect x="' + x + '" y="' + y + '" width="352" height="228" rx="12" fill="' + (isGoal ? fill : 'none') + '" stroke="' + acc + '" stroke-width="1.4"/>'
          + '<line x1="' + x + '" y1="' + (y + 34) + '" x2="' + (x + 352) + '" y2="' + (y + 34) + '" stroke="' + acc + '" stroke-width="1"/>'
          + '<text x="' + (x + 14) + '" y="' + (y + 22) + '" fill="' + txt + '" font-size="11.5" font-weight="700">' + days[i] + '</text>';
        for (let ly = y + 68; ly < y + 216; ly += 32) {
          boxes += '<line x1="' + (x + 14) + '" y1="' + ly + '" x2="' + (x + 338) + '" y2="' + ly + '" stroke="' + ln + '" stroke-width="0.9"/>';
        }
      }
      return '<svg viewBox="0 0 794 1123" fill="none" aria-hidden="true">'
        + '<rect x="36" y="34" width="722" height="46" rx="10" fill="' + fill + '" stroke="' + acc + '" stroke-width="1.4"/>'
        + '<text x="54" y="62" fill="' + txt + '" font-size="14" font-weight="700">LERNPLAN WOCHE / KẾ HOẠCH ÔN THI TUẦN</text>'
        + boxes
        + '</svg>';
    }
    return '';
  }

  function buildTemplatePickerHtml(selectedId) {
    function renderGroup(groupKey, title) {
      let s = '<div class="an-tpl-group-lbl">' + title + '</div><div class="an-tpl-grid">';
      PAPER_TEMPLATES.filter(function (t) { return t.group === groupKey; }).forEach(function (t) {
        const active = t.id === selectedId ? ' is-active' : '';
        s += '<button type="button" class="an-tpl-card' + active + '" data-pick-tpl="' + t.id + '">'
          + '<span class="an-tpl-thumb">' + templateThumbSvg(t.id) + '</span>'
          + '<span class="an-tpl-name">' + esc(t.name) + '</span>'
          + '<span class="an-tpl-sub">' + esc(t.sub) + '</span>'
          + '</button>';
      });
      return s + '</div>';
    }
    return renderGroup('basic', 'Giấy ghi chép cơ bản') + renderGroup('study', 'Mẫu học tập sẵn cho Azubi');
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
    okBtn.textContent = (opts && opts.okText) ? opts.okText : 'Tạo ngay';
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
    openModal('Thêm năm học / Nhóm mới',
      '<div class="an-field"><label for="mYearName">Tên năm hoặc nhóm</label><input id="mYearName" type="text" placeholder="VD: 4. Jahr / Ôn thi riêng / Thực tập"></div>'
      + '<div class="an-field"><label for="mYearSub">Mô tả ngắn</label><input id="mYearSub" type="text" placeholder="VD: Ghi chú tổng hợp tự học"></div>',
      function () {
        const name = (document.getElementById('mYearName').value || '').trim();
        const sub = (document.getElementById('mYearSub').value || '').trim();
        if (!name) { toast('Vui lòng nhập tên năm hoặc nhóm'); return false; }
        const id = uid('yr');
        state.years.push({ id: id, name: name, subtitle: sub || 'Nhóm tự tạo', faecher: [] });
        activeYearId = id;
        activeFachId = null;
        scheduleSave(true);
        renderShelf();
        toast('Đã thêm ' + name);
        return true;
      }
    );
  }

  function openAddFachModal() {
    const year = getYear(activeYearId);
    if (!year) return;
    openModal('Thêm môn (Fach) vào ' + year.name,
      '<div class="an-field"><label for="mFachCode">Mã môn (ngắn gọn)</label><input id="mFachCode" type="text" maxlength="14" placeholder="VD: Fachrechnen, Küche, Wein"></div>'
      + '<div class="an-field"><label for="mFachName">Tên môn đầy đủ</label><input id="mFachName" type="text" placeholder="VD: Tính toán nhà hàng / Kiến thức rượu vang"></div>'
      + '<div class="an-field"><label for="mFachDesc">Ghi chú môn học (tùy chọn)</label><input id="mFachDesc" type="text" placeholder="VD: Công thức, bài tập trên lớp"></div>',
      function () {
        const code = (document.getElementById('mFachCode').value || '').trim();
        const name = (document.getElementById('mFachName').value || '').trim();
        const desc = (document.getElementById('mFachDesc').value || '').trim();
        if (!code && !name) { toast('Vui lòng nhập mã hoặc tên môn'); return false; }
        year.faecher.push({
          id: uid('fach'),
          code: code || name.slice(0, 6).toUpperCase(),
          name: name || code,
          desc: desc || 'Môn học tự thêm',
          icon: 'folder',
          isDefault: false
        });
        scheduleSave(true);
        renderShelf();
        toast('Đã thêm môn ' + (code || name));
        return true;
      }
    );
  }

  function openNewBookModal() {
    const found = findFach(activeFachId);
    if (!found) return;
    let pickedPaper = 'lined';
    openModal('Tạo sổ ghi chú mới · ' + found.fach.code,
      '<div class="an-field"><label for="mBookTitle">Tiêu đề sổ / bài học</label><input id="mBookTitle" type="text" placeholder="VD: LF 2 · Warenannahme & FIFO"></div>'
      + '<div style="margin-top:4px">' + buildTemplatePickerHtml(pickedPaper) + '</div>',
      function () {
        const title = (document.getElementById('mBookTitle').value || '').trim() || ('Ghi chú ' + found.fach.code + ' · ' + fmtDate(Date.now()));
        const book = createNotebook(found.fach.id, title, [{ id: uid('pg'), paper: pickedPaper, bgImage: null, strokes: [], textBoxes: [] }]);
        openEditor(book.id);
        return true;
      },
      { wide: true, okText: 'Tạo sổ' }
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
  }

  function openTemplateGalleryModal() {
    const pg = getCurrentPage();
    if (!pg) return;
    let pickedPaper = pg.paper || 'lined';
    openModal('Kho mẫu giấy & mẫu học tập sẵn',
      buildTemplatePickerHtml(pickedPaper),
      function () {
        pg.paper = pickedPaper;
        const book = getBook(activeBookId);
        if (book) book.updatedAt = Date.now();
        renderEditorPage();
        scheduleSave(true);
        toast('Đã áp dụng mẫu: ' + paperLabel(pickedPaper));
        return true;
      },
      { wide: true, okText: 'Áp dụng cho trang này' }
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
        else reject(new Error('Không khởi tạo được PDF.js'));
      };
      s.onerror = function () { reject(new Error('Không tải được thư viện PDF.js (kiểm tra kết nối mạng)')); };
      document.head.appendChild(s);
    });
  }

  /* ===== PDF / Image Import (iOS Safari compatible, no cross-origin worker error) ===== */
  async function handleFileImport(file, mode) {
    if (!file) return;
    const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
    const isImg = /^image\//i.test(file.type || '') || /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(file.name || '');
    if (!isPdf && !isImg) {
      toast('Chỉ hỗ trợ file PDF hoặc ảnh (PNG/JPG/WEBP)');
      return;
    }

    toast(isPdf ? 'Đang mở file PDF...' : 'Đang tải ảnh lên...');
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
          pg.images.push({
            id: uid('img'),
            x: 110,
            y: 140,
            w: 420,
            src: dataUrl
          });
          if (book) book.updatedAt = Date.now();
          renderTextBoxes(false);
          scheduleSave(true);
          toast('Đã chèn ảnh lên trang (kéo thả & chỉnh cỡ góc dưới phải)');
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
          toast('Đang nhập PDF: trang ' + i + ' / ' + maxPages + '...');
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
        if (pdf.numPages > 40) toast('Đã nhập 40 trang đầu của PDF để tối ưu tốc độ');
      }

      if (mode === 'book' && activeFachId) {
        const title = (file.name || 'Tài liệu').replace(/\.[^.]+$/, '');
        const book = createNotebook(activeFachId, title, newPages);
        openEditor(book.id);
        toast('Đã tạo sổ mới (' + newPages.length + ' trang) từ ' + file.name);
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
        toast('Đã tự động tạo ' + newPages.length + ' trang mới từ PDF');
      }
    } catch (err) {
      toast('Lỗi đọc file: ' + (err && err.message ? err.message : 'không xác định'));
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
        reader.onerror = function () { reject(new Error('Không đọc được ảnh này')); };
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

    const wrap = document.getElementById('anPageWrap');
    if (wrap) wrap.setAttribute('data-paper', pg.paper || 'lined');

    const tplLayer = document.getElementById('anTplLayer');
    if (tplLayer) tplLayer.innerHTML = fullPageTemplateSvg(pg.paper || 'lined');

    const activePaperLbl = document.getElementById('anActivePaperLbl');
    if (activePaperLbl) activePaperLbl.textContent = paperLabel(pg.paper || 'lined');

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
    if (pageInfo) pageInfo.textContent = 'Trang ' + (activePageIdx + 1) + ' / ' + book.pages.length;

    const prevBtn = document.getElementById('anPrevPage');
    const nextBtn = document.getElementById('anNextPage');
    if (prevBtn) prevBtn.disabled = activePageIdx <= 0;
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
      syncTextBoxSelection();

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
          type: 'shape',
          shape: activeShape,
          color: penColor,
          size: penSize,
          opacity: penOpacity / 100,
          pts: [pt, pt]
        };
      } else {
        currentStroke = {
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
      bar.innerHTML = IC.move + '<span>Kéo</span><button type="button" data-del-tb="' + esc(tb.id) + '" title="Xóa khung chữ">' + IC.x + '</button>';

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
      head.innerHTML = '<span>Ghi chú</span><button type="button" data-del-sn="' + esc(sn.id) + '" title="Xóa ghi chú dính">' + IC.x + '</button>';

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

    // Also render Draggable & Resizable Inserted Images on the page
    (pg.images || []).forEach(function (im) {
      const box = document.createElement('div');
      box.className = 'an-img-box';
      box.style.left = im.x + 'px';
      box.style.top = im.y + 'px';
      box.style.width = (im.w || 360) + 'px';

      const bar = document.createElement('div');
      bar.className = 'an-img-box__bar';
      bar.innerHTML = IC.move + '<span>Kéo ảnh</span><button type="button" data-del-img="' + esc(im.id) + '" title="Xóa ảnh">' + IC.x + '</button>';

      const imgEl = document.createElement('img');
      imgEl.src = im.src;
      imgEl.alt = 'Ảnh chèn trong ghi chú';

      const resizeHandle = document.createElement('div');
      resizeHandle.className = 'an-img-box__resize';
      resizeHandle.title = 'Kéo để đổi kích thước ảnh';

      box.addEventListener('pointerdown', function (e) {
        if (e.target.closest('[data-del-img]') || e.target === resizeHandle) return;
        document.querySelectorAll('.an-img-box.is-selected').forEach(function (el) { el.classList.remove('is-selected'); });
        box.classList.add('is-selected');
        if (e.target.closest('.an-img-box__bar') || tool === 'pan') {
          e.preventDefault();
          const sx = e.clientX, sy = e.clientY;
          const ox = im.x, oy = im.y;
          function onMove(ev) {
            im.x = Math.max(8, Math.min(PAGE_W - 80, Math.round(ox + (ev.clientX - sx) / zoom)));
            im.y = Math.max(8, Math.min(PAGE_H - 80, Math.round(oy + (ev.clientY - sy) / zoom)));
            box.style.left = im.x + 'px';
            box.style.top = im.y + 'px';
          }
          function onUp() {
            w.removeEventListener('pointermove', onMove);
            w.removeEventListener('pointerup', onUp);
            scheduleSave();
          }
          w.addEventListener('pointermove', onMove);
          w.addEventListener('pointerup', onUp);
        }
      });

      resizeHandle.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        e.stopPropagation();
        const sx = e.clientX;
        const ow = im.w || 360;
        function onMove(ev) {
          im.w = Math.max(90, Math.min(PAGE_W - 24, Math.round(ow + (ev.clientX - sx) / zoom)));
          box.style.width = im.w + 'px';
        }
        function onUp() {
          w.removeEventListener('pointermove', onMove);
          w.removeEventListener('pointerup', onUp);
          scheduleSave();
        }
        w.addEventListener('pointermove', onMove);
        w.addEventListener('pointerup', onUp);
      });

      bar.querySelector('[data-del-img]').addEventListener('click', function (e) {
        e.stopPropagation();
        pushUndo();
        pg.images = (pg.images || []).filter(function (item) { return item.id !== im.id; });
        renderTextBoxes(false);
        scheduleSave();
      });

      box.appendChild(bar);
      box.appendChild(imgEl);
      box.appendChild(resizeHandle);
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

    // Morph the GoodNotes Floating Contextual Pill based on active tool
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

  /* ===== Export Current Page as PNG ===== */
  function exportCurrentPagePNG() {
    const pg = getCurrentPage();
    const book = getBook(activeBookId);
    if (!pg || !book) return;

    const out = document.createElement('canvas');
    out.width = PAGE_W;
    out.height = PAGE_H;
    const ctx = out.getContext('2d');

    ctx.fillStyle = '#FFFDF8';
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    // Draw paper lines if no bgImage
    if (pg.paper === 'lined') {
      ctx.strokeStyle = 'rgba(181,162,124,0.4)';
      ctx.lineWidth = 1;
      for (let y = 72; y < PAGE_H; y += 32) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PAGE_W, y); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(154,70,7,0.25)';
      ctx.beginPath(); ctx.moveTo(64, 0); ctx.lineTo(64, PAGE_H); ctx.stroke();
    } else if (pg.paper === 'grid') {
      ctx.strokeStyle = 'rgba(181,162,124,0.3)';
      ctx.lineWidth = 1;
      for (let x = 28; x < PAGE_W; x += 28) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, PAGE_H); ctx.stroke(); }
      for (let y = 28; y < PAGE_H; y += 28) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(PAGE_W, y); ctx.stroke(); }
    }

    function finishExport() {
      (pg.strokes || []).forEach(function (st) { drawStroke(ctx, st); });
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

      const a = document.createElement('a');
      a.download = (book.title || 'AzubiNote').replace(/[^\w\-]+/g, '_') + '_p' + (activePageIdx + 1) + '.png';
      a.href = out.toDataURL('image/png');
      a.click();
      toast('Đã xuất ảnh PNG trang ' + (activePageIdx + 1));
    }

    if (pg.bgImage) {
      const img = new Image();
      img.onload = function () {
        const scale = Math.min(PAGE_W / img.width, PAGE_H / img.height);
        const dw = img.width * scale, dh = img.height * scale;
        ctx.drawImage(img, (PAGE_W - dw) / 2, (PAGE_H - dh) / 2, dw, dh);
        finishExport();
      };
      img.onerror = finishExport;
      img.src = pg.bgImage;
    } else {
      finishExport();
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
      out.textContent = 'Nhập từ hoặc câu tiếng Đức / tiếng Việt để dịch nhanh...';
      if (meta) meta.textContent = '';
      lastTranslation = '';
      return;
    }

    const offlineHit = lookupOfflineDict(text, trDir);
    if (offlineHit) {
      out.textContent = offlineHit;
      lastTranslation = text + ' → ' + offlineHit;
      if (meta) meta.textContent = 'Từ điển chuyên ngành AzubiHub (Offline)';
      return;
    }

    out.textContent = 'Đang dịch...';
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
        if (meta) meta.textContent = 'Dịch trực tuyến (' + (trDir === 'de-vi' ? 'DE → VI' : 'VI → DE') + ')';
      } else {
        out.textContent = 'Không tìm thấy bản dịch phù hợp.';
      }
    } catch (_) {
      out.textContent = 'Đang ngoại tuyến — chỉ hỗ trợ từ điển chuyên ngành có sẵn khi mất mạng.';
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
        dirLbl.textContent = trDir === 'de-vi' ? 'Deutsch → Tiếng Việt' : 'Tiếng Việt → Deutsch';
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
        if (!lastTranslation) { toast('Chưa có bản dịch để chèn'); return; }
        addTextBox(80, 120, lastTranslation);
        toast('Đã chèn bản dịch vào trang ghi chú');
      });
    }

    // Quick sample chips
    document.querySelectorAll('.an-tr-chip').forEach(function (ch) {
      ch.addEventListener('click', function () {
        if (inp) inp.value = ch.textContent;
        trDir = 'de-vi';
        if (dirLbl) dirLbl.textContent = 'Deutsch → Tiếng Việt';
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
        calcVal = 'Lỗi';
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
      if (calcResetNext || calcVal === '0' || calcVal === 'Lỗi') {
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
        toast('Đã chèn kết quả tính vào ghi chú');
      });
    }
    makeWidgetDraggable(widget);
    renderCalc();
  }

  /* ===== PEN STUDIO (Nib Settings & Live Stroke Preview) ===== */
  const NIB_LABELS = {
    fountain: 'Bút máy',
    ballpen: 'Bút bi',
    brush: 'Bút lông',
    pencil: 'Bút chì'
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
        if (activeNibLbl) activeNibLbl.textContent = NIB_LABELS[penNib] || 'Bút';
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
        const next = prompt('Đổi tên cuốn sổ:', book.title);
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
        if (!confirm('Xóa toàn bộ nét viết, chữ và ghi chú dính trên trang này?')) return;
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
      if (lbl) lbl.textContent = straightLine ? 'Thước kẻ (Đang bật)' : 'Thước kẻ (Bật vẽ thẳng)';
      accRuler.classList.toggle('is-active', straightLine);
      toast(straightLine ? 'Đã bật chế độ Thước kẻ (vẽ thẳng)' : 'Đã tắt chế độ Thước kẻ');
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
      openModal('Cử chỉ ngón tay trên iPad / iPhone',
        '<div style="display:flex;flex-direction:column;gap:10px;font-size:.88rem;line-height:1.5">'
        + '<div><strong>2 ngón chạm 2 lần:</strong> Hoàn tác (Undo / Back)</div>'
        + '<div><strong>3 ngón chạm 2 lần:</strong> Làm lại (Redo)</div>'
        + '<div><strong>3 ngón quẹt trái:</strong> Sang trang tiếp theo</div>'
        + '<div><strong>3 ngón quẹt phải:</strong> Quay lại trang trước</div>'
        + '<div><strong>2 ngón chụm / mở:</strong> Thu nhỏ / Phóng to trang giấy</div>'
        + '</div>',
        function () { return true; },
        { okText: 'Đã hiểu' }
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
      book.pages.push({ id: uid('pg'), paper: (cur && cur.paper) || 'lined', bgImage: null, strokes: [], textBoxes: [] });
      activePageIdx = book.pages.length - 1;
      book.updatedAt = Date.now();
      undoStack = [];
      redoStack = [];
      renderEditorPage();
      scheduleSave(true);
      toast('Đã thêm trang ' + book.pages.length);
    });
    if (delPg) delPg.addEventListener('click', function () {
      const book = getBook(activeBookId);
      if (!book || book.pages.length <= 1) { toast('Sổ phải có ít nhất 1 trang'); return; }
      if (!confirm('Xóa trang hiện tại?')) return;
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
            toast('Trang ' + (activePageIdx + 1) + ' / ' + book.pages.length);
          } else {
            toast('Đang ở trang cuối — bấm + để thêm trang');
          }
        } else {
          if (activePageIdx > 0) {
            activePageIdx--;
            undoStack = [];
            redoStack = [];
            selectedTboxId = null;
            renderEditorPage();
            toast('Trang ' + (activePageIdx + 1) + ' / ' + book.pages.length);
          } else {
            toast('Đang ở trang đầu tiên');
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
              toast('Hoàn tác (Undo)');
            } else {
              toast('Không còn thao tác để hoàn tác');
            }
          } else {
            last2Tap = now;
          }
        } else if (g.maxFingers === 3) {
          if (now - last3Tap < 380) {
            last3Tap = 0;
            if (redoStack.length) {
              doRedo();
              toast('Làm lại (Redo)');
            } else {
              toast('Không còn thao tác để làm lại');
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

  /* ===== Boot ===== */
  async function bootState() {
    state = await loadState();
    if (!state.years || !state.years.length) state = defaultState();
    activeYearId = state.years[0].id;
    renderShelf();
  }
  document.addEventListener('DOMContentLoaded', async function () {
    bindEvents();
    await bootState();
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
