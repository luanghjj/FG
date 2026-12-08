/* ==========================================================================
   AzubiHub · IHK Berichtsheft Portal Engine
   Übersicht (Dashboard) · Jahresübersicht (12-Month Cal) · Wochenübersicht
   ========================================================================== */
(function (w) {
  'use strict';

  const STORAGE_KEY = 'azubi_ihk_berichtsheft_v2';
  const MONTHS_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const MONTHS_SHORT = ['JAN', 'FEB', 'MÄR', 'APR', 'MAI', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEZ'];
  const DAYS_DE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
  const DAYS_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const DAY_TYPES = ['Keine Auswahl', 'Betrieb', 'Berufsschule', 'arbeitsfrei', 'Urlaub', 'krank', 'ÜLU/ÜBL', 'Sonstiges'];

  /* ===== Monochrome Inline Feather SVGs ===== */
  function svg(paths) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + paths + '</svg>';
  }
  const IC = {
    doc: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>'),
    pen: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    send: svg('<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>'),
    x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    check: svg('<polyline points="20 6 9 17 4 12"/>'),
    list: svg('<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>'),
    plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
    trash: svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/>')
  };

  /* ===== Quick Gastronomie DE Phrase Suggestions by Day Type ===== */
  const QUICK_PHRASES = {
    Betrieb: [
      'Mise en place im Gastraum durchgeführt (Besteck & Gläser poliert).',
      'Gäste empfangen, platziert und zu Speisen & Getränken beraten.',
      'Bestellungen im Kassensystem (POS) aufgenommen und serviert.',
      'Warenannahme kontrolliert (Lieferschein, Temperatur, MHD) & FIFO eingeräumt.',
      'Reinigungs- und Hygienearbeiten nach HACCP-Plan durchgeführt.',
      'Heiß- und Kaltgetränke fachgerecht zubereitet und ausgeschenkt.'
    ],
    Berufsschule: [
      'BfK-1 (LF 2): Beschaffung, Warenannahme, Lagerung und FIFO.',
      'BfK-1 (LF 3/6): Hygiene, HACCP, 14 Allergene und Menüregeln.',
      'BfK-1 (LF 9): Zahlungsarten, Bewirtungsvertrag und Umsatzsteuer.',
      'BfK-2 (LF 5/10): Servicearten, Getränkekunde und Fleischkunde.',
      'WiKO: Ausbildungsvertrag, Rechte/Pflichten und Sozialversicherung.',
      'Deutsch / GK: Inhaltsangabe, Visualisierung und Grundgesetz.'
    ],
    'ÜLU/ÜBL': [
      'Überbetriebliche Lehrlingsunterweisung: Praktische Serviceübungen.',
      'Fachpraxis: Eindecken eines 4-Gang-Menüs und Serviettentechniken.'
    ],
    Sonstiges: [
      'Betriebliche Unterweisung: Arbeitssicherheit und Brandschutz.',
      'Prüfungsvorbereitung Zwischen- / Abschlussprüfung.'
    ]
  };

  /* ===== State ===== */
  let state = {
    profile: {
      vorname: 'Azubi',
      nachname: '',
      betrieb: 'Ausbildungsbetrieb',
      startDate: '2026-07-21',
      endDate: '2028-07-31',
      savedSigAzubi: ''
    },
    // keyed by Monday ISO date, e.g. '2026-12-07'
    weeks: {},
    history: []
  };

  let currentView = 'dashboard'; // dashboard | year | week
  let calYear = new Date().getFullYear();
  let selectedWeekIso = toIso(getMonday(new Date()));
  let openAddFormDay = null; // 0..6 when inline "Neuen Eintrag hinzufügen" form is open
  let addFormMins = 0;

  /* ===== Date & ISO Week Helpers ===== */
  function toIso(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }

  function parseIso(iso) {
    return new Date(iso + 'T12:00:00');
  }

  function getMonday(d) {
    const copy = new Date(d.getTime());
    copy.setHours(12, 0, 0, 0);
    const day = copy.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    copy.setDate(copy.getDate() + diff);
    return copy;
  }

  function addDays(iso, n) {
    const d = parseIso(iso);
    d.setDate(d.getDate() + n);
    return toIso(d);
  }

  function fmtDe(iso) {
    if (!iso || iso.length < 10) return '—';
    const p = iso.slice(0, 10).split('-');
    return p[2] + '.' + p[1] + '.' + p[0];
  }

  function getIsoWeekInfo(iso) {
    const d = parseIso(iso);
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    const kw = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return { kw: kw, year: d.getUTCFullYear() };
  }

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let _toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('bhToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  /* ===== Persistence ===== */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          state.profile = Object.assign(state.profile, parsed.profile || {});
          state.weeks = parsed.weeks || {};
          state.history = Array.isArray(parsed.history) ? parsed.history : [];
        }
      } else if (w.LearnDB && w.LearnDB.getPlayer) {
        const p = w.LearnDB.getPlayer();
        if (p) state.profile.vorname = p;
      }
    } catch (_) {}
  }

  let _cloudSyncTimer = null;
  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    if (w.LearnDB && w.LearnDB.syncSaveBerichtsheft && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) {
      clearTimeout(_cloudSyncTimer);
      _cloudSyncTimer = setTimeout(function () {
        w.LearnDB.syncSaveBerichtsheft(w.LearnDB.getPlayer(), state);
      }, 900);
    }
  }

  async function syncFromCloud() {
    if (!w.LearnDB || !w.LearnDB.syncLoadBerichtsheft || !w.LearnDB.getPlayer) return;
    const pl = w.LearnDB.getPlayer();
    if (!pl) return;
    try {
      const cloud = await w.LearnDB.syncLoadBerichtsheft(pl);
      if (!cloud || typeof cloud !== 'object') return;
      let changed = false;
      if (cloud.profile) {
        if (!state.profile.vorname || state.profile.vorname === 'Azubi') {
          state.profile = Object.assign(state.profile, cloud.profile);
          changed = true;
        }
      }
      if (cloud.weeks && typeof cloud.weeks === 'object') {
        Object.keys(cloud.weeks).forEach(function (wkKey) {
          if (!state.weeks[wkKey]) {
            state.weeks[wkKey] = cloud.weeks[wkKey];
            changed = true;
          }
        });
      }
      if (changed) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
        switchView(currentView);
        toast((w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi()) ? 'Đã đồng bộ Berichtsheft từ Cloud' : 'Berichtsheft aus der Cloud synchronisiert');
      }
    } catch (_) {}
  }

  async function autoFillWeekFromAzubiHub() {
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    const rec = ensureWeekRecord(selectedWeekIso);
    const items = [];

    // 1. Pull recent AzubiNotes notebooks (matches azubinotes_state_v2::<slug>)
    try {
      if (w.indexedDB) {
        const pl = (localStorage.getItem('learn_player_name') || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
        const keysToTry = [
          'azubinotes_state_v2::' + (pl || 'guest'),
          'azubinotes_state_v2::guest',
          'azubinotes_state_v2'
        ];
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
                if (i >= keysToTry.length) { resolve([]); return; }
                const g = store.get(keysToTry[i++]);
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
        books.slice(0, 4).forEach(function (b) {
          if (b && b.title) items.push('Berufsschule · Fachnotiz: ' + b.title);
        });
      }
    } catch (_) {}

    // 2. Pull completed themes from localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (/^(bfk1_status|fach_status)/.test(k)) {
          const obj = JSON.parse(localStorage.getItem(k) || '{}');
          Object.keys(obj).forEach(function (tid) {
            if (obj[tid] === 2 && items.length < 6) items.push('Berufsschule · Thema erarbeitet: ' + tid);
          });
        }
      }
    } catch (_) {}

    if (!items.length) {
      toast(isVi ? 'Chưa có sổ AzubiNotes hoặc bài học nào để tự điền' : 'Keine AzubiNotes oder Lernfelder zum Übernehmen gefunden');
      return;
    }

    // Pick first Berufsschule day, or first empty weekday, else Monday
    let dayIdx = rec.days.findIndex(function (d) { return d.type === 'Berufsschule'; });
    if (dayIdx < 0) dayIdx = rec.days.findIndex(function (d) { return d.type === 'Keine Auswahl'; });
    if (dayIdx < 0) dayIdx = 0;

    rec.days[dayIdx].type = 'Berufsschule';
    rec.days[dayIdx].entries = rec.days[dayIdx].entries || [];
    const existingSet = new Set(rec.days[dayIdx].entries.map(function (e) { return e.text; }));
    let added = 0;
    items.slice(0, 4).forEach(function (txt) {
      if (!existingSet.has(txt)) {
        rec.days[dayIdx].entries.push({ id: 'af_' + Date.now() + '_' + added, text: txt, hours: 1, mins: 30 });
        added++;
      }
    });
    saveState();
    renderWeekView();
    toast(isVi
      ? ('Đã tự điền ' + added + ' mục từ AzubiHub!')
      : (added + ' Einträge aus AzubiHub übernommen!'));
  }

  function logHistory(status, weekIso) {
    const info = getIsoWeekInfo(weekIso);
    const now = new Date();
    const ts = fmtDe(toIso(now)) + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    state.history.unshift({
      status: status,
      weekIso: weekIso,
      kw: info.kw,
      year: info.year,
      ts: ts
    });
    if (state.history.length > 20) state.history.length = 20;
  }

  /* ===== Core Business Logic: Sollberichte & Week Status ===== */
  function getAusbildungMondayRange() {
    const startMon = toIso(getMonday(parseIso(state.profile.startDate || '2026-07-21')));
    const endMon = toIso(getMonday(parseIso(state.profile.endDate || '2028-07-31')));
    const todayMon = toIso(getMonday(new Date()));
    return { startMon: startMon, endMon: endMon, todayMon: todayMon };
  }

  function getWeekNr(weekIso) {
    const rng = getAusbildungMondayRange();
    const diffDays = Math.round((parseIso(weekIso) - parseIso(rng.startMon)) / 86400000);
    return Math.max(1, Math.floor(diffDays / 7) + 1);
  }

  function getEffectiveWeekStatus(weekIso) {
    const rec = state.weeks[weekIso];
    if (rec && rec.status) return rec.status;
    const rng = getAusbildungMondayRange();
    if (weekIso < rng.startMon || weekIso > rng.endMon) return 'outside';
    if (weekIso <= rng.todayMon) return 'ausstehend';
    return 'leer';
  }

  function computeDashboardStats() {
    const rng = getAusbildungMondayRange();
    const counts = { ausstehend: 0, entwurf: 0, eingereicht: 0, abgelehnt: 0, genehmigt: 0, soll: 0 };
    const dayCounts = { Betrieb: 0, Berufsschule: 0, arbeitsfrei: 0, Urlaub: 0, krank: 0, 'ÜLU/ÜBL': 0, Sonstiges: 0 };

    // Walk every week from startMon up to min(todayMon, endMon)
    const limitMon = rng.todayMon < rng.endMon ? rng.todayMon : rng.endMon;
    let cur = rng.startMon;
    let guard = 0;
    while (cur <= limitMon && guard < 260) {
      counts.soll++;
      const st = getEffectiveWeekStatus(cur);
      if (counts[st] !== undefined) counts[st]++;
      cur = addDays(cur, 7);
      guard++;
    }

    // Count day types across all created weeks
    Object.keys(state.weeks).forEach(function (wkIso) {
      const wk = state.weeks[wkIso];
      if (!wk || !wk.days) return;
      for (let i = 0; i < 7; i++) {
        const d = wk.days[i];
        if (d && d.type && dayCounts[d.type] !== undefined) {
          dayCounts[d.type]++;
        }
      }
    });

    return { counts: counts, dayCounts: dayCounts };
  }

  function ensureWeekRecord(weekIso) {
    if (!state.weeks[weekIso]) {
      const days = [];
      for (let i = 0; i < 7; i++) days.push({ type: 'Keine Auswahl', entries: [] });
      state.weeks[weekIso] = {
        weekIso: weekIso,
        status: 'entwurf',
        abteilung: '',
        days: days,
        sigAzubi: state.profile.savedSigAzubi || '',
        sigBetrieb: ''
      };
      logHistory('entwurf', weekIso);
      saveState();
    }
    return state.weeks[weekIso];
  }

  function calcWeekMinutes(rec) {
    if (!rec || !rec.days) return 0;
    let total = 0;
    rec.days.forEach(function (d) {
      (d.entries || []).forEach(function (en) {
        total += (Number(en.hours) || 0) * 60 + (Number(en.mins) || 0);
      });
    });
    return total;
  }

  function fmtMinutes(totalMins) {
    const h = Math.floor(totalMins / 60);
    const m = totalMins % 60;
    return h + 'h ' + m + 'm';
  }

  function statusInfo(st) {
    const map = {
      ausstehend: { label: 'Ausstehend', color: '#f59e0b', ic: IC.doc },
      entwurf: { label: 'Entwurf', color: '#0ea5e9', ic: IC.pen },
      eingereicht: { label: 'Eingereicht', color: '#1f4370', ic: IC.send },
      abgelehnt: { label: 'Abgelehnt', color: '#e11d48', ic: IC.x },
      genehmigt: { label: 'Genehmigt', color: '#22c55e', ic: IC.check },
      leer: { label: 'Leer', color: '#94a3b8', ic: IC.doc }
    };
    return map[st] || map.ausstehend;
  }

  function fullName() {
    return ((state.profile.vorname || '') + ' ' + (state.profile.nachname || '')).trim() || 'Azubi';
  }

  function syncProfileBindings() {
    const name = fullName();
    const rangeTxt = fmtDe(state.profile.startDate) + ' bis ' + fmtDe(state.profile.endDate);
    const greet = document.getElementById('dashGreeting');
    const betr = document.getElementById('dashBetrieb');
    if (greet) greet.textContent = 'Hallo ' + name;
    if (betr) betr.textContent = state.profile.betrieb || 'Ausbildungsbetrieb';
    document.querySelectorAll('[data-bind-name]').forEach(function (el) { el.textContent = name; });
    document.querySelectorAll('[data-bind-range]').forEach(function (el) { el.textContent = rangeTxt; });
  }

  /* ===== View Switcher ===== */
  function switchView(viewName) {
    currentView = viewName;
    document.querySelectorAll('.bh-view').forEach(function (v) { v.classList.remove('is-active'); });
    const target = document.getElementById(viewName === 'year' ? 'viewYear' : (viewName === 'week' ? 'viewWeek' : 'viewDashboard'));
    if (target) target.classList.add('is-active');

    document.querySelectorAll('.bh-nav-tab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-view') === viewName);
    });
    document.querySelectorAll('.bh-subtab').forEach(function (t) {
      t.classList.toggle('is-active', t.getAttribute('data-view') === viewName);
    });

    syncProfileBindings();
    if (viewName === 'dashboard') renderDashboard();
    else if (viewName === 'year') renderYearCalendar();
    else if (viewName === 'week') renderWeekView();
    w.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ===== RENDER VIEW 1: DASHBOARD (ÜBERSICHT) ===== */
  function renderDashboard() {
    const stats = computeDashboardStats();
    const c = stats.counts;

    const kpis = [
      { key: 'ausstehend', cls: 'bh-kpi--ausstehend', num: c.ausstehend, title: 'Berichte ausstehend', sub: c.ausstehend + ' Standardbericht(e)', ic: IC.doc },
      { key: 'entwurf', cls: 'bh-kpi--entwurf', num: c.entwurf, title: 'Berichtsentwürfe', sub: c.entwurf + ' Standardbericht(e)', ic: IC.pen },
      { key: 'eingereicht', cls: 'bh-kpi--eingereicht', num: c.eingereicht, title: 'Berichte eingereicht', sub: c.eingereicht + ' Standardbericht(e)', ic: IC.send },
      { key: 'abgelehnt', cls: 'bh-kpi--abgelehnt', num: c.abgelehnt, title: 'Berichte abgelehnt', sub: c.abgelehnt + ' Standardbericht(e)', ic: IC.x },
      { key: 'genehmigt', cls: 'bh-kpi--genehmigt', num: c.genehmigt, title: 'Berichte genehmigt', sub: c.genehmigt + ' Standardbericht(e)', ic: IC.check },
      { key: 'soll', cls: 'bh-kpi--soll', num: c.soll, title: 'Sollberichte', sub: c.soll + ' Standardbericht(e)', ic: IC.list }
    ];

    const kpiHost = document.getElementById('dashKpiGrid');
    if (kpiHost) {
      kpiHost.innerHTML = kpis.map(function (k) {
        return '<button type="button" class="bh-kpi ' + k.cls + '" data-kpi-jump="' + k.key + '">'
          + '<div><div class="bh-kpi__num">' + k.num + '</div><div class="bh-kpi__title">' + k.title + '</div><div class="bh-kpi__sub">' + k.sub + '</div></div>'
          + '<span class="bh-kpi__ring">' + k.ic + '</span>'
          + '</button>';
      }).join('');
      kpiHost.querySelectorAll('[data-kpi-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () { switchView('year'); });
      });
    }

    // Donut Chart (CSS conic-gradient)
    const total = Math.max(1, c.soll);
    const segs = [
      { label: 'Ausstehend', val: c.ausstehend, color: '#f59e0b' },
      { label: 'Entwürfe', val: c.entwurf, color: '#0ea5e9' },
      { label: 'Eingereicht', val: c.eingereicht, color: '#1f4370' },
      { label: 'Abgelehnt', val: c.abgelehnt, color: '#e11d48' },
      { label: 'Genehmigt', val: c.genehmigt, color: '#22c55e' }
    ];
    let accPct = 0;
    const stops = [];
    segs.forEach(function (s) {
      if (s.val > 0) {
        const next = accPct + (s.val / total) * 100;
        stops.push(s.color + ' ' + accPct.toFixed(1) + '% ' + next.toFixed(1) + '%');
        accPct = next;
      }
    });
    const donut = document.getElementById('dashDonut');
    if (donut) {
      donut.style.background = stops.length ? ('conic-gradient(' + stops.join(', ') + ')') : 'conic-gradient(#cbd5e1 0% 100%)';
    }
    const dTot = document.getElementById('dashDonutTotal');
    if (dTot) dTot.textContent = String(c.soll);

    const legHost = document.getElementById('dashDonutLegend');
    if (legHost) {
      legHost.innerHTML = segs.map(function (s) {
        return '<div class="bh-legend-item"><span class="bh-legend-dot" style="color:' + s.color + '"></span><span>' + s.label + ' (' + s.val + ')</span></div>';
      }).join('');
    }

    // 7 Circular Day-Type Statistik Badges
    const dayHost = document.getElementById('dashDayCircles');
    if (dayHost) {
      const order = ['Betrieb', 'Berufsschule', 'arbeitsfrei', 'Urlaub', 'krank', 'ÜLU/ÜBL', 'Sonstiges'];
      dayHost.innerHTML = order.map(function (k) {
        return '<div class="bh-stat-circle"><div class="bh-stat-circle__num">' + (stats.dayCounts[k] || 0) + '</div><span>' + k + '</span></div>';
      }).join('');
    }

    // Status Standardberichte summary table
    const pct = c.soll ? Math.round((c.genehmigt / c.soll) * 100) : 0;
    const tbody = document.getElementById('dashStatusTableBody');
    if (tbody) {
      tbody.innerHTML = '<tr>'
        + '<td><strong>' + esc(fullName()) + '</strong></td>'
        + '<td><strong>' + pct + '%</strong></td>'
        + '<td><div class="bh-mini-badges">'
        + '<span class="bh-mini-badge">' + c.genehmigt + ' Genehmigt</span>'
        + '<span class="bh-mini-badge">' + c.abgelehnt + ' Abgelehnt</span>'
        + '<span class="bh-mini-badge">' + c.ausstehend + ' Ausstehend</span>'
        + '<span class="bh-mini-badge">' + c.entwurf + ' Entwurf</span>'
        + '<span class="bh-mini-badge">' + c.eingereicht + ' Eingereicht</span>'
        + '</div></td></tr>';
    }

    // Statusverlauf
    const histHost = document.getElementById('dashHistoryList');
    if (histHost) {
      if (!state.history.length) {
        histHost.innerHTML = '<div style="font-size:.84rem;color:var(--muted)">Noch keine Aktivitäten. Starte deine erste Woche in der Jahres- oder Wochenübersicht.</div>';
      } else {
        histHost.innerHTML = state.history.slice(0, 6).map(function (h) {
          const info = statusInfo(h.status);
          return '<div class="bh-history-row" data-jump-wk="' + esc(h.weekIso) + '">'
            + '<div class="bh-history-left">'
            + '<span class="bh-status-circle" style="color:' + info.color + '">' + info.ic + '</span>'
            + '<div><strong>' + info.label + '</strong><div style="font-size:.76rem;color:var(--muted)">Wochenbericht · KW ' + h.kw + ' ' + h.year + '</div></div>'
            + '</div>'
            + '<span class="bh-history-time">' + esc(h.ts) + '</span>'
            + '</div>';
        }).join('');
        histHost.querySelectorAll('[data-jump-wk]').forEach(function (row) {
          row.addEventListener('click', function () {
            selectedWeekIso = row.getAttribute('data-jump-wk');
            switchView('week');
          });
        });
      }
    }
  }

  /* ===== RENDER VIEW 2: JAHRESÜBERSICHT (12-MONTH MATRIX) ===== */
  function renderYearCalendar() {
    const lbl = document.getElementById('calYearLbl');
    if (lbl) lbl.textContent = String(calYear);
    const grid = document.getElementById('calMonthsGrid');
    if (!grid) return;

    let html = '';
    for (let m = 0; m < 12; m++) {
      const firstDay = new Date(calYear, m, 1, 12, 0, 0);
      const lastDay = new Date(calYear, m + 1, 0, 12, 0, 0);
      let curMon = getMonday(firstDay);

      let rows = '';
      while (curMon <= lastDay) {
        const monIso = toIso(curMon);
        const wkInfo = getIsoWeekInfo(monIso);
        const st = getEffectiveWeekStatus(monIso);
        const stMeta = statusInfo(st);
        const cls = st === 'outside' ? '' : ('st-' + st);

        let cells = '<td class="bh-cal-kw">' + wkInfo.kw + '</td>';
        for (let dIdx = 0; dIdx < 7; dIdx++) {
          const dayDate = new Date(curMon.getTime());
          dayDate.setDate(dayDate.getDate() + dIdx);
          if (dayDate.getMonth() === m) {
            cells += '<td class="bh-cal-day ' + cls + '">' + dayDate.getDate() + '</td>';
          } else {
            cells += '<td></td>';
          }
        }
        const stCell = st === 'outside'
          ? '<td class="bh-cal-st-ic"></td>'
          : '<td class="bh-cal-st-ic" style="color:' + stMeta.color + '" title="' + stMeta.label + '">' + stMeta.ic + '</td>';

        rows += '<tr class="bh-cal-wk" data-cal-wk="' + monIso + '">' + cells + stCell + '</tr>';
        curMon.setDate(curMon.getDate() + 7);
      }

      html += '<div class="bh-month-box">'
        + '<div class="bh-month-title">' + MONTHS_DE[m] + '</div>'
        + '<table class="bh-cal-tbl">'
        + '<thead><tr><th>KW</th><th>Mo</th><th>Di</th><th>Mi</th><th>Do</th><th>Fr</th><th>Sa</th><th>So</th><th>St</th></tr></thead>'
        + '<tbody>' + rows + '</tbody></table>'
        + '</div>';
    }
    grid.innerHTML = html;

    grid.querySelectorAll('[data-cal-wk]').forEach(function (tr) {
      tr.addEventListener('click', function () {
        selectedWeekIso = tr.getAttribute('data-cal-wk');
        openAddFormDay = null;
        switchView('week');
      });
    });
  }

  /* ===== RENDER VIEW 3: WOCHENÜBERSICHT (EXACT IHK WEEK DETAIL) ===== */
  function renderWeekView() {
    const info = getIsoWeekInfo(selectedWeekIso);
    const sunIso = addDays(selectedWeekIso, 6);
    const rec = state.weeks[selectedWeekIso] || null;
    const st = getEffectiveWeekStatus(selectedWeekIso);
    const stMeta = statusInfo(st);
    const nr = getWeekNr(selectedWeekIso);
    const totalMins = calcWeekMinutes(rec);

    document.getElementById('wkKwTitle').textContent = 'KW ' + info.kw + ' ' + info.year;
    document.getElementById('wkDateRange').textContent = fmtDe(selectedWeekIso) + ' - ' + fmtDe(sunIso);
    document.getElementById('wkNrVal').textContent = String(nr);
    document.getElementById('wkTotalTime').textContent = fmtMinutes(totalMins);
    document.getElementById('wkKwSmallBadge').innerHTML = 'KW ' + info.kw + '<br>' + info.year;

    const abSel = document.getElementById('wkAbteilung');
    if (abSel) abSel.value = (rec && rec.abteilung) || '';

    const stSel = document.getElementById('wkStatusSelect');
    if (stSel) stSel.value = st === 'leer' || st === 'outside' ? 'ausstehend' : st;

    const badgeHost = document.getElementById('wkStatusBadge');
    if (badgeHost) {
      badgeHost.innerHTML = '<span class="bh-status-pill" style="color:' + stMeta.color + '">'
        + '<span class="bh-status-circle">' + stMeta.ic + '</span>'
        + '<span>' + stMeta.label + '</span></span>';
    }

    const actionWrap = document.getElementById('wkPrimaryActionWrap');
    const editorBody = document.getElementById('wkEditorBody');

    if (!rec) {
      if (editorBody) editorBody.style.display = 'none';
      if (actionWrap) {
        actionWrap.innerHTML = '<div style="text-align:center;padding-top:8px">'
          + '<button type="button" class="bh-btn bh-btn--green" id="wkStartBtn" style="padding:11px 28px;font-size:.94rem">'
          + IC.plus + '<span>Neuen Bericht starten</span></button></div>';
        document.getElementById('wkStartBtn').addEventListener('click', function () {
          ensureWeekRecord(selectedWeekIso);
          renderWeekView();
          toast('Berichtsheft KW ' + info.kw + ' gestartet (Entwurf)');
        });
      }
      return;
    }

    if (editorBody) editorBody.style.display = 'block';
    if (actionWrap) {
      const btnLbl = rec.status === 'eingereicht'
        ? 'Als Genehmigt markieren'
        : (rec.status === 'genehmigt' ? 'Bericht genehmigt' : 'Woche zur Abnahme einreichen');
      actionWrap.innerHTML = '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">'
        + '<button type="button" class="bh-btn bh-btn--green" id="wkSubmitBtn" style="flex:1;max-width:340px;padding:10px 18px">'
        + IC.check + '<span>' + btnLbl + '</span></button></div>';
      document.getElementById('wkSubmitBtn').addEventListener('click', function () {
        if (rec.status === 'entwurf' || rec.status === 'ausstehend' || rec.status === 'abgelehnt') {
          rec.status = 'eingereicht';
          logHistory('eingereicht', selectedWeekIso);
          toast('Woche zur Abnahme eingereicht');
        } else if (rec.status === 'eingereicht') {
          rec.status = 'genehmigt';
          logHistory('genehmigt', selectedWeekIso);
          toast('Woche als Genehmigt markiert');
        }
        saveState();
        renderWeekView();
      });
    }

    // Sync KW Eintrag Auswahl checkboxes
    document.querySelectorAll('[data-wk-cat]').forEach(function (cb) {
      const cat = cb.getAttribute('data-wk-cat');
      cb.checked = (rec.days || []).some(function (d) { return d.type === cat; });
    });

    renderWeekDayCards(rec);
    loadSignatureCanvas('sigAzubiCanvas', rec.sigAzubi);
    loadSignatureCanvas('sigBetriebCanvas', rec.sigBetrieb);
  }

  function renderWeekDayCards(rec) {
    const grid = document.getElementById('wkDaysGrid');
    if (!grid) return;

    let html = '';
    for (let i = 0; i < 7; i++) {
      const dIso = addDays(selectedWeekIso, i);
      const dObj = parseIso(dIso);
      const dayNum = String(dObj.getDate()).padStart(2, '0') + '.';
      const monShort = MONTHS_SHORT[dObj.getMonth()];
      const dayData = rec.days[i] || { type: 'Keine Auswahl', entries: [] };
      const dayMins = (dayData.entries || []).reduce(function (a, e) { return a + (Number(e.hours) || 0) * 60 + (Number(e.mins) || 0); }, 0);
      const canHaveEntries = ['Betrieb', 'Berufsschule', 'ÜLU/ÜBL', 'Sonstiges'].includes(dayData.type);

      let optsHtml = DAY_TYPES.map(function (t) {
        return '<option value="' + esc(t) + '"' + (dayData.type === t ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('');

      let entriesHtml = '';
      if (canHaveEntries) {
        if ((dayData.entries || []).length) {
          entriesHtml += '<div class="bh-entries">';
          dayData.entries.forEach(function (en, eIdx) {
            entriesHtml += '<div class="bh-entry-row">'
              + '<div class="bh-entry-row__txt">' + esc(en.text) + '</div>'
              + '<span class="bh-entry-row__dur">' + (en.hours || 0) + 'h ' + String(en.mins || 0).padStart(2, '0') + 'm</span>'
              + '<button type="button" class="bh-btn bh-btn--icon bh-btn--ghost bh-btn--danger" data-del-entry="' + i + ':' + eIdx + '" title="Eintrag löschen">' + IC.trash + '</button>'
              + '</div>';
          });
          entriesHtml += '</div>';
        }

        if (openAddFormDay === i) {
          const phrases = QUICK_PHRASES[dayData.type] || QUICK_PHRASES.Betrieb;
          let hrOpts = '';
          for (let h = 0; h <= 12; h++) hrOpts += '<option value="' + h + '"' + (h === 8 ? ' selected' : '') + '>' + h + '</option>';
          entriesHtml += '<div class="bh-add-form">'
            + '<textarea id="addEntryTxt" placeholder="Neue Tätigkeit eingeben (oder Vorlage unten antippen)..."></textarea>'
            + '<div class="bh-dur-row">'
            + '<div style="display:flex;align-items:center;gap:6px"><span style="font-size:.76rem;font-weight:700;color:var(--muted)">Stunden</span>'
            + '<select id="addEntryHrs" class="bh-select" style="width:66px;padding:5px 8px">' + hrOpts + '</select></div>'
            + '<div style="display:flex;align-items:center;gap:6px"><span style="font-size:.76rem;font-weight:700;color:var(--muted)">Minuten</span>'
            + '<div class="bh-min-pills">'
            + [0, 15, 30, 45].map(function (m) {
                return '<button type="button" class="bh-min-pill' + (addFormMins === m ? ' is-active' : '') + '" data-min-pill="' + m + '">' + String(m).padStart(2, '0') + '</button>';
              }).join('')
            + '</div></div></div>'
            + '<div class="bh-phrase-bar"><span style="font-size:.72rem;font-weight:700;color:var(--muted)">Textbausteine (zum Einfügen antippen):</span>'
            + '<div class="bh-phrase-chips">'
            + phrases.map(function (p, pi) { return '<button type="button" class="bh-phrase-chip" data-qphrase="' + pi + '">' + esc(p) + '</button>'; }).join('')
            + '</div></div>'
            + '<div style="display:flex;gap:8px">'
            + '<button type="button" class="bh-btn bh-btn--green bh-btn--sm" id="saveEntryBtn">' + IC.check + '<span>Speichern</span></button>'
            + '<button type="button" class="bh-btn bh-btn--sm" id="cancelEntryBtn">Abbrechen</button>'
            + '</div></div>';
        } else {
          entriesHtml += '<div style="display:flex;justify-content:flex-end">'
            + '<button type="button" class="bh-btn bh-btn--navy bh-btn--sm" data-open-add="' + i + '">' + IC.plus + '<span>Neuen Eintrag hinzufügen</span></button>'
            + '</div>';
        }
      }

      html += '<div class="bh-day-card' + (i === 6 ? ' bh-day-card--sunday' : '') + '">'
        + '<div class="bh-day-card__head">'
        + '<div class="bh-date-badge">' + dayNum + '<span>' + monShort + '</span></div>'
        + '<div class="bh-day-card__name">' + DAYS_DE[i] + '</div>'
        + (dayMins > 0 ? '<span class="bh-day-card__hrs">' + fmtMinutes(dayMins) + '</span>' : '')
        + '</div>'
        + '<select class="bh-select" data-day-type="' + i + '">' + optsHtml + '</select>'
        + entriesHtml
        + '</div>';
    }

    grid.innerHTML = html;

    // Bind Day Type selects
    grid.querySelectorAll('[data-day-type]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const idx = Number(sel.getAttribute('data-day-type'));
        rec.days[idx].type = sel.value;
        if (['Betrieb', 'Berufsschule', 'ÜLU/ÜBL', 'Sonstiges'].includes(sel.value) && !(rec.days[idx].entries || []).length) {
          openAddFormDay = idx;
          addFormMins = 0;
        } else if (openAddFormDay === idx) {
          openAddFormDay = null;
        }
        saveState();
        renderWeekView();
      });
    });

    // Bind Open Add Entry button
    grid.querySelectorAll('[data-open-add]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openAddFormDay = Number(btn.getAttribute('data-open-add'));
        addFormMins = 0;
        renderWeekDayCards(rec);
        const ta = document.getElementById('addEntryTxt');
        if (ta) setTimeout(function () { ta.focus(); }, 30);
      });
    });

    // Bind Delete Entry
    grid.querySelectorAll('[data-del-entry]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const parts = btn.getAttribute('data-del-entry').split(':');
        const dIdx = Number(parts[0]), eIdx = Number(parts[1]);
        rec.days[dIdx].entries.splice(eIdx, 1);
        saveState();
        renderWeekView();
      });
    });

    // Bind Inline Add Form
    if (openAddFormDay !== null) {
      const dayType = rec.days[openAddFormDay].type;
      const phrases = QUICK_PHRASES[dayType] || QUICK_PHRASES.Betrieb;

      grid.querySelectorAll('[data-min-pill]').forEach(function (mp) {
        mp.addEventListener('click', function () {
          addFormMins = Number(mp.getAttribute('data-min-pill')) || 0;
          grid.querySelectorAll('[data-min-pill]').forEach(function (b) {
            b.classList.toggle('is-active', Number(b.getAttribute('data-min-pill')) === addFormMins);
          });
        });
      });

      grid.querySelectorAll('[data-qphrase]').forEach(function (qp) {
        qp.addEventListener('click', function () {
          const ta = document.getElementById('addEntryTxt');
          const txt = phrases[Number(qp.getAttribute('data-qphrase'))];
          if (ta && txt) {
            ta.value = ta.value.trim() ? (ta.value.trim() + '\n' + txt) : txt;
          }
        });
      });

      const saveBtn = document.getElementById('saveEntryBtn');
      if (saveBtn) {
        saveBtn.addEventListener('click', function () {
          const ta = document.getElementById('addEntryTxt');
          const hrsSel = document.getElementById('addEntryHrs');
          const text = (ta && ta.value || '').trim();
          if (!text) { toast('Bitte Tätigkeit eingeben'); return; }
          rec.days[openAddFormDay].entries = rec.days[openAddFormDay].entries || [];
          rec.days[openAddFormDay].entries.push({
            text: text,
            hours: Number(hrsSel ? hrsSel.value : 0) || 0,
            mins: addFormMins
          });
          openAddFormDay = null;
          saveState();
          renderWeekView();
          toast('Eintrag gespeichert');
        });
      }

      const cancelBtn = document.getElementById('cancelEntryBtn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', function () {
          openAddFormDay = null;
          renderWeekDayCards(rec);
        });
      }
    }
  }

  /* ===== Touch-Safe Signature Pads ===== */
  function initSignaturePad(canvasId, onSigned) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let drawing = false;
    let lastPt = null;

    function getPt(e) {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }

    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    canvas.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    canvas.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    canvas.addEventListener('pointerdown', function (e) {
      e.preventDefault();
      drawing = true;
      lastPt = getPt(e);
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      ctx.strokeStyle = '#0b1220';
      ctx.lineWidth = 2.1;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(lastPt.x + 0.1, lastPt.y + 0.1);
      ctx.stroke();
    });

    canvas.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      e.preventDefault();
      const pt = getPt(e);
      ctx.beginPath();
      ctx.moveTo(lastPt.x, lastPt.y);
      ctx.lineTo(pt.x, pt.y);
      ctx.stroke();
      lastPt = pt;
    });

    function finish() {
      if (!drawing) return;
      drawing = false;
      lastPt = null;
      onSigned(canvas.toDataURL('image/png'));
    }
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);
  }

  function loadSignatureCanvas(canvasId, dataUrl) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(w.devicePixelRatio || 1, 2);
    const wCss = rect.width || 320;
    const hCss = rect.height || 118;
    canvas.width = Math.round(wCss * dpr);
    canvas.height = Math.round(hCss * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, wCss, hCss);
    if (dataUrl) {
      const img = new Image();
      img.onload = function () { ctx.drawImage(img, 0, 0, wCss, hCss); };
      img.src = dataUrl;
    }
  }

  /* ===== OFFICIAL IHK A4 PDF EXPORT (EXACT MATCH TO SCREENSHOT 8) ===== */
  function openPdfModal() {
    const info = getIsoWeekInfo(selectedWeekIso);
    const sunIso = addDays(selectedWeekIso, 6);
    const lbl = document.getElementById('pdfModalWeekLbl');
    if (lbl) lbl.textContent = 'KW ' + info.kw + ' ' + info.year + '  ' + fmtDe(selectedWeekIso) + ' - ' + fmtDe(sunIso);
    document.getElementById('bhPdfModal').classList.add('is-open');
  }

  function closePdfModal() {
    document.getElementById('bhPdfModal').classList.remove('is-open');
  }

  function executePdfPrint() {
    closePdfModal();
    const info = getIsoWeekInfo(selectedWeekIso);
    const sunIso = addDays(selectedWeekIso, 6);
    const rec = state.weeks[selectedWeekIso] || { abteilung: '', days: [], sigAzubi: '', sigBetrieb: '' };
    const nr = getWeekNr(selectedWeekIso);
    const totalMins = calcWeekMinutes(rec);
    const totalHrsStr = totalMins % 60 === 0 ? String(totalMins / 60) : (totalMins / 60).toFixed(2).replace('.', ',');

    let rowsHtml = '';
    for (let i = 0; i < 7; i++) {
      const d = rec.days && rec.days[i];
      if (!d || d.type === 'Keine Auswahl') continue;
      const dIso = addDays(selectedWeekIso, i);
      const dayMins = (d.entries || []).reduce(function (a, e) { return a + (Number(e.hours) || 0) * 60 + (Number(e.mins) || 0); }, 0);
      const hrsText = dayMins > 0 ? (dayMins % 60 === 0 ? String(dayMins / 60) : (dayMins / 60).toFixed(2).replace('.', ',')) : '';
      const entryLines = (d.entries || []).map(function (en) {
        return '<div style="margin-top:3px">- ' + esc(en.text) + '</div>';
      }).join('');
      rowsHtml += '<tr>'
        + '<td><strong>' + DAYS_SHORT[i] + ' ' + fmtDe(dIso) + ': ' + esc(d.type) + '</strong>' + entryLines + '</td>'
        + '<td style="width:110px;text-align:center">' + hrsText + '</td>'
        + '</tr>';
    }
    if (!rowsHtml) {
      rowsHtml = '<tr><td colspan="2" style="color:#555">Keine Einträge für diese Woche.</td></tr>';
    }

    const host = document.getElementById('bhPrintSheet');
    host.innerHTML =
      '<div class="ihk-line"><span>Name: ' + esc(state.profile.nachname || '—') + '</span><span>Vorname: ' + esc(state.profile.vorname || '—') + '</span></div>'
      + '<div class="ihk-line"><span>Ausbildungsabteilung: ' + esc(rec.abteilung || '') + '</span></div>'
      + '<div class="ihk-line"><span>Ausbildungsnachweis Nr.: ' + nr + '</span><span>KW ' + info.kw + ' vom ' + fmtDe(selectedWeekIso) + ' bis ' + fmtDe(sunIso) + '</span></div>'
      + '<table class="ihk-pdf-tbl">'
      + '<thead><tr><th>Ausgeführte Arbeiten, Unterricht,<br>Berichte, usw.</th><th style="width:110px">Einzelstunden</th></tr></thead>'
      + '<tbody>' + rowsHtml + '</tbody>'
      + '</table>'
      + '<div class="ihk-pdf-total"><span>Gesamtstunden:</span><span class="ihk-pdf-total-box">' + totalHrsStr + '</span></div>'
      + '<div class="ihk-pdf-sigs">'
      + '<div class="ihk-pdf-sig-box">' + (rec.sigBetrieb ? '<img src="' + rec.sigBetrieb + '" alt="">' : '') + '</div>'
      + '<div class="ihk-pdf-sig-box">' + (rec.sigAzubi ? '<img src="' + rec.sigAzubi + '" alt="">' : '') + '</div>'
      + '<div class="ihk-pdf-sig-box"></div>'
      + '</div>'
      + '<div class="ihk-pdf-sig-labels">'
      + '<span>Unterschrift Betrieb / Datum</span>'
      + '<span>Unterschrift des Auszubildenden / Datum</span>'
      + '<span>Unterschrift des gesetzlichen Vertreters / Datum</span>'
      + '</div>'
      + '<div class="ihk-pdf-foot"><span>Erstellt: ' + fmtDe(toIso(new Date())) + ' - ' + esc(fullName()) + '</span><span>Seite 1 von 1</span></div>';

    w.print();
  }

  /* ===== Settings Modal & Backup ===== */
  function openSettings() {
    document.getElementById('sVorname').value = state.profile.vorname || '';
    document.getElementById('sNachname').value = state.profile.nachname || '';
    document.getElementById('sBetrieb').value = state.profile.betrieb || '';
    document.getElementById('sStart').value = state.profile.startDate || '2026-07-21';
    document.getElementById('sEnd').value = state.profile.endDate || '2028-07-31';
    document.getElementById('bhSettingsModal').classList.add('is-open');
  }

  function closeSettings() {
    document.getElementById('bhSettingsModal').classList.remove('is-open');
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'AzubiHub_Berichtsheft_' + toIso(new Date()) + '.json';
    a.click();
    toast('Backup (.json) heruntergeladen');
  }

  function importBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function () {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || typeof parsed !== 'object') throw new Error('Ungültige Datei');
        state.profile = Object.assign(state.profile, parsed.profile || {});
        state.weeks = parsed.weeks || {};
        state.history = Array.isArray(parsed.history) ? parsed.history : [];
        saveState();
        switchView(currentView);
        toast('Backup erfolgreich importiert');
      } catch (e) {
        toast('Import fehlgeschlagen: ' + (e.message || 'Fehler'));
      }
    };
    reader.readAsText(file);
  }

  /* ===== Bind Events ===== */
  function bindEvents() {
    document.querySelectorAll('[data-view]').forEach(function (btn) {
      btn.addEventListener('click', function () { switchView(btn.getAttribute('data-view')); });
    });

    const themeBtn = document.getElementById('bhThemeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function (e) {
        if (w.CirrelShell && typeof w.CirrelShell.toggleTheme === 'function') w.CirrelShell.toggleTheme(e);
      });
    }

    document.getElementById('bhSettingsBtn').addEventListener('click', openSettings);
    document.getElementById('setClose').addEventListener('click', closeSettings);
    document.getElementById('setCancel').addEventListener('click', closeSettings);
    document.getElementById('bhSettingsModal').addEventListener('click', function (e) { if (e.target === this) closeSettings(); });
    document.getElementById('setSave').addEventListener('click', function () {
      state.profile.vorname = document.getElementById('sVorname').value.trim() || 'Azubi';
      state.profile.nachname = document.getElementById('sNachname').value.trim();
      state.profile.betrieb = document.getElementById('sBetrieb').value.trim() || 'Ausbildungsbetrieb';
      state.profile.startDate = document.getElementById('sStart').value || '2026-07-21';
      state.profile.endDate = document.getElementById('sEnd').value || '2028-07-31';
      saveState();
      closeSettings();
      switchView(currentView);
      toast('Stammdaten gespeichert');
    });

    // PDF Export modal triggers
    document.getElementById('dashPdfExport').addEventListener('click', openPdfModal);
    document.getElementById('yearPdfExportBtn').addEventListener('click', openPdfModal);
    document.getElementById('wkPdfExportBtn').addEventListener('click', openPdfModal);
    document.getElementById('pdfModalClose').addEventListener('click', closePdfModal);
    document.getElementById('pdfModalCancel').addEventListener('click', closePdfModal);
    document.getElementById('bhPdfModal').addEventListener('click', function (e) { if (e.target === this) closePdfModal(); });
    document.getElementById('pdfStartBtn').addEventListener('click', executePdfPrint);

    // Backup Export / Import
    document.getElementById('dashBackupExport').addEventListener('click', exportBackup);
    const impInp = document.getElementById('bhImportInput');
    document.getElementById('dashBackupImport').addEventListener('click', function () { impInp.value = ''; impInp.click(); });
    impInp.addEventListener('change', function () { importBackup(impInp.files[0]); });

    // Year calendar controls
    document.getElementById('calPrevYear').addEventListener('click', function () { calYear--; renderYearCalendar(); });
    document.getElementById('calNextYear').addEventListener('click', function () { calYear++; renderYearCalendar(); });
    document.getElementById('yearJumpTodayBtn').addEventListener('click', function () {
      selectedWeekIso = toIso(getMonday(new Date()));
      switchView('week');
    });

    // Week view navigation & metadata
    document.getElementById('wkPrevBtn').addEventListener('click', function () {
      selectedWeekIso = addDays(selectedWeekIso, -7);
      openAddFormDay = null;
      renderWeekView();
    });
    document.getElementById('wkNextBtn').addEventListener('click', function () {
      selectedWeekIso = addDays(selectedWeekIso, 7);
      openAddFormDay = null;
      renderWeekView();
    });

    document.getElementById('wkAbteilung').addEventListener('change', function () {
      const rec = ensureWeekRecord(selectedWeekIso);
      rec.abteilung = this.value;
      saveState();
    });

    document.getElementById('wkStatusSelect').addEventListener('change', function () {
      const rec = ensureWeekRecord(selectedWeekIso);
      rec.status = this.value;
      logHistory(rec.status, selectedWeekIso);
      saveState();
      renderWeekView();
    });

    // KW Eintrag Auswahl checkboxes (quick assign to Monday if unchecked/empty)
    document.querySelectorAll('[data-wk-cat]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        const rec = ensureWeekRecord(selectedWeekIso);
        const cat = cb.getAttribute('data-wk-cat');
        if (cb.checked) {
          const emptyIdx = rec.days.findIndex(function (d) { return d.type === 'Keine Auswahl'; });
          const targetIdx = emptyIdx >= 0 ? emptyIdx : 0;
          rec.days[targetIdx].type = cat;
          openAddFormDay = targetIdx;
          addFormMins = 0;
          saveState();
          renderWeekView();
        }
      });
    });

    // Touch Signatures
    initSignaturePad('sigAzubiCanvas', function (dataUrl) {
      const rec = ensureWeekRecord(selectedWeekIso);
      rec.sigAzubi = dataUrl;
      saveState();
    });
    initSignaturePad('sigBetriebCanvas', function (dataUrl) {
      const rec = ensureWeekRecord(selectedWeekIso);
      rec.sigBetrieb = dataUrl;
      rec.status = 'genehmigt';
      logHistory('genehmigt', selectedWeekIso);
      saveState();
      renderWeekView();
      toast('Unterschrift Betrieb gespeichert (Genehmigt)');
    });
    document.getElementById('sigAzubiClear').addEventListener('click', function () {
      const rec = state.weeks[selectedWeekIso];
      if (!rec) return;
      rec.sigAzubi = '';
      loadSignatureCanvas('sigAzubiCanvas', '');
      saveState();
    });
    document.getElementById('sigAzubiSaveDef').addEventListener('click', function () {
      const rec = state.weeks[selectedWeekIso];
      if (!rec || !rec.sigAzubi) { toast('Bitte zuerst unterschreiben'); return; }
      state.profile.savedSigAzubi = rec.sigAzubi;
      saveState();
      toast('Signatur als Vorlage gespeichert');
    });
    document.getElementById('sigBetriebClear').addEventListener('click', function () {
      const rec = state.weeks[selectedWeekIso];
      if (!rec) return;
      rec.sigBetrieb = '';
      loadSignatureCanvas('sigBetriebCanvas', '');
      saveState();
    });
  }

  function syncBhLang() {
    const isVi = !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
    const setTxt = function (sel, de, vi) {
      const el = document.querySelector(sel);
      if (el) el.textContent = isVi ? vi : de;
    };
    setTxt('[data-view="dashboard"]', 'Übersicht', 'Tổng quan');
    setTxt('[data-view="year"]', 'Jahresübersicht', 'Theo năm');
    setTxt('[data-view="week"]', 'Wochenübersicht', 'Theo tuần');
    setTxt('#bhSettingsBtn span', 'Einstellungen', 'Cài đặt');
    setTxt('#bhSetTitle', 'Einstellungen · Stammdaten', 'Cài đặt chung · Thông tin học viên');
    setTxt('#bhLangLbl', 'Oberflächensprache (IHK-PDF bleibt Deutsch)', 'Ngôn ngữ giao diện (PDF IHK vẫn giữ tiếng Đức)');
    setTxt('#setCancel', 'Abbrechen', 'Hủy');
    setTxt('#setSave', 'Speichern', 'Lưu');
    setTxt('#wkAutoFillLbl', 'Aus AzubiHub übernehmen', 'Lấy từ AzubiHub');
    const bDe = document.getElementById('bhLangDe');
    const bVi = document.getElementById('bhLangVi');
    if (bDe) bDe.classList.toggle('bh-btn--navy', !isVi);
    if (bVi) bVi.classList.toggle('bh-btn--navy', isVi);
  }

  document.addEventListener('DOMContentLoaded', function () {
    loadState();
    bindEvents();
    const bDe = document.getElementById('bhLangDe');
    const bVi = document.getElementById('bhLangVi');
    if (bDe) bDe.addEventListener('click', function () { if (w.AzubiLang) w.AzubiLang.set('de'); syncBhLang(); toast('Sprache: Deutsch'); });
    if (bVi) bVi.addEventListener('click', function () { if (w.AzubiLang) w.AzubiLang.set('vi'); syncBhLang(); toast('Ngôn ngữ: Tiếng Việt'); });
    w.addEventListener('azubi:langchange', syncBhLang);
    const autoFillBtn = document.getElementById('wkAutoFillBtn');
    if (autoFillBtn) autoFillBtn.addEventListener('click', autoFillWeekFromAzubiHub);
    syncBhLang();
    switchView('dashboard');
    syncFromCloud();
  });

})(window);
