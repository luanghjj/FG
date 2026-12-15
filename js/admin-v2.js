/* ==========================================================================
   AzubiHub · Admin Dashboard v2 (User-Centric Controller)
   ========================================================================== */
(function (w) {
  'use strict';

  const state = {
    tab: 'overview',
    todayFilter: 'today',
    autoRefresh: false,
    autoTimer: null,
    userFilter: 'all',
    tagFilter: '',
    userSort: 'lastSeen',
    userSortDir: 'desc',
    userSearch: '',
    remindFilter: 'inactive3d',
    selectedRemindSlugs: new Set(),
    mxTab: 'all',
    mxScope: 'pro',
    fbFilter: 'all',
    activeUserSlug: null,
    stats: null,
    deStats: null,
    accounts: [],
    roles: [],
    kaSet: new Set(),
    exSet: new Set(),
    feedbacks: [],
    userNotes: {},
    reminders: [],
    users: [] // unified directory
  };

  /* ===== i18n (DE / VI synced with AzubiLang) ===== */
  const I18N = {
    de: {
      navOverview: 'Übersicht',
      navUsers: 'Benutzer',
      navMatrix: 'Lernmatrix',
      navFeedback: 'Feedback',
      navSettings: 'Einstellungen',
      langLbl: 'Sprache',
      themeLbl: 'Darstellung',
      backApp: 'Zu AzubiHub',
      refresh: 'Aktualisieren',
      kpiUsers: 'Benutzer gesamt',
      kpiToday: 'Aktiv heute',
      kpiPro: 'Pro-Nutzer',
      kpiFb: 'Offenes Feedback',
      onlineNowTitle: 'Gerade online',
      onlineNowSub: 'Aktiv in den letzten 3 Minuten · Klicken für Details',
      todayTblTitle: 'Heute im App · Anwesenheit & Aktivität',
      colDoing: 'Macht gerade / Letzte Aktion',
      colTodayTime: 'Lernzeit heute',
      colTodayQuiz: 'Quizze heute',
      chartTitle: 'Aktivität der letzten 7 Tage',
      chartSub: 'Besuche pro Tag',
      feedTitle: 'Letzte Aktivitäten',
      feedSub: 'Quizze & Besuche',
      fAll: 'Alle',
      fToday: 'Heute aktiv',
      fInactive: '> 3 Tage weg',
      fNoted: 'Mit Notiz',
      fDisabled: 'Gesperrt',
      remTitle: 'Erinnerungen & Handlungsbedarf',
      remSub: 'Konten auswählen und direkte Lern-Erinnerung senden',
      remSentTitle: 'Gesendete Erinnerungen',
      createUser: 'Konto erstellen',
      colUser: 'Benutzer',
      colAuth: 'Anmeldung',
      colPlan: 'Paket & Rechte',
      colSeen: 'Zuletzt aktiv',
      colTime: 'Lernzeit',
      colQuiz: 'Quizze',
      mxTitle: 'Lernmatrix · BfK-1 & Lernfelder',
      mxProOnly: 'Pro & Admin',
      mxDone: 'Erledigt',
      mxLearn: 'In Arbeit',
      mxSeen: 'Gesehen',
      mxNone: 'Offen',
      fbNew: 'Neu',
      fbResolved: 'Erledigt',
      colTopic: 'Thema',
      colMsg: 'Nachricht',
      colStatus: 'Status',
      setCreateTitle: 'Neues Azubi-Konto anlegen',
      setCreateSub: 'Sofort einsatzbereit mit Passwort & Paket',
      cuUserLbl: 'Benutzername (@login)',
      cuDispLbl: 'Anzeigename',
      cuPassLbl: 'Passwort (beliebig)',
      cuTierLbl: 'Paket',
      cuBtn: 'Konto anlegen',
      setCodeTitle: 'Pro-Code & Tagesziel',
      setCodeSub: 'Globale Lern- & Zugangsparameter',
      proCodeLbl: 'Aktiver Pro-Freischaltcode',
      goalLbl: 'Tagesziel (Minuten pro Tag)',
      adminPwLbl: 'Admin-Passwort ändern',
      save: 'Speichern',
      setBatchTitle: 'Massen-Berechtigungen (Alle Benutzer)',
      setBatchSub: 'Für die ganze Klasse gleichzeitig schalten',
      proAllOn: 'Pro: Alle EIN',
      proAllOff: 'Pro: Alle AUS (Basic)',
      kaAllOn: 'Klassenarbeiten: Alle EIN',
      kaAllOff: 'Klassenarbeiten: Alle AUS',
      exAllOn: 'Excel: Alle EIN',
      exAllOff: 'Excel: Alle AUS',
      setManTitle: 'Funktions-Freigabe (Basic vs. Pro)',
      setManSub: 'Festlegen, welche Bereiche kostenlos (Basic) oder nur für Pro verfügbar sind',
      setLangTitle: 'Allgemeine Einstellungen · Sprache',
      setLangSub: 'Gilt synchron für das gesamte AzubiHub'
    },
    vi: {
      navOverview: 'Tổng quan',
      navUsers: 'Học viên',
      navMatrix: 'Tiến độ lớp',
      navFeedback: 'Góp ý',
      navSettings: 'Cài đặt',
      langLbl: 'Ngôn ngữ',
      themeLbl: 'Giao diện',
      backApp: 'Về AzubiHub',
      refresh: 'Tải lại',
      kpiUsers: 'Tổng tài khoản',
      kpiToday: 'Học hôm nay',
      kpiPro: 'Tài khoản Pro',
      kpiFb: 'Góp ý mới',
      onlineNowTitle: 'Đang online lúc này',
      onlineNowSub: 'Hoạt động trong 3 phút qua · Bấm để xem chi tiết',
      todayTblTitle: 'Điểm danh & Hoạt động hôm nay',
      colDoing: 'Đang học / Hoạt động gần nhất',
      colTodayTime: 'Học hôm nay',
      colTodayQuiz: 'Bài KT hôm nay',
      chartTitle: 'Hoạt động 7 ngày gần nhất',
      chartSub: 'Lượt truy cập mỗi ngày',
      feedTitle: 'Hoạt động gần đây',
      feedSub: 'Bài kiểm tra & Truy cập',
      fAll: 'Tất cả',
      fToday: 'Hôm nay',
      fInactive: 'Vắng > 3 ngày',
      fNoted: 'Có ghi chú',
      fDisabled: 'Đã khóa',
      remTitle: 'Cần nhắc nhở & Gửi lời nhắc',
      remSub: 'Chọn các tài khoản cần nhắc và gửi thông báo trực tiếp trong app',
      remSentTitle: 'Lời nhắc đã gửi',
      createUser: 'Tạo tài khoản',
      colUser: 'Học viên',
      colAuth: 'Đăng nhập',
      colPlan: 'Gói & Quyền',
      colSeen: 'Lần cuối',
      colTime: 'Thời gian học',
      colQuiz: 'Bài KT',
      mxTitle: 'Lernmatrix · Tiến độ BfK-1 & Lernfeld',
      mxProOnly: 'Pro & Admin',
      mxDone: 'Đã xong',
      mxLearn: 'Đang học',
      mxSeen: 'Đã xem',
      mxNone: 'Chưa học',
      fbNew: 'Mới',
      fbResolved: 'Đã xử lý',
      colTopic: 'Chủ đề',
      colMsg: 'Nội dung',
      colStatus: 'Trạng thái',
      setCreateTitle: 'Tạo tài khoản học viên mới',
      setCreateSub: 'Sẵn sàng dùng ngay với mật khẩu & gói học',
      cuUserLbl: 'Tên đăng nhập (@username)',
      cuDispLbl: 'Tên hiển thị',
      cuPassLbl: 'Mật khẩu (tùy ý)',
      cuTierLbl: 'Gói tài khoản',
      cuBtn: 'Tạo tài khoản',
      setCodeTitle: 'Mã Pro & Mục tiêu ngày',
      setCodeSub: 'Cấu hình chung toàn hệ thống',
      proCodeLbl: 'Mã kích hoạt Pro hiện tại',
      goalLbl: 'Mục tiêu học (phút / ngày)',
      adminPwLbl: 'Đổi mật khẩu Admin',
      save: 'Lưu',
      setBatchTitle: 'Phân quyền hàng loạt (Cả lớp)',
      setBatchSub: 'Bật / tắt quyền cho toàn bộ học viên',
      proAllOn: 'Pro: Mở tất cả',
      proAllOff: 'Pro: Hủy tất cả (Basic)',
      kaAllOn: 'Klassenarbeiten: Mở tất cả',
      kaAllOff: 'Klassenarbeiten: Khóa tất cả',
      exAllOn: 'Excel: Mở tất cả',
      exAllOff: 'Excel: Khóa tất cả',
      setManTitle: 'Phân quyền tính năng (Basic vs. Pro)',
      setManSub: 'Chọn mục nào mở miễn phí (Basic) hoặc yêu cầu gói Pro',
      setLangTitle: 'Cài đặt chung · Ngôn ngữ giao diện',
      setLangSub: 'Đồng bộ trên toàn bộ AzubiHub'
    }
  };

  function isVi() {
    return !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi());
  }
  function L(de, vi) { return isVi() ? vi : de; }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function normSlug(s) {
    return String(s || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  }

  function toBerlinDay(d) {
    try {
      if (w.LearnDB && w.LearnDB.berlinDay) return w.LearnDB.berlinDay(d);
    } catch (_) {}
    const x = d instanceof Date ? d : (d ? new Date(d) : new Date());
    if (isNaN(x.getTime())) return '';
    try {
      return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(x);
    } catch (_) {
      return x.toISOString().slice(0, 10);
    }
  }

  function fmtDur(sec) {
    const s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return s + 's';
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    return h > 0 ? (h + 'h ' + m + 'm') : (m + 'm');
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return dd + '.' + mm + '. ' + hh + ':' + mi;
  }

  let _toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('admToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  function applyLangUI() {
    const dict = isVi() ? I18N.vi : I18N.de;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      const k = el.getAttribute('data-i18n');
      if (dict[k]) el.textContent = dict[k];
    });
    const lang = isVi() ? 'vi' : 'de';
    document.querySelectorAll('[data-adm-lang]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-adm-lang') === lang);
    });
    document.querySelectorAll('[data-adm-lang-big]').forEach(function (b) {
      b.classList.toggle('adm-btn--primary', b.getAttribute('data-adm-lang-big') === lang);
    });
    const srch = document.getElementById('admUserSearch');
    if (srch) srch.placeholder = L('Name, @Benutzer, Notiz, Tag…', 'Tìm tên, @username, ghi chú, nhóm…');
    const remIn = document.getElementById('admRemMsg');
    if (remIn) remIn.placeholder = L('Nachricht an ausgewählte Konten…', 'Nhập nội dung nhắc học gửi cho tài khoản đã chọn…');
    updateHeaderCopy();
    if (state.users.length) {
      renderOverview();
      renderUsersTable();
      renderMatrix();
      renderFeedbacks();
      if (state.activeUserSlug) renderDrawer(state.activeUserSlug);
    }
  }

  function updateHeaderCopy() {
    const map = {
      overview: [L('Übersicht', 'Tổng quan'), L('Echtzeit-Status aller Benutzer & Lernaktivitäten', 'Trạng thái học viên & hoạt động học tập theo thời gian thực')],
      users: [L('Benutzerverwaltung', 'Quản lý Học viên'), L('Alle Konten, Pakete, Passwort-Reset & individuelle Lernfortschritte', 'Toàn bộ tài khoản, phân gói, đặt lại mật khẩu & tiến độ từng người')],
      matrix: [L('Lernmatrix der Klasse', 'Ma trận tiến độ lớp'), L('Vergleich der Lernfelder und Quizze über alle Benutzer', 'Đối chiếu các Lernfeld và bài kiểm tra của cả lớp')],
      feedback: [L('Feedback & Meldungen', 'Góp ý & Báo lỗi'), L('Rückmeldungen der Auszubildenden verwalten', 'Quản lý phản hồi từ học viên')],
      settings: [L('System-Einstellungen', 'Cài đặt hệ thống'), L('Azubi-Konten anlegen, Pro-Code, Tagesziel & Massenrechte', 'Tạo tài khoản, mã Pro, mục tiêu ngày & phân quyền hàng loạt')]
    };
    const pair = map[state.tab] || map.overview;
    const tEl = document.getElementById('admPageTitle');
    const sEl = document.getElementById('admPageSub');
    if (tEl) tEl.textContent = pair[0];
    if (sEl) sEl.textContent = pair[1];
  }

  /* ===== Unlock / Auth Gate ===== */
  async function checkAutoUnlock() {
    try {
      if (w.Access && typeof w.Access.tier === 'function' && w.Access.tier() === 'super') {
        enterDashboard();
        return;
      }
      if (w.Access && typeof w.Access.isSuperVerified === 'function' && w.Access.isSuperVerified()) {
        enterDashboard();
        return;
      }
    } catch (_) {}
  }

  async function handleUnlock() {
    const inp = document.getElementById('admPassInput');
    const err = document.getElementById('admGateErr');
    const pw = (inp && inp.value || '').trim();
    if (!pw) {
      if (err) err.textContent = L('Bitte Admin-Passwort eingeben.', 'Vui lòng nhập mật khẩu Admin.');
      return;
    }
    if (err) err.textContent = '';
    try {
      let ok = false;
      if (w.Access && w.Access.checkSuperPassword) ok = await w.Access.checkSuperPassword(pw);
      else if (w.LearnDB && w.LearnDB.checkAdminPassword) ok = await w.LearnDB.checkAdminPassword(pw);
      if (!ok) {
        if (err) err.textContent = L('Passwort nicht korrekt.', 'Mật khẩu không chính xác.');
        return;
      }
      if (w.Access && w.Access.markSuperVerified) w.Access.markSuperVerified(true);
      enterDashboard();
    } catch (e) {
      if (err) err.textContent = (e && e.message) || L('Verbindungsfehler', 'Lỗi kết nối');
    }
  }

  function enterDashboard() {
    const gate = document.getElementById('admGate');
    const shell = document.getElementById('admShell');
    if (gate) gate.classList.add('is-hidden');
    if (shell) shell.classList.add('is-ready');
    loadAllData();
  }

  /* ===== Load & Unify All User Data ===== */
  async function loadAllData() {
    toast(L('Daten werden geladen…', 'Đang tải dữ liệu…'));
    try {
      const [stats, deStats, accounts, roles, kaList, exList, feedbacks, userNotes, reminders] = await Promise.all([
        w.LearnDB && w.LearnDB.getAdminStats ? w.LearnDB.getAdminStats().catch(function () { return null; }) : null,
        w.LearnDB && w.LearnDB.getDeutschAdminStats ? w.LearnDB.getDeutschAdminStats().catch(function () { return null; }) : null,
        w.LearnDB && w.LearnDB.authListAccounts ? w.LearnDB.authListAccounts().catch(function () { return []; }) : [],
        w.Access && w.Access.listRoles ? w.Access.listRoles().catch(function () { return []; }) : [],
        w.Access && w.Access.loadKaWhitelist ? w.Access.loadKaWhitelist().catch(function () { return []; }) : [],
        w.Access && w.Access.loadExcelWhitelist ? w.Access.loadExcelWhitelist().catch(function () { return []; }) : [],
        w.LearnDB && w.LearnDB.listFeedbacks ? w.LearnDB.listFeedbacks(150).catch(function () { return []; }) : [],
        w.LearnDB && w.LearnDB.getAdminUserNotes ? w.LearnDB.getAdminUserNotes().catch(function () { return {}; }) : {},
        w.LearnDB && w.LearnDB.getAdminReminders ? w.LearnDB.getAdminReminders().catch(function () { return []; }) : []
      ]);

      state.stats = stats || { players: [], quizzes: [], visits: [], goal_sec: 1800 };
      state.deStats = deStats || { players: [] };
      state.accounts = Array.isArray(accounts) ? accounts : [];
      state.roles = Array.isArray(roles) ? roles : [];
      state.kaSet = new Set((kaList || []).map(function (x) { return normSlug(x); }));
      state.exSet = new Set((exList || []).map(function (x) { return normSlug(x); }));
      state.feedbacks = Array.isArray(feedbacks) ? feedbacks : [];
      state.userNotes = (userNotes && typeof userNotes === 'object') ? userNotes : {};
      state.reminders = Array.isArray(reminders) ? reminders : [];

      buildUnifiedUsers();
      renderOverview();
      renderUsersTable();
      renderMatrix();
      renderFeedbacks();
      loadSettingsFields();
      if (state.activeUserSlug) renderDrawer(state.activeUserSlug);
    } catch (e) {
      console.warn('Admin loadAllData error:', e);
      toast(L('Fehler beim Laden der Daten', 'Lỗi tải dữ liệu'));
    }
  }

  function buildUnifiedUsers() {
    const map = {};
    const todayB = toBerlinDay();
    const nowMs = Date.now();
    const ONLINE_WINDOW_MS = 3 * 60 * 1000;

    function ensure(rawName) {
      const slug = normSlug(rawName);
      if (!slug) return null;
      if (!map[slug]) {
        map[slug] = {
          slug: slug,
          username: String(rawName || slug).trim(),
          displayName: String(rawName || slug).trim(),
          provider: 'legacy',
          email: '',
          avatar: '',
          disabled: false,
          hasAccount: false,
          tier: 'free',
          kaAllowed: false,
          exAllowed: false,
          visits: 0,
          quizAttempts: 0,
          totalSec: 0,
          todaySec: 0,
          weekSec: 0,
          dayBuckets: [],
          streakDays: 0,
          daysSinceLastSeen: 999,
          avgQuizPct: null,
          todayQuizzes: [],
          currentActivity: '',
          activitySec: {},
          recentEvents: [],
          adminNote: '',
          adminTag: '',
          lastSeen: '',
          isOnline: false,
          activeToday: false,
          themes: {},
          quizzes: [],
          recentVisits: [],
          deData: null
        };
      }
      return map[slug];
    }

    // 1. Registered accounts (learn:acct:*)
    state.accounts.forEach(function (a) {
      const u = ensure(a.username || a.slug);
      if (!u) return;
      u.username = a.username || u.username;
      u.displayName = a.displayName || a.username || u.displayName;
      u.provider = a.provider || 'password';
      u.email = a.email || '';
      u.avatar = a.avatar || '';
      u.disabled = !!a.disabled;
      u.hasAccount = true;
      if (!u.lastSeen && a.updatedAt) u.lastSeen = a.updatedAt;
    });

    // 2. Player learning stats (merge safely if case-variants map to same slug)
    (state.stats.players || []).forEach(function (p) {
      const u = ensure(p.player);
      if (!u) return;
      if (!u.hasAccount) u.username = p.player;
      u.visits = (u.visits || 0) + (Number(p.visits) || 0);
      u.quizAttempts = (u.quizAttempts || 0) + (Number(p.quiz_attempts) || 0);
      u.totalSec = Math.max(u.totalSec || 0, Number(p.total_duration_sec) || 0);
      const pToday = (p.daily_day === todayB ? (Number(p.daily_duration_sec) || 0) : 0);
      u.todaySec = Math.max(u.todaySec || 0, pToday);
      if (p.last_seen && (!u.lastSeen || String(p.last_seen) > String(u.lastSeen))) {
        u.lastSeen = p.last_seen;
        if (p.current_activity) u.currentActivity = p.current_activity;
      } else if (!u.currentActivity && p.current_activity) {
        u.currentActivity = p.current_activity;
      }
      u.themes = Object.assign({}, u.themes || {}, p.themes || {});
      Object.keys(p.activity_sec || {}).forEach(function (ak) {
        u.activitySec[ak] = Math.max(u.activitySec[ak] || 0, Number(p.activity_sec[ak]) || 0);
      });
      if (Array.isArray(p.recent_events) && p.recent_events.length) {
        u.recentEvents = u.recentEvents.concat(p.recent_events);
      }
      const lsMs = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
      u.isOnline = !!(lsMs && (nowMs - lsMs) < ONLINE_WINDOW_MS);
      u.activeToday = u.todaySec > 0 || (u.lastSeen && toBerlinDay(u.lastSeen) === todayB);
    });

    // 2b. Attach recent visit sessions, 7-day buckets, streak & fallback activity_sec
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowMs - i * 86400000);
      const iso = toBerlinDay(d);
      const parts = iso.split('-');
      last7Days.push({ iso: iso, lbl: parts.length === 3 ? (parts[2] + '.' + parts[1]) : iso });
    }
    const visitDaysBySlug = {};
    (state.stats.visits_all || state.stats.visits || []).forEach(function (v) {
      const u = ensure(v.player);
      if (!u) return;
      if (u.recentVisits.length < 20) u.recentVisits.push(v);
      const vDay = toBerlinDay(v.started_at || v.at || v.last_seen) || String(v.day || '').slice(0, 10);
      if (vDay) {
        if (!visitDaysBySlug[u.slug]) visitDaysBySlug[u.slug] = {};
        visitDaysBySlug[u.slug][vDay] = (visitDaysBySlug[u.slug][vDay] || 0) + (Number(v.duration_sec) || 0);
        if (vDay === todayB) u.activeToday = true;
      }
      if (v.activities && typeof v.activities === 'object') {
        Object.keys(v.activities).forEach(function (ak) {
          const val = Number(v.activities[ak]) || 0;
          if (val > 0 && !u.activitySec[ak]) u.activitySec[ak] = val;
        });
      }
    });

    // 3. Quizzes per user
    (state.stats.quizzes || []).forEach(function (q) {
      const u = ensure(q.player);
      if (!u) return;
      u.quizzes.push(q);
      if (toBerlinDay(q.at || q.updated_at || '') === todayB) {
        u.activeToday = true;
        u.todayQuizzes.push(q);
      }
    });

    // 4. Deutsch stats per user
    (state.deStats.players || []).forEach(function (dp) {
      const u = ensure(dp.player || dp.name);
      if (u) u.deData = dp;
    });

    // 5. Roles & Whitelists
    state.roles.forEach(function (r) {
      const u = ensure(r.player || r.nick || r.key);
      if (u && r.tier) u.tier = (r.tier === 'pro' ? 'paid' : r.tier);
    });

    Object.keys(map).forEach(function (slug) {
      const u = map[slug];
      u.kaAllowed = u.tier === 'super' || state.kaSet.has(slug) || state.kaSet.has(normSlug(u.username));
      u.exAllowed = u.tier === 'super' || state.exSet.has(slug) || state.exSet.has(normSlug(u.username));
      const noteObj = state.userNotes[slug] || state.userNotes[normSlug(u.username)];
      if (noteObj) {
        u.adminNote = noteObj.note || '';
        u.adminTag = noteObj.tag || '';
      }
      const dm = visitDaysBySlug[slug] || {};
      u.dayBuckets = last7Days.map(function (slot) {
        return { iso: slot.iso, lbl: slot.lbl, sec: dm[slot.iso] || 0 };
      });
      u.weekSec = u.dayBuckets.reduce(function (sum, b) { return sum + b.sec; }, 0);
      // Consecutive Berlin days streak ending today or yesterday
      let streak = 0;
      for (let dOff = 0; dOff < 30; dOff++) {
        const dIso = toBerlinDay(new Date(nowMs - dOff * 86400000));
        if ((dm[dIso] || 0) > 0 || (dOff === 0 && u.activeToday)) {
          streak++;
        } else if (dOff === 0) {
          continue; // allow streak to count up to yesterday if not yet logged in today
        } else {
          break;
        }
      }
      u.streakDays = streak;
      if (u.lastSeen) {
        const lsMs = new Date(u.lastSeen).getTime();
        u.daysSinceLastSeen = lsMs ? Math.max(0, Math.floor((nowMs - lsMs) / 86400000)) : 999;
      } else {
        u.daysSinceLastSeen = 999;
      }
      u.avgQuizPct = u.quizzes.length
        ? Math.round(u.quizzes.reduce(function (a, q) { return a + (Number(q.pct) || 0); }, 0) / u.quizzes.length)
        : null;
      u.recentEvents = u.recentEvents
        .sort(function (a, b) { return String(b.at || '').localeCompare(String(a.at || '')); })
        .slice(0, 25);
    });

    state.users = Object.values(map).sort(function (a, b) {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      return String(b.lastSeen || '').localeCompare(String(a.lastSeen || ''));
    });

    const badge = document.getElementById('navUsersCnt');
    if (badge) badge.textContent = String(state.users.length);
  }

  /* ===== Tab 1: Overview ===== */
  function renderOverview() {
    const total = state.users.length;
    const accts = state.users.filter(function (u) { return u.hasAccount; }).length;
    const activeToday = state.users.filter(function (u) { return u.activeToday; }).length;
    const online = state.users.filter(function (u) { return u.isOnline; }).length;
    const proCnt = state.users.filter(function (u) { return u.tier === 'paid' || u.tier === 'pro' || u.tier === 'super'; }).length;
    const quizCnt = (state.stats && state.stats.quizzes ? state.stats.quizzes.length : 0);
    const openFb = state.feedbacks.filter(function (f) { return f.status !== 'resolved'; }).length;

    const set = function (id, v) { const el = document.getElementById(id); if (el) el.textContent = v; };
    set('kpiTotalUsers', String(total));
    set('kpiAcctSub', accts + ' ' + L('registrierte Konten', 'tài khoản đã đăng ký'));
    set('kpiActiveToday', String(activeToday));
    set('kpiOnlineSub', online + ' ' + L('gerade online', 'đang online'));
    set('kpiProUsers', String(proCnt));
    set('kpiQuizzesSub', quizCnt + ' ' + L('Quiz-Ergebnisse', 'lượt làm bài'));
    set('kpiOpenFb', String(openFb));
    set('kpiFbSub', state.feedbacks.length + ' ' + L('gesamt', 'tổng cộng'));

    const fbBadge = document.getElementById('navFbCnt');
    if (fbBadge) {
      fbBadge.textContent = String(openFb);
      fbBadge.style.display = openFb > 0 ? '' : 'none';
    }

    // Live Online Now Strip
    const onlineUsers = state.users.filter(function (u) { return u.isOnline; });
    const onCntEl = document.getElementById('admOnlineCountLbl');
    if (onCntEl) onCntEl.textContent = '(' + onlineUsers.length + ')';
    const stripHost = document.getElementById('admOnlineStrip');
    if (stripHost) {
      if (!onlineUsers.length) {
        stripHost.innerHTML = '<div style="color:var(--muted);font-size:.82rem">' + L('Momentan ist niemand online (letzte 3 Min.).', 'Hiện chưa có học viên nào online trong 3 phút qua.') + '</div>';
      } else {
        stripHost.innerHTML = onlineUsers.map(function (u) {
          const av = u.avatar
            ? '<img src="' + esc(u.avatar) + '" alt="">'
            : esc(String(u.displayName || 'AZ').slice(0, 2).toUpperCase());
          const act = u.currentActivity || (u.todayQuizzes[0] ? ('Quiz · ' + (u.todayQuizzes[0].subject || '')) : L('Im App aktiv', 'Đang mở app'));
          return '<button type="button" class="adm-online-chip" data-on-user="' + esc(u.slug) + '">'
            + '<span class="adm-av">' + av + '</span>'
            + '<span style="text-align:left"><b>' + esc(u.displayName) + '</b><small>' + esc(act) + ' · ' + fmtDur(u.todaySec) + '</small></span>'
            + '</button>';
        }).join('');
        stripHost.querySelectorAll('[data-on-user]').forEach(function (btn) {
          btn.addEventListener('click', function () { openDrawer(btn.getAttribute('data-on-user')); });
        });
      }
    }

    // Today Attendance & Activity Table + Reminders Card
    renderTodayAttendance();
    renderReminders();

    // 7-day visits & learning time bar chart (Berlin day, full visits_all list)
    const barsHost = document.getElementById('admDayBars');
    if (barsHost) {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const iso = toBerlinDay(d);
        const parts = iso.split('-');
        const lbl = parts.length === 3 ? (parts[2] + '.' + parts[1]) : iso;
        days.push({ iso: iso, lbl: lbl, count: 0, sec: 0 });
      }
      (state.stats.visits_all || state.stats.visits || []).forEach(function (v) {
        const day = toBerlinDay(v.started_at || v.at || v.last_seen) || String(v.day || '').slice(0, 10);
        const slot = days.find(function (d) { return d.iso === day; });
        if (slot) {
          slot.count++;
          slot.sec += Number(v.duration_sec) || 0;
        }
      });
      const maxC = Math.max(1, Math.max.apply(null, days.map(function (d) { return d.sec > 0 ? d.sec : d.count * 60; })));
      barsHost.innerHTML = days.map(function (d) {
        const metric = d.sec > 0 ? d.sec : d.count * 60;
        const pct = Math.max(8, Math.round((metric / maxC) * 100));
        const valLbl = d.sec > 0 ? fmtDur(d.sec) : String(d.count);
        return '<div class="adm-bar-col" title="' + esc(d.lbl + ': ' + d.count + ' ' + L('Besuche', 'lượt') + ' · ' + fmtDur(d.sec)) + '">'
          + '<span class="adm-bar-val">' + esc(valLbl) + '</span>'
          + '<div class="adm-bar-fill" style="height:' + pct + '%"></div>'
          + '<span class="adm-bar-lbl">' + d.lbl + '</span>'
          + '</div>';
      }).join('');
    }

    // Live activity feed
    const feedHost = document.getElementById('admLiveFeed');
    if (feedHost) {
      const items = (state.stats.quizzes || []).slice(0, 14).map(function (q) {
        return '<div class="adm-feed__item">'
          + '<div><b>' + esc(q.player) + '</b> · ' + esc(q.subject || 'Quiz') + ' · ' + esc(q.quiz || '')
          + '<small>' + fmtDate(q.at || q.updated_at) + '</small></div>'
          + '<span class="adm-tag ' + ((Number(q.pct) || 0) >= 70 ? 'adm-tag--ok' : '') + '">' + Number(q.correct || 0) + '/' + Number(q.total || 0) + ' (' + Number(q.pct || 0) + '%)</span>'
          + '</div>';
      });
      feedHost.innerHTML = items.length ? items.join('') : '<div style="color:var(--muted);font-size:.84rem;text-align:center;padding:24px">' + L('Noch keine Aktivitäten.', 'Chưa có hoạt động nào.') + '</div>';
    }
  }

  function describeUserAction(u) {
    if (u.isOnline && u.currentActivity) {
      return '<span class="adm-tag adm-tag--ok">' + L('Lernt', 'Đang mở') + ': ' + esc(u.currentActivity) + '</span>';
    }
    if (u.todayQuizzes && u.todayQuizzes.length) {
      const q = u.todayQuizzes[0];
      return '<span class="adm-tag adm-tag--pro">Quiz: ' + esc(q.subject || '') + ' (' + Number(q.pct || 0) + '%)</span>';
    }
    if (u.currentActivity && u.activeToday) {
      return '<span class="adm-tag">' + esc(u.currentActivity) + '</span>';
    }
    if (u.activeToday) {
      return '<span class="adm-tag">' + L('Im App gewesen', 'Đã vào học') + '</span>';
    }
    return '<span style="color:var(--muted);font-size:.78rem">' + L('Heute noch nicht angemeldet', 'Hôm nay chưa vào') + '</span>';
  }

  function renderTodayAttendance() {
    const goalSec = Math.max(300, Number(state.stats && (state.stats.daily_goal_sec || state.stats.goal_sec)) || 1800);
    const goalMin = Math.round(goalSec / 60);
    const goalSub = document.getElementById('admTodayGoalSub');
    if (goalSub) goalSub.textContent = L('Tagesziel: ' + goalMin + ' Min.', 'Mục tiêu hôm nay: ' + goalMin + ' phút');

    const onlineList = state.users.filter(function (u) { return u.isOnline; });
    const todayList = state.users.filter(function (u) { return u.activeToday; });
    const absentList = state.users.filter(function (u) { return !u.activeToday; });

    const bOn = document.getElementById('tfBtnOnline');
    const bTd = document.getElementById('tfBtnToday');
    const bAb = document.getElementById('tfBtnAbsent');
    if (bOn) bOn.textContent = 'Online (' + onlineList.length + ')';
    if (bTd) bTd.textContent = L('Heute aktiv', 'Đã vào hôm nay') + ' (' + todayList.length + ')';
    if (bAb) bAb.textContent = L('Noch nicht da', 'Chưa vào hôm nay') + ' (' + absentList.length + ')';

    const list = state.todayFilter === 'online'
      ? onlineList
      : (state.todayFilter === 'absent' ? absentList : todayList);

    const tbody = document.getElementById('admTodayTbody');
    if (!tbody) return;
    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:22px">'
        + (state.todayFilter === 'online'
          ? L('Niemand gerade online.', 'Hiện chưa có ai online.')
          : (state.todayFilter === 'absent'
            ? L('Alle Benutzer waren heute schon aktiv!', 'Tuyệt vời — hôm nay cả lớp đều đã vào học!')
            : L('Heute war noch niemand im App.', 'Hôm nay chưa có học viên nào vào app.')))
        + '</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(function (u) {
      const av = u.avatar
        ? '<img src="' + esc(u.avatar) + '" alt="">'
        : esc(String(u.displayName || 'AZ').slice(0, 2).toUpperCase());
      const pct = Math.min(100, Math.round((u.todaySec / goalSec) * 100));
      return '<tr data-td-user="' + esc(u.slug) + '">'
        + '<td><div class="adm-user-cell"><span class="adm-av">' + av + '</span><div><b>' + esc(u.displayName) + '</b><div style="font-size:.72rem;color:var(--muted)"><span class="adm-dot ' + (u.isOnline ? 'adm-dot--on' : '') + '"></span>@' + esc(u.username) + '</div></div></div></td>'
        + '<td>' + describeUserAction(u) + '</td>'
        + '<td><div class="adm-prog"><div class="adm-prog__track"><div class="adm-prog__fill' + (pct >= 100 ? ' adm-prog__fill--ok' : '') + '" style="width:' + pct + '%"></div></div><b style="font-size:.78rem;white-space:nowrap">' + fmtDur(u.todaySec) + '</b></div></td>'
        + '<td><b>' + (u.todayQuizzes ? u.todayQuizzes.length : 0) + '</b></td>'
        + '<td>' + fmtDate(u.lastSeen) + '</td>'
        + '</tr>';
    }).join('');

    tbody.querySelectorAll('[data-td-user]').forEach(function (tr) {
      tr.addEventListener('click', function () { openDrawer(tr.getAttribute('data-td-user')); });
    });
  }

  /* ===== Reminders & Attention Section ===== */
  function renderReminders() {
    const goalSec = Math.max(300, Number(state.stats && (state.stats.daily_goal_sec || state.stats.goal_sec)) || 1800);
    const activePool = state.users.filter(function (u) { return !u.disabled && u.tier !== 'super'; });
    const inactiveList = activePool.filter(function (u) { return u.daysSinceLastSeen >= 3; })
      .sort(function (a, b) { return b.daysSinceLastSeen - a.daysSinceLastSeen; });
    const belowGoalList = activePool.filter(function (u) { return u.todaySec < goalSec; })
      .sort(function (a, b) { return a.todaySec - b.todaySec; });
    const lowScoreList = activePool.filter(function (u) { return u.avgQuizPct !== null && u.avgQuizPct < 60; })
      .sort(function (a, b) { return a.avgQuizPct - b.avgQuizPct; });

    const bIn = document.getElementById('rfBtnInactive');
    const bGo = document.getElementById('rfBtnGoal');
    const bLo = document.getElementById('rfBtnLow');
    if (bIn) bIn.textContent = L('Inaktiv > 3 Tage', 'Vắng > 3 ngày') + ' (' + inactiveList.length + ')';
    if (bGo) bGo.textContent = L('Unter Tagesziel', 'Chưa đủ mục tiêu') + ' (' + belowGoalList.length + ')';
    if (bLo) bLo.textContent = 'Quiz < 60% (' + lowScoreList.length + ')';

    const list = state.remindFilter === 'belowGoal'
      ? belowGoalList
      : (state.remindFilter === 'lowScore' ? lowScoreList : inactiveList);

    const host = document.getElementById('admRemindList');
    if (host) {
      if (!list.length) {
        host.innerHTML = '<div style="color:var(--muted);font-size:.82rem;padding:12px 4px">'
          + L('Keine Konten in dieser Kategorie — alles im grünen Bereich.', 'Không có học viên nào trong nhóm này — lớp đang học đều!')
          + '</div>';
      } else {
        host.innerHTML = list.slice(0, 20).map(function (u) {
          const checked = state.selectedRemindSlugs.has(u.slug) ? ' checked' : '';
          let reason = '';
          if (state.remindFilter === 'inactive3d') {
            reason = u.daysSinceLastSeen >= 999
              ? L('Noch nie aktiv', 'Chưa từng vào')
              : (u.daysSinceLastSeen + ' ' + L('Tage inaktiv', 'ngày chưa vào'));
          } else if (state.remindFilter === 'belowGoal') {
            reason = fmtDur(u.todaySec) + ' / ' + fmtDur(goalSec);
          } else {
            reason = 'Quiz TB: ' + u.avgQuizPct + '%';
          }
          const noteSnippet = u.adminTag ? (' · ' + u.adminTag) : (u.adminNote ? (' · ' + u.adminNote.slice(0, 22)) : '');
          return '<div class="adm-rem-row">'
            + '<label><input type="checkbox" data-rem-chk="' + esc(u.slug) + '"' + checked + '>'
            + '<span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><b>' + esc(u.displayName) + '</b> <small style="color:var(--muted)">@' + esc(u.username) + esc(noteSnippet) + '</small></span></label>'
            + '<div class="adm-row" style="gap:6px;flex-shrink:0">'
              + '<span class="adm-tag adm-tag--bad">' + esc(reason) + '</span>'
              + '<button type="button" class="adm-btn adm-btn--sm" data-rem-one="' + esc(u.slug) + '">' + L('Erinnern', 'Nhắc') + '</button>'
            + '</div>'
            + '</div>';
        }).join('');

        host.querySelectorAll('[data-rem-chk]').forEach(function (chk) {
          chk.addEventListener('change', function () {
            const sl = chk.getAttribute('data-rem-chk');
            if (chk.checked) state.selectedRemindSlugs.add(sl);
            else state.selectedRemindSlugs.delete(sl);
            updateRemindSendLabel();
          });
        });
        host.querySelectorAll('[data-rem-one]').forEach(function (btn) {
          btn.addEventListener('click', function () {
            const sl = btn.getAttribute('data-rem-one');
            state.selectedRemindSlugs.clear();
            state.selectedRemindSlugs.add(sl);
            renderReminders();
            const inp = document.getElementById('admRemMsg');
            if (inp) {
              if (!inp.value.trim()) inp.value = L('Bitte heute mindestens 30 Minuten im AzubiHub lernen!', 'Hôm nay nhớ vào AzubiHub ôn bài ít nhất 30 phút nhé!');
              inp.focus();
            }
          });
        });
      }
    }
    updateRemindSendLabel();

    // Sent reminders history with read receipts
    const histHost = document.getElementById('admRemHistory');
    if (histHost) {
      if (!state.reminders.length) {
        histHost.innerHTML = '<div style="color:var(--muted);font-size:.78rem;padding:8px 2px">' + L('Noch keine Erinnerungen gesendet.', 'Chưa gửi lời nhắc nào.') + '</div>';
      } else {
        histHost.innerHTML = state.reminders.slice(0, 10).map(function (r) {
          const targets = Array.isArray(r.targets) ? r.targets : [];
          const readCnt = r.readBy ? Object.keys(r.readBy).length : 0;
          const totalT = targets.includes('all') ? activePool.length : targets.length;
          const targetNames = targets.includes('all')
            ? L('Alle Benutzer', 'Tất cả học viên')
            : targets.slice(0, 3).map(function (sl) {
                const u = state.users.find(function (x) { return x.slug === sl; });
                return u ? u.displayName : ('@' + sl);
              }).join(', ') + (targets.length > 3 ? (' +' + (targets.length - 3)) : '');
          return '<div class="adm-feed__item">'
            + '<div style="min-width:0;flex:1"><b>' + esc(r.message) + '</b><small>' + esc(targetNames) + ' · ' + fmtDate(r.createdAt) + '</small></div>'
            + '<div class="adm-row" style="gap:6px;flex-shrink:0">'
              + '<span class="adm-tag ' + (readCnt > 0 ? 'adm-tag--ok' : '') + '">' + L('Gelesen', 'Đã đọc') + ' ' + readCnt + '/' + Math.max(1, totalT) + '</span>'
              + '<button type="button" class="adm-btn adm-btn--sm adm-btn--danger" data-rem-del="' + esc(r.id) + '" title="' + L('Löschen', 'Xóa') + '">×</button>'
            + '</div>'
            + '</div>';
        }).join('');
        histHost.querySelectorAll('[data-rem-del]').forEach(function (btn) {
          btn.addEventListener('click', async function () {
            const id = btn.getAttribute('data-rem-del');
            try {
              await w.LearnDB.deleteAdminReminder(id);
              state.reminders = state.reminders.filter(function (x) { return x.id !== id; });
              renderReminders();
              toast(L('Erinnerung gelöscht', 'Đã xóa lời nhắc'));
            } catch (e) { toast((e && e.message) || 'Fehler'); }
          });
        });
      }
    }
  }

  function updateRemindSendLabel() {
    const lbl = document.getElementById('admRemTargetLbl');
    if (!lbl) return;
    const cnt = state.selectedRemindSlugs.size;
    lbl.textContent = cnt > 0
      ? (L('Senden an ', 'Gửi cho ') + cnt + ' ' + L('Konten', 'tài khoản'))
      : L('An alle senden', 'Gửi tất cả');
  }

  /* ===== Tab 2: Users Directory (Notes, Sorting & Advanced Filter) ===== */
  function tierTag(tier) {
    if (tier === 'super') return '<span class="adm-tag adm-tag--super">Admin</span>';
    if (tier === 'paid' || tier === 'pro') return '<span class="adm-tag adm-tag--pro">Pro</span>';
    return '<span class="adm-tag">Basic</span>';
  }

  function populateTagFilter() {
    const sel = document.getElementById('admTagFilter');
    if (!sel) return;
    const tags = Array.from(new Set(state.users.map(function (u) { return u.adminTag; }).filter(Boolean))).sort();
    const cur = state.tagFilter;
    sel.innerHTML = '<option value="">' + L('Alle Gruppen', 'Tất cả nhóm') + '</option>'
      + tags.map(function (t) {
        return '<option value="' + esc(t) + '"' + (t === cur ? ' selected' : '') + '>' + esc(t) + '</option>';
      }).join('');
  }

  function updateSortHeaders() {
    const colMap = { nameAsc: 'name', lastSeen: 'seen', inactiveDesc: 'seen', todayDesc: 'time', totalDesc: 'time', weekDesc: 'time', quizDesc: 'quiz' };
    const activeCol = colMap[state.userSort] || 'seen';
    document.querySelectorAll('.adm-th-sort').forEach(function (th) {
      const col = th.getAttribute('data-sort-col');
      const isAct = col === activeCol;
      th.classList.toggle('is-sorted', isAct);
      const ic = th.querySelector('.adm-sort-ic');
      if (ic) ic.textContent = isAct ? (state.userSortDir === 'asc' ? '▲' : '▼') : '';
    });
  }

  function renderUsersTable() {
    populateTagFilter();
    updateSortHeaders();
    const tbody = document.getElementById('admUsersTbody');
    if (!tbody) return;
    const q = state.userSearch.trim().toLowerCase();
    const list = state.users.filter(function (u) {
      if (state.userFilter === 'online' && !u.isOnline) return false;
      if (state.userFilter === 'today' && !u.activeToday) return false;
      if (state.userFilter === 'inactive3d' && (u.disabled || u.daysSinceLastSeen < 3)) return false;
      if ((state.userFilter === 'paid' || state.userFilter === 'pro') && u.tier !== 'paid' && u.tier !== 'pro') return false;
      if (state.userFilter === 'free' && u.tier !== 'free') return false;
      if (state.userFilter === 'super' && u.tier !== 'super') return false;
      if (state.userFilter === 'noted' && !u.adminNote && !u.adminTag) return false;
      if (state.userFilter === 'disabled' && !u.disabled) return false;
      if (state.tagFilter && u.adminTag !== state.tagFilter) return false;
      if (q) {
        const hay = (u.displayName + ' ' + u.username + ' ' + u.email + ' ' + u.adminNote + ' ' + u.adminTag).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const dir = state.userSortDir === 'asc' ? 1 : -1;
    list.sort(function (a, b) {
      switch (state.userSort) {
        case 'todayDesc':
          return dir * ((a.todaySec - b.todaySec) || (a.totalSec - b.totalSec));
        case 'totalDesc':
          return dir * ((a.totalSec - b.totalSec) || (a.todaySec - b.todaySec));
        case 'weekDesc':
          return dir * ((a.weekSec - b.weekSec) || (a.totalSec - b.totalSec));
        case 'inactiveDesc':
          return dir * ((a.daysSinceLastSeen - b.daysSinceLastSeen));
        case 'quizDesc':
          return dir * ((a.quizzes.length - b.quizzes.length) || ((a.avgQuizPct || 0) - (b.avgQuizPct || 0)));
        case 'nameAsc':
          return dir * String(a.displayName || '').localeCompare(String(b.displayName || ''));
        case 'lastSeen':
        default:
          if (state.userSortDir === 'desc' && a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
          return dir * String(a.lastSeen || '').localeCompare(String(b.lastSeen || ''));
      }
    });

    const cntLbl = document.getElementById('admUserCountLbl');
    if (cntLbl) cntLbl.textContent = list.length + '/' + state.users.length;

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:28px">' + L('Keine Benutzer gefunden.', 'Không tìm thấy học viên nào.') + '</td></tr>';
      return;
    }

    const penSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

    tbody.innerHTML = list.map(function (u) {
      const av = u.avatar
        ? '<img src="' + esc(u.avatar) + '" alt="">'
        : esc(String(u.displayName || 'AZ').slice(0, 2).toUpperCase());
      const authLbl = u.provider === 'google'
        ? 'Google'
        : (u.provider === 'password' ? L('Passwort', 'Mật khẩu') : 'Legacy');
      const lockFlag = u.disabled ? ' <span class="adm-tag adm-tag--bad">' + L('Gesperrt', 'Đã khóa') + '</span>' : '';
      const proActive = u.tier === 'paid' || u.tier === 'pro' || u.tier === 'super';
      const quickBtns = '<div class="adm-row" style="gap:5px">'
        + (u.tier === 'super'
          ? '<span class="adm-tag adm-tag--super">Admin</span>'
          : '<button type="button" class="adm-btn adm-btn--sm' + (proActive ? ' adm-btn--primary' : '') + '" data-q-pro="' + esc(u.slug) + '" title="' + L('Pro umschalten', 'Duyệt / Hủy Pro') + '">' + (proActive ? 'Pro' : 'Basic') + '</button>')
        + '<button type="button" class="adm-btn adm-btn--sm' + (u.kaAllowed ? ' adm-btn--primary' : '') + '" data-q-ka="' + esc(u.slug) + '" title="' + L('Klassenarbeiten umschalten', 'Duyệt / Khóa Klassenarbeiten') + '">KA</button>'
        + '<button type="button" class="adm-btn adm-btn--sm' + (u.exAllowed ? ' adm-btn--primary' : '') + '" data-q-ex="' + esc(u.slug) + '" title="' + L('Excel umschalten', 'Duyệt / Khóa Excel') + '">Excel</button>'
        + lockFlag
        + '</div>';
      const noteLine = '<div class="adm-user-meta">'
        + (u.adminTag ? '<span class="adm-tag adm-tag--note">' + esc(u.adminTag) + '</span>' : '')
        + (u.adminNote ? '<span class="adm-user-note" title="' + esc(u.adminNote) + '">' + esc(u.adminNote) + '</span>' : '')
        + '<button type="button" class="adm-note-edit-btn" data-edit-note="' + esc(u.slug) + '" title="' + L('Notiz / Gruppe bearbeiten', 'Ghi chú học viên này là ai') + '">' + penSvg + '</button>'
        + '</div>';
      const awayHint = (!u.isOnline && u.daysSinceLastSeen >= 3 && u.daysSinceLastSeen < 999)
        ? ('<div style="font-size:.7rem;color:#dc2626">' + u.daysSinceLastSeen + 'd ' + L('weg', 'vắng') + '</div>')
        : '';
      return '<tr data-open-user="' + esc(u.slug) + '">'
        + '<td><div class="adm-user-cell"><span class="adm-av">' + av + '</span><div><b>' + esc(u.displayName) + '</b><div style="font-size:.74rem;color:var(--muted)">@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</div>' + noteLine + '</div></div></td>'
        + '<td><span class="adm-tag">' + authLbl + '</span></td>'
        + '<td>' + quickBtns + '</td>'
        + '<td><span class="adm-dot ' + (u.isOnline ? 'adm-dot--on' : '') + '"></span>' + fmtDate(u.lastSeen) + awayHint + '</td>'
        + '<td><b>' + fmtDur(u.totalSec) + '</b><div style="font-size:.72rem;color:var(--muted)">' + L('Heute', 'Hôm nay') + ': ' + fmtDur(u.todaySec) + ' · 7d: ' + fmtDur(u.weekSec) + '</div></td>'
        + '<td><b>' + u.quizzes.length + '</b>' + (u.avgQuizPct !== null ? '<div style="font-size:.71rem;color:var(--muted)">' + u.avgQuizPct + '%</div>' : '') + '</td>'
        + '<td style="text-align:right"><button type="button" class="adm-btn adm-btn--sm" data-open-user="' + esc(u.slug) + '">' + L('Details →', 'Chi tiết →') + '</button></td>'
        + '</tr>';
    }).join('');

    tbody.querySelectorAll('[data-edit-note]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.stopPropagation();
        const sl = btn.getAttribute('data-edit-note');
        const u = state.users.find(function (x) { return x.slug === sl; });
        if (!u) return;
        const note = prompt(L('Notiz für ' + u.displayName + ' (z. B. wer ist das, Betrieb, Klasse):', 'Ghi chú cho ' + u.displayName + ' (ai, quán làm việc, lớp...):'), u.adminNote || '');
        if (note === null) return;
        const tag = prompt(L('Gruppe / Tag (z. B. Lehrjahr 1, Stuttgart — optional):', 'Tag nhóm / Lớp (vd: Lehrjahr 1, Stuttgart — tùy chọn):'), u.adminTag || '');
        if (tag === null) return;
        try {
          state.userNotes = await w.LearnDB.saveAdminUserNote(u.username, { note: note, tag: tag });
          u.adminNote = note.trim();
          u.adminTag = tag.trim();
          renderUsersTable();
          renderReminders();
          toast(L('Notiz gespeichert', 'Đã lưu ghi chú học viên'));
        } catch (err) { toast((err && err.message) || 'Fehler'); }
      });
    });

    tbody.querySelectorAll('[data-q-pro]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.stopPropagation();
        const u = state.users.find(function (x) { return x.slug === btn.getAttribute('data-q-pro'); });
        if (!u) return;
        const nextTier = (u.tier === 'paid' || u.tier === 'pro') ? 'free' : 'paid';
        try {
          await w.Access.setRole(u.username, nextTier, 'super:dashboard', '');
          u.tier = nextTier;
          renderUsersTable();
          renderOverview();
          renderMatrix();
          toast(u.displayName + ' → ' + (nextTier === 'paid' ? 'PRO (gespeichert)' : 'BASIC (gespeichert)'));
        } catch (err) { toast((err && err.message) || 'Fehler'); }
      });
    });

    tbody.querySelectorAll('[data-q-ka]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.stopPropagation();
        const u = state.users.find(function (x) { return x.slug === btn.getAttribute('data-q-ka'); });
        if (!u) return;
        try {
          await w.Access.setKaAllowed(u.username, !u.kaAllowed, 'admin:dashboard');
          u.kaAllowed = !u.kaAllowed;
          renderUsersTable();
          toast(u.displayName + ' · KA: ' + (u.kaAllowed ? 'ON' : 'OFF'));
        } catch (err) { toast((err && err.message) || 'Fehler'); }
      });
    });

    tbody.querySelectorAll('[data-q-ex]').forEach(function (btn) {
      btn.addEventListener('click', async function (e) {
        e.stopPropagation();
        const u = state.users.find(function (x) { return x.slug === btn.getAttribute('data-q-ex'); });
        if (!u) return;
        try {
          await w.Access.setExcelAllowed(u.username, !u.exAllowed, 'admin:dashboard');
          u.exAllowed = !u.exAllowed;
          renderUsersTable();
          toast(u.displayName + ' · Excel: ' + (u.exAllowed ? 'ON' : 'OFF'));
        } catch (err) { toast((err && err.message) || 'Fehler'); }
      });
    });

    tbody.querySelectorAll('[data-open-user]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        openDrawer(el.getAttribute('data-open-user'));
      });
    });
  }

  /* ===== Slide-over User Detail Drawer ===== */
  function openDrawer(slug) {
    state.activeUserSlug = slug;
    renderDrawer(slug);
    document.getElementById('admDrawerScrim').classList.add('is-open');
    document.getElementById('admUserDrawer').classList.add('is-open');
  }

  function closeDrawer() {
    state.activeUserSlug = null;
    document.getElementById('admDrawerScrim').classList.remove('is-open');
    document.getElementById('admUserDrawer').classList.remove('is-open');
  }

  function renderDrawer(slug) {
    const u = state.users.find(function (x) { return x.slug === slug; });
    if (!u) return;

    const av = u.avatar
      ? '<img src="' + esc(u.avatar) + '" alt="">'
      : esc(String(u.displayName || 'AZ').slice(0, 2).toUpperCase());
    document.getElementById('drawerUserHead').innerHTML =
      '<span class="adm-av">' + av + '</span>'
      + '<div><b>' + esc(u.displayName) + '</b>'
      + '<div style="font-size:.76rem;color:var(--muted)">@' + esc(u.username) + ' · ' + (u.disabled ? L('Gesperrt', 'Đã khóa') : L('Aktiv', 'Hoạt động')) + '</div></div>';

    const goalSec = Math.max(300, Number(state.stats && (state.stats.daily_goal_sec || state.stats.goal_sec)) || 1800);
    const avgPct = u.avgQuizPct !== null ? u.avgQuizPct : 0;
    const doneThemes = Object.keys(u.themes || {}).filter(function (k) {
      const t = u.themes[k];
      return t === 2 || (t && t.status === 'done');
    }).length;
    const deVocab = u.deData && u.deData.vocabCount ? u.deData.vocabCount : 0;

    // 7-day individual study bar chart
    const maxDaySec = Math.max(goalSec, Math.max.apply(null, (u.dayBuckets || []).map(function (b) { return b.sec; }).concat([60])));
    const dayBarsHtml = (u.dayBuckets || []).map(function (b) {
      const pct = b.sec > 0 ? Math.max(10, Math.round((b.sec / maxDaySec) * 100)) : 5;
      const metGoal = b.sec >= goalSec;
      return '<div class="adm-u-bar-col" title="' + esc(b.iso + ': ' + fmtDur(b.sec)) + '">'
        + '<span class="adm-u-bar-val">' + (b.sec > 0 ? fmtDur(b.sec) : '0') + '</span>'
        + '<div class="adm-u-bar-fill' + (metGoal ? ' adm-u-bar-fill--ok' : '') + '" style="height:' + pct + '%"></div>'
        + '<span class="adm-u-bar-lbl">' + esc(b.lbl) + '</span>'
        + '</div>';
    }).join('');

    // Per-module time breakdown ("Đã học gì?")
    const actEntries = Object.keys(u.activitySec || {})
      .map(function (k) { return { name: k, sec: Number(u.activitySec[k]) || 0 }; })
      .filter(function (x) { return x.sec > 0; })
      .sort(function (a, b) { return b.sec - a.sec; });
    const actTotal = actEntries.reduce(function (s, x) { return s + x.sec; }, 0) || 1;
    const actBarsHtml = actEntries.slice(0, 8).map(function (x) {
      const pct = Math.max(4, Math.round((x.sec / actTotal) * 100));
      return '<div class="adm-act-row">'
        + '<div class="adm-act-head"><span>' + esc(x.name) + '</span><span>' + fmtDur(x.sec) + ' <small style="color:var(--muted)">(' + pct + '%)</small></span></div>'
        + '<div class="adm-act-track"><div class="adm-act-fill" style="width:' + pct + '%"></div></div>'
        + '</div>';
    }).join('');

    // Recent module activity events
    const eventRows = (u.recentEvents || []).slice(0, 12).map(function (ev) {
      return '<div class="adm-feed__item">'
        + '<div><b>' + esc(ev.act) + '</b><small>' + fmtDate(ev.at) + '</small></div>'
        + '<span class="adm-tag">' + (ev.sec > 0 ? fmtDur(ev.sec) : L('Geöffnet', 'Đã mở')) + '</span>'
        + '</div>';
    }).join('');

    // Recently touched Lernfelder / themes
    const touchedThemes = Object.keys(u.themes || {})
      .map(function (k) {
        const t = u.themes[k];
        if (!t || typeof t !== 'object') return null;
        return { key: k, name: t.name || t.theme || k, fach: t.fach || '', status: t.status || 'seen', at: t.done_at || t.seen_at || '' };
      })
      .filter(Boolean)
      .sort(function (a, b) { return String(b.at).localeCompare(String(a.at)); })
      .slice(0, 10);
    const themeRows = touchedThemes.map(function (t) {
      const stLbl = t.status === 'done' ? L('Erledigt', 'Đã xong') : (t.status === 'learning' ? L('In Arbeit', 'Đang học') : L('Gesehen', 'Đã xem'));
      const cls = t.status === 'done' ? 'adm-tag--ok' : (t.status === 'learning' ? 'adm-tag--pro' : '');
      return '<div class="adm-feed__item">'
        + '<div><b>' + esc(t.name) + '</b><small>' + esc((t.fach ? t.fach.toUpperCase() + ' · ' : '') + fmtDate(t.at)) + '</small></div>'
        + '<span class="adm-tag ' + cls + '">' + stLbl + '</span>'
        + '</div>';
    }).join('');

    const visitRows = (u.recentVisits || []).slice(0, 10).map(function (v) {
      const reasonLbl = v.reason ? (' · ' + esc(v.reason)) : '';
      const actTags = Object.keys(v.activities || {})
        .sort(function (a, b) { return (v.activities[b] || 0) - (v.activities[a] || 0); })
        .slice(0, 4)
        .map(function (ak) { return '<span class="adm-tl-tag">' + esc(ak) + ' · ' + fmtDur(v.activities[ak]) + '</span>'; })
        .join('');
      return '<div class="adm-feed__item" style="align-items:flex-start">'
        + '<div style="min-width:0;flex:1"><b>' + fmtDate(v.started_at || v.at) + '</b><small>' + esc(v.day || toBerlinDay(v.started_at || v.at)) + reasonLbl + '</small>'
        + (actTags ? '<div class="adm-tl-tags">' + actTags + '</div>' : '')
        + '</div>'
        + '<span class="adm-tag ' + ((Number(v.duration_sec) || 0) >= 300 ? 'adm-tag--ok' : '') + '">' + fmtDur(v.duration_sec) + '</span>'
        + '</div>';
    }).join('');

    const quizRows = u.quizzes.slice(0, 15).map(function (q) {
      return '<div class="adm-feed__item">'
        + '<div><b>' + esc(q.subject || 'Quiz') + ' · ' + esc(q.quiz || '') + '</b><small>' + fmtDate(q.at || q.updated_at) + '</small></div>'
        + '<span class="adm-tag ' + ((Number(q.pct) || 0) >= 70 ? 'adm-tag--ok' : '') + '">' + Number(q.correct || 0) + '/' + Number(q.total || 0) + ' (' + Number(q.pct || 0) + '%)</span>'
        + '</div>';
    }).join('');

    const body = document.getElementById('drawerBody');
    body.innerHTML =
      '<div class="adm-mini-kpis adm-mini-kpis--6">'
        + '<div class="adm-mini-kpi"><b>' + fmtDur(u.totalSec) + '</b><span>' + L('Gesamt', 'Tổng giờ') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + fmtDur(u.todaySec) + '</b><span>' + L('Heute', 'Hôm nay') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + fmtDur(u.weekSec) + '</b><span>' + L('7 Tage', '7 ngày') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + u.streakDays + 'd</b><span>' + L('Serie', 'Chuỗi ngày') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + u.quizzes.length + '</b><span>' + L('Quizze', 'Bài KT') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + avgPct + '%</b><span>' + L('Schnitt', 'TB điểm') + '</span></div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Admin-Notiz & Gruppe', 'Ghi chú Admin (Ai / Nhóm lớp)') + '</h3>'
        + '<div class="adm-row" style="gap:6px;margin-bottom:6px">'
          + '<input id="drNoteIn" class="adm-input" type="text" style="flex:1" value="' + esc(u.adminNote || '') + '" placeholder="' + L('Wer ist das? (Name, Betrieb, Bemerkung…)', 'Học viên này là ai? (Tên thật, quán, ghi chú…)') + '">'
        + '</div>'
        + '<div class="adm-row" style="gap:6px">'
          + '<input id="drTagIn" class="adm-input" type="text" style="flex:1" value="' + esc(u.adminTag || '') + '" placeholder="' + L('Gruppe / Tag (z. B. Lehrjahr 1)', 'Tag nhóm / Lớp (vd: Lehrjahr 1, Stuttgart)') + '">'
          + '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="drSaveNoteBtn">' + L('Speichern', 'Lưu') + '</button>'
        + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Direkte Erinnerung senden', 'Gửi lời nhắc học riêng') + '</h3>'
        + '<div class="adm-row" style="gap:6px">'
          + '<input id="drRemIn" class="adm-input" type="text" style="flex:1" placeholder="' + L('Kurze Nachricht an ' + u.displayName + '…', 'Nhắn nhắc ' + u.displayName + '…') + '">'
          + '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="drSendRemBtn">' + L('Senden', 'Gửi nhắc') + '</button>'
        + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Lernzeit der letzten 7 Tage', 'Biểu đồ học 7 ngày gần đây') + '</h3>'
        + '<div class="adm-u-bars">' + dayBarsHtml + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Was wurde gelernt? (Zeit pro Bereich)', 'Đã học gì? (Thời gian theo từng môn)') + '</h3>'
        + '<div class="adm-act-list">' + (actBarsHtml || '<div style="color:var(--muted);font-size:.8rem">' + L('Noch keine Detail-Aufteilung (wird ab dem nächsten Besuch erfasst).', 'Chưa có dữ liệu phân bổ môn (sẽ tự ghi từ phiên học kế tiếp).') + '</div>') + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>AzubiNotes &amp; Berichtsheft (Cloud)</h3>'
        + '<div class="adm-cloud-grid" id="drCloudBox"><div class="adm-cloud-box"><b>AzubiNotes</b>' + L('Wird geladen…', 'Đang tải…') + '</div><div class="adm-cloud-box"><b>Berichtsheft</b>' + L('Wird geladen…', 'Đang tải…') + '</div></div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Letzte Aktionen im App', 'Vừa mở & làm gì gần đây') + ' (' + (u.recentEvents ? u.recentEvents.length : 0) + ')</h3>'
        + '<div class="adm-feed">' + (eventRows || '<div style="color:var(--muted);font-size:.8rem">' + L('Noch keine Aktionen protokolliert.', 'Chưa có nhật ký chi tiết.') + '</div>') + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Letzte Lernsitzungen', 'Phiên học gần đây') + ' (' + (u.recentVisits ? u.recentVisits.length : 0) + ')</h3>'
        + '<div class="adm-feed">' + (visitRows || '<div style="color:var(--muted);font-size:.8rem">' + L('Noch keine Sitzungen erfasst.', 'Chưa có phiên học nào.') + '</div>') + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Lernfortschritt & Themen', 'Tiến độ môn học & Lernfeld') + '</h3>'
        + '<div style="font-size:.82rem;display:flex;flex-direction:column;gap:5px;margin-bottom:8px">'
          + '<div><strong>Fach (BfK / WiKO / GK):</strong> ' + doneThemes + ' ' + L('Themen erledigt', 'chủ đề đã xong') + '</div>'
          + '<div><strong>Deutsch (A1–C1):</strong> ' + deVocab + ' ' + L('Vokabeln geübt', 'từ vựng đã luyện') + '</div>'
          + '<div><strong>' + L('Besuche', 'Số lượt vào học') + ':</strong> ' + u.visits + (u.currentActivity ? (' · ' + L('Zuletzt', 'Gần nhất') + ': ' + esc(u.currentActivity)) : '') + '</div>'
        + '</div>'
        + (themeRows ? '<div class="adm-feed">' + themeRows + '</div>' : '')
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Quiz-Historie', 'Lịch sử làm bài') + ' (' + u.quizzes.length + ')</h3>'
        + '<div class="adm-feed">' + (quizRows || '<div style="color:var(--muted);font-size:.8rem">' + L('Noch keine Quiz-Ergebnisse.', 'Chưa có bài kiểm tra nào.') + '</div>') + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Paket & Berechtigungen', 'Gói & Quyền truy cập') + '</h3>'
        + '<div class="adm-seg3">'
          + '<button type="button" class="adm-btn adm-btn--sm' + (u.tier === 'free' ? ' adm-btn--primary' : '') + '" data-dr-tier="free">Basic</button>'
          + '<button type="button" class="adm-btn adm-btn--sm' + ((u.tier === 'paid' || u.tier === 'pro') ? ' adm-btn--primary' : '') + '" data-dr-tier="paid">Pro</button>'
          + '<button type="button" class="adm-btn adm-btn--sm' + (u.tier === 'super' ? ' adm-btn--primary' : '') + '" data-dr-tier="super">Admin</button>'
        + '</div>'
        + '<div class="adm-row">'
          + '<button type="button" class="adm-btn adm-btn--sm' + (u.kaAllowed ? ' adm-btn--primary' : '') + '" id="drToggleKa" style="flex:1">Klassenarbeiten: ' + (u.kaAllowed ? 'ON' : 'OFF') + '</button>'
          + '<button type="button" class="adm-btn adm-btn--sm' + (u.exAllowed ? ' adm-btn--primary' : '') + '" id="drToggleEx" style="flex:1">Excel: ' + (u.exAllowed ? 'ON' : 'OFF') + '</button>'
        + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Passwort & Kontostatus', 'Mật khẩu & Trạng thái tài khoản') + '</h3>'
        + '<div class="adm-row">'
          + '<input id="drResetPwIn" class="adm-input" type="text" style="flex:1" placeholder="' + L('Neues Passwort für Benutzer…', 'Nhập mật khẩu mới cho học viên…') + '">'
          + '<button type="button" class="adm-btn adm-btn--primary adm-btn--sm" id="drResetPwBtn">' + L('Setzen', 'Đặt lại') + '</button>'
        + '</div>'
        + '<button type="button" class="adm-btn adm-btn--sm ' + (u.disabled ? 'adm-btn--primary' : 'adm-btn--danger') + '" id="drToggleLock">'
          + (u.disabled ? L('Konto entsperren', 'Mở khóa tài khoản') : L('Konto sperren', 'Khóa tài khoản này'))
        + '</button>'
      + '</div>';

    // Lazy-load Cloud AzubiNotes & Berichtsheft metadata for this user
    (async function () {
      const box = document.getElementById('drCloudBox');
      if (!box || !w.LearnDB) return;
      try {
        const [notesData, bhData] = await Promise.all([
          w.LearnDB.syncLoadNotes ? w.LearnDB.syncLoadNotes(u.username).catch(function () { return null; }) : null,
          w.LearnDB.syncLoadBerichtsheft ? w.LearnDB.syncLoadBerichtsheft(u.username).catch(function () { return null; }) : null
        ]);
        if (state.activeUserSlug !== slug) return;
        const nbs = (notesData && Array.isArray(notesData.notebooks)) ? notesData.notebooks : [];
        const nbTitles = nbs.slice(0, 3).map(function (b) { return esc(b.title || 'Notizbuch'); }).join(', ');
        const notesHtml = '<div class="adm-cloud-box"><b>AzubiNotes (' + nbs.length + ')</b>'
          + (nbs.length ? ('<div>' + nbTitles + '</div>') : '<span style="color:var(--muted)">' + L('Noch keine Cloud-Notizen', 'Chưa có sổ đồng bộ') + '</span>')
          + '</div>';
        const weeksObj = (bhData && bhData.weeks && typeof bhData.weeks === 'object') ? bhData.weeks : {};
        const wkKeys = Object.keys(weeksObj).sort().reverse();
        const doneWks = wkKeys.filter(function (k) { const st = weeksObj[k] && weeksObj[k].status; return st === 'eingereicht' || st === 'genehmigt'; }).length;
        const bhHtml = '<div class="adm-cloud-box"><b>Berichtsheft (' + wkKeys.length + ' KW)</b>'
          + (wkKeys.length ? ('<div>' + doneWks + ' ' + L('eingereicht', 'đã nộp') + ' · ' + L('Letzte', 'Gần nhất') + ': ' + esc(wkKeys[0]) + '</div>') : '<span style="color:var(--muted)">' + L('Noch kein Berichtsheft', 'Chưa có báo cáo tuần') + '</span>')
          + '</div>';
        box.innerHTML = notesHtml + bhHtml;
      } catch (_) {}
    })();

    // Bind Drawer Note Save & Quick Reminder
    const saveNoteBtn = document.getElementById('drSaveNoteBtn');
    if (saveNoteBtn) saveNoteBtn.addEventListener('click', async function () {
      const note = (document.getElementById('drNoteIn') && document.getElementById('drNoteIn').value) || '';
      const tag = (document.getElementById('drTagIn') && document.getElementById('drTagIn').value) || '';
      try {
        state.userNotes = await w.LearnDB.saveAdminUserNote(u.username, { note: note, tag: tag });
        u.adminNote = note.trim();
        u.adminTag = tag.trim();
        renderUsersTable();
        renderReminders();
        toast(L('Notiz gespeichert', 'Đã lưu ghi chú'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    const drSendRem = document.getElementById('drSendRemBtn');
    if (drSendRem) drSendRem.addEventListener('click', async function () {
      const inp = document.getElementById('drRemIn');
      const msg = (inp && inp.value || '').trim();
      if (!msg) { toast(L('Bitte Nachricht eingeben', 'Vui lòng nhập nội dung nhắc')); return; }
      try {
        const item = await w.LearnDB.sendAdminReminder([u.slug], msg);
        state.reminders = [item].concat(state.reminders);
        if (inp) inp.value = '';
        renderReminders();
        toast(L('Erinnerung an ' + u.displayName + ' gesendet', 'Đã gửi lời nhắc tới ' + u.displayName));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    // Bind Drawer Actions
    body.querySelectorAll('[data-dr-tier]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const nextTier = btn.getAttribute('data-dr-tier');
        try {
          await w.Access.setRole(u.username, nextTier, 'super:dashboard', '');
          u.tier = nextTier;
          renderDrawer(u.slug);
          renderUsersTable();
          renderOverview();
          renderMatrix();
          toast(u.displayName + ' → ' + (nextTier === 'paid' ? 'PRO' : nextTier.toUpperCase()));
        } catch (e) { toast((e && e.message) || 'Fehler'); }
      });
    });

    const kaBtn = document.getElementById('drToggleKa');
    if (kaBtn) kaBtn.addEventListener('click', async function () {
      try {
        await w.Access.setKaAllowed(u.username, !u.kaAllowed, 'admin:dashboard');
        u.kaAllowed = !u.kaAllowed;
        renderDrawer(u.slug);
        renderUsersTable();
        toast('Klassenarbeiten: ' + (u.kaAllowed ? 'ON' : 'OFF'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    const exBtn = document.getElementById('drToggleEx');
    if (exBtn) exBtn.addEventListener('click', async function () {
      try {
        await w.Access.setExcelAllowed(u.username, !u.exAllowed, 'admin:dashboard');
        u.exAllowed = !u.exAllowed;
        renderDrawer(u.slug);
        renderUsersTable();
        toast('Excel: ' + (u.exAllowed ? 'ON' : 'OFF'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    const pwBtn = document.getElementById('drResetPwBtn');
    if (pwBtn) pwBtn.addEventListener('click', async function () {
      const inp = document.getElementById('drResetPwIn');
      const np = (inp && inp.value) || '';
      if (!np) { toast(L('Bitte neues Passwort eingeben', 'Vui lòng nhập mật khẩu mới')); return; }
      try {
        await w.LearnDB.authChangePassword(u.username, np);
        if (inp) inp.value = '';
        toast(L('Passwort für ' + u.displayName + ' aktualisiert', 'Đã đặt lại mật khẩu cho ' + u.displayName));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    const lockBtn = document.getElementById('drToggleLock');
    if (lockBtn) lockBtn.addEventListener('click', async function () {
      try {
        await w.LearnDB.authAdminSetDisabled(u.username, !u.disabled);
        u.disabled = !u.disabled;
        renderDrawer(u.slug);
        renderUsersTable();
        toast(u.disabled ? L('Konto gesperrt', 'Đã khóa tài khoản') : L('Konto entsperrt', 'Đã mở khóa tài khoản'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });
  }

  /* ===== Tab 3: Original BfK-1 Dot Lernmatrix ===== */
  function mxStatusOf(themes, itemId) {
    if (!themes) return '';
    const t = themes['bfk1:' + String(itemId).toLowerCase()] || themes['bfk1:' + itemId];
    return (t && t.status) || '';
  }

  function mxColumns() {
    const cat = w.BFK1_CATALOG || [];
    if (state.mxTab === 'all') {
      const out = [];
      cat.forEach(function (g) { (g.items || []).forEach(function (it) { out.push(Object.assign({ _g: g.badge }, it)); }); });
      return out;
    }
    const g = cat.find(function (x) { return x.id === state.mxTab; });
    return g ? (g.items || []).map(function (it) { return Object.assign({ _g: g.badge }, it); }) : [];
  }

  function renderMatrix() {
    const host = document.getElementById('admMatrixWrap');
    const tabsBox = document.getElementById('mxTabs');
    if (!host) return;

    const cat = w.BFK1_CATALOG || [];
    const totalCols = cat.reduce(function (n, g) { return n + (g.items || []).length; }, 0);
    const tabs = [{ id: 'all', label: L('Alle', 'Tất cả') + ' (' + totalCols + ')' }]
      .concat(cat.map(function (g) { return { id: g.id, label: g.badge + ' (' + (g.items || []).length + ')' }; }));

    if (tabsBox) {
      tabsBox.innerHTML = tabs.map(function (t) {
        return '<button type="button" class="mx-tab' + (t.id === state.mxTab ? ' active' : '') + '" data-mxtab="' + esc(t.id) + '">' + esc(t.label) + '</button>';
      }).join('');
      tabsBox.querySelectorAll('[data-mxtab]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.mxTab = btn.getAttribute('data-mxtab') || 'all';
          renderMatrix();
        });
      });
    }

    const list = state.users.filter(function (u) {
      if (state.mxScope === 'pro') return u.tier === 'pro' || u.tier === 'paid' || u.tier === 'super';
      return true;
    });
    const cols = mxColumns();

    if (!list.length) {
      host.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">' + L('Noch keine Pro-Benutzer mit Fortschrittsdaten.', 'Chưa có học viên Pro có dữ liệu tiến độ.') + '</div>';
      return;
    }
    if (!cols.length) {
      host.innerHTML = '<div style="padding:18px;text-align:center;color:var(--muted)">' + L('Keine Themen in dieser Gruppe.', 'Không có bài học trong nhóm này.') + '</div>';
      return;
    }

    let head = '<tr><th class="mx-namecol">' + L('Benutzer', 'Học viên') + '</th><th style="padding:6px 8px">% ' + L('Erledigt', 'Xong') + '</th>';
    cols.forEach(function (c) {
      head += '<th class="mx-cell" title="' + esc(c.name) + '"><span class="mx-vh">' + esc((c.name || c.id).replace(/·.*$/, '').trim().slice(0, 16)) + '</span></th>';
    });
    head += '</tr>';

    const rows = list.map(function (u) {
      let done = 0;
      cols.forEach(function (c) { if (mxStatusOf(u.themes, c.id) === 'done') done++; });
      const pct = cols.length ? Math.round((done / cols.length) * 100) : 0;
      return { u: u, done: done, pct: pct };
    }).sort(function (a, b) { return b.pct - a.pct; });

    const MX_CLS = { done: 'd-done', learning: 'd-learn', seen: 'd-seen' };
    const body = rows.map(function (r) {
      let tds = '<td class="mx-namecol"><b>' + esc(r.u.displayName) + '</b></td>'
        + '<td style="padding:4px 8px;font-weight:700;color:' + (r.pct >= 70 ? '#16a34a' : 'var(--accent)') + '">' + r.pct + '% <small style="color:var(--muted);font-weight:400">(' + r.done + '/' + cols.length + ')</small></td>';
      cols.forEach(function (c) {
        const st = mxStatusOf(r.u.themes, c.id);
        const cls = MX_CLS[st] || 'd-none';
        tds += '<td class="mx-cell"><span class="mx-dot ' + cls + '" title="' + esc(r.u.displayName) + ' · ' + esc(c.name) + '"></span></td>';
      });
      return '<tr data-mx-user="' + esc(r.u.slug) + '">' + tds + '</tr>';
    }).join('');

    host.innerHTML = '<table class="mx"><thead>' + head + '</thead><tbody>' + body + '</tbody></table>';

    host.querySelectorAll('[data-mx-user]').forEach(function (tr) {
      tr.addEventListener('click', function () { openDrawer(tr.getAttribute('data-mx-user')); });
    });
  }

  /* ===== Tab 4: Feedback ===== */
  function renderFeedbacks() {
    const tbody = document.getElementById('admFeedbackTbody');
    if (!tbody) return;
    const list = state.feedbacks.filter(function (f) {
      if (state.fbFilter === 'new') return f.status !== 'resolved';
      if (state.fbFilter === 'resolved') return f.status === 'resolved';
      return true;
    });

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:24px">' + L('Keine Einträge vorhanden.', 'Không có góp ý nào.') + '</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(function (f) {
      const done = f.status === 'resolved';
      return '<tr>'
        + '<td><b>' + esc(f.player || 'Azubi') + '</b><div style="font-size:.72rem;color:var(--muted)">' + fmtDate(f.at || f.updated_at) + '</div></td>'
        + '<td>' + esc(f.subject || f.page || '—') + '</td>'
        + '<td style="max-width:340px">' + esc(f.message || f.text || '') + '</td>'
        + '<td><span class="adm-tag ' + (done ? 'adm-tag--ok' : 'adm-tag--bad') + '">' + (done ? L('Erledigt', 'Đã xử lý') : L('Neu', 'Mới')) + '</span></td>'
        + '<td style="text-align:right;white-space:nowrap">'
          + '<button type="button" class="adm-btn adm-btn--sm" data-fb-toggle="' + esc(f.key) + '" data-fb-next="' + (done ? 'new' : 'resolved') + '">' + (done ? L('Öffnen', 'Mở lại') : L('Erledigt', 'Xong')) + '</button> '
          + '<button type="button" class="adm-btn adm-btn--sm adm-btn--danger" data-fb-del="' + esc(f.key) + '">' + L('Löschen', 'Xóa') + '</button>'
        + '</td>'
        + '</tr>';
    }).join('');

    tbody.querySelectorAll('[data-fb-toggle]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const key = btn.getAttribute('data-fb-toggle');
        const next = btn.getAttribute('data-fb-next');
        try {
          await w.LearnDB.updateFeedbackStatus(key, next);
          const target = state.feedbacks.find(function (x) { return x.key === key; });
          if (target) target.status = next;
          renderFeedbacks();
          renderOverview();
        } catch (_) {}
      });
    });

    tbody.querySelectorAll('[data-fb-del]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!confirm(L('Feedback wirklich löschen?', 'Xóa góp ý này?'))) return;
        const key = btn.getAttribute('data-fb-del');
        try {
          await w.LearnDB.deleteFeedback(key);
          state.feedbacks = state.feedbacks.filter(function (x) { return x.key !== key; });
          renderFeedbacks();
          renderOverview();
        } catch (_) {}
      });
    });
  }

  /* ===== Tab 5: Settings ===== */
  async function loadSettingsFields() {
    try {
      const codeEl = document.getElementById('setProCode');
      if (codeEl && w.Access && w.Access.getPaidCode) {
        const c = await w.Access.getPaidCode();
        if (c) codeEl.value = c;
      }
      const goalEl = document.getElementById('setGoalMin');
      const gSec = state.stats && (state.stats.daily_goal_sec || state.stats.goal_sec);
      if (goalEl && gSec) {
        goalEl.value = Math.round(Number(gSec) / 60) || 30;
      }
      // Load Feature Manifest (Basic vs Pro)
      const mBox = document.getElementById('admManifestBox');
      if (mBox && w.Access && w.Access.DEFAULT_MANIFEST) {
        try { if (w.Access.loadManifest) await w.Access.loadManifest(); } catch (_) {}
        const curM = (w.Access.manifest && w.Access.manifest()) || w.Access.DEFAULT_MANIFEST;
        mBox.innerHTML = Object.keys(w.Access.DEFAULT_MANIFEST).map(function (k) {
          const val = curM[k] || 'free';
          return '<div class="adm-field"><label>' + esc(k) + '</label>'
            + '<select class="adm-select" data-man-key="' + esc(k) + '">'
            + '<option value="free"' + (val === 'free' ? ' selected' : '') + '>Basic (Free)</option>'
            + '<option value="paid"' + ((val === 'paid' || val === 'pro') ? ' selected' : '') + '>Pro</option>'
            + '<option value="super"' + (val === 'super' ? ' selected' : '') + '>Admin only</option>'
            + '</select></div>';
        }).join('');
      }
    } catch (_) {}
  }

  function switchTab(tab) {
    state.tab = tab;
    document.querySelectorAll('#admNav .adm-nav__btn').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.adm-pane').forEach(function (p) {
      p.classList.toggle('is-active', p.id === 'pane-' + tab);
    });
    updateHeaderCopy();
    // Close mobile sidebar
    document.getElementById('appSidebar').classList.remove('is-open');
    document.getElementById('admSideScrim').classList.remove('is-open');
  }

  /* ===== Bind Events ===== */
  function bindEvents() {
    document.getElementById('admUnlockBtn').addEventListener('click', handleUnlock);
    document.getElementById('admPassInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') handleUnlock();
    });

    document.querySelectorAll('#admNav .adm-nav__btn').forEach(function (b) {
      b.addEventListener('click', function () { switchTab(b.getAttribute('data-tab')); });
    });

    document.getElementById('admRefreshBtn').addEventListener('click', loadAllData);

    // Auto-refresh 30s toggle
    const autoBtn = document.getElementById('admAutoRefreshBtn');
    const autoDot = document.getElementById('admAutoDot');
    if (autoBtn) autoBtn.addEventListener('click', function () {
      state.autoRefresh = !state.autoRefresh;
      autoBtn.classList.toggle('adm-btn--primary', state.autoRefresh);
      if (autoDot) autoDot.classList.toggle('adm-dot--on', state.autoRefresh);
      if (state.autoTimer) { clearInterval(state.autoTimer); state.autoTimer = null; }
      if (state.autoRefresh) {
        state.autoTimer = setInterval(loadAllData, 30000);
        toast(L('Auto-Aktualisierung (30s) aktiviert', 'Đã bật tự động cập nhật mỗi 30 giây'));
      } else {
        toast(L('Auto-Aktualisierung deaktiviert', 'Đã tắt tự động cập nhật'));
      }
    });

    // Today attendance filter pills
    document.querySelectorAll('#todayFilterPills [data-tfilter]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.todayFilter = p.getAttribute('data-tfilter') || 'today';
        document.querySelectorAll('#todayFilterPills [data-tfilter]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-tfilter') === state.todayFilter);
        });
        renderTodayAttendance();
      });
    });

    // Mobile sidebar drawer
    const mobBtn = document.getElementById('admMobMenuBtn');
    const side = document.getElementById('appSidebar');
    const sideScrim = document.getElementById('admSideScrim');
    if (mobBtn) mobBtn.addEventListener('click', function () {
      side.classList.toggle('is-open');
      sideScrim.classList.toggle('is-open');
    });
    if (sideScrim) sideScrim.addEventListener('click', function () {
      side.classList.remove('is-open');
      sideScrim.classList.remove('is-open');
    });

    // Theme & Language toggles
    document.getElementById('admThemeBtn').addEventListener('click', function (e) {
      if (w.CirrelShell && w.CirrelShell.toggleTheme) w.CirrelShell.toggleTheme(e);
    });
    document.querySelectorAll('[data-adm-lang], [data-adm-lang-big]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const l = btn.getAttribute('data-adm-lang') || btn.getAttribute('data-adm-lang-big');
        if (w.AzubiLang) w.AzubiLang.set(l);
        applyLangUI();
        toast(l === 'vi' ? 'Ngôn ngữ: Tiếng Việt' : 'Sprache: Deutsch');
      });
    });

    // Reminders filter pills, templates & send button
    document.querySelectorAll('#remindFilterPills [data-rfilter]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.remindFilter = p.getAttribute('data-rfilter') || 'inactive3d';
        document.querySelectorAll('#remindFilterPills [data-rfilter]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-rfilter') === state.remindFilter);
        });
        renderReminders();
      });
    });
    document.querySelectorAll('#admRemChips [data-rem-tpl]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const inp = document.getElementById('admRemMsg');
        if (inp) { inp.value = btn.getAttribute('data-rem-tpl') || ''; inp.focus(); }
      });
    });
    const remSendBtn = document.getElementById('admRemSendBtn');
    if (remSendBtn) remSendBtn.addEventListener('click', async function () {
      const inp = document.getElementById('admRemMsg');
      const msg = (inp && inp.value || '').trim();
      if (!msg) { toast(L('Bitte Nachricht eingeben', 'Vui lòng nhập nội dung nhắc')); return; }
      const targets = state.selectedRemindSlugs.size > 0 ? Array.from(state.selectedRemindSlugs) : ['all'];
      try {
        const item = await w.LearnDB.sendAdminReminder(targets, msg);
        state.reminders = [item].concat(state.reminders);
        state.selectedRemindSlugs.clear();
        if (inp) inp.value = '';
        renderReminders();
        toast(L('Erinnerung gesendet!', 'Đã gửi lời nhắc thành công!'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    // User filters, Tag filter, Sort select, Column sort & search
    document.querySelectorAll('#userFilterPills [data-ufilter]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.userFilter = p.getAttribute('data-ufilter') || 'all';
        document.querySelectorAll('#userFilterPills [data-ufilter]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-ufilter') === state.userFilter);
        });
        renderUsersTable();
      });
    });
    const tagSel = document.getElementById('admTagFilter');
    if (tagSel) tagSel.addEventListener('change', function () {
      state.tagFilter = this.value || '';
      renderUsersTable();
    });
    const sortSel = document.getElementById('admUserSort');
    if (sortSel) sortSel.addEventListener('change', function () {
      state.userSort = this.value || 'lastSeen';
      state.userSortDir = state.userSort === 'nameAsc' ? 'asc' : 'desc';
      renderUsersTable();
    });
    document.querySelectorAll('.adm-th-sort').forEach(function (th) {
      th.addEventListener('click', function () {
        const col = th.getAttribute('data-sort-col');
        const map = { name: 'nameAsc', seen: 'lastSeen', time: 'totalDesc', quiz: 'quizDesc' };
        const nextSort = map[col] || 'lastSeen';
        if (state.userSort === nextSort) {
          state.userSortDir = state.userSortDir === 'desc' ? 'asc' : 'desc';
        } else {
          state.userSort = nextSort;
          state.userSortDir = nextSort === 'nameAsc' ? 'asc' : 'desc';
        }
        if (sortSel) sortSel.value = state.userSort;
        renderUsersTable();
      });
    });
    document.getElementById('admUserSearch').addEventListener('input', function () {
      state.userSearch = this.value || '';
      renderUsersTable();
    });
    document.getElementById('admOpenCreateUserBtn').addEventListener('click', function () {
      switchTab('settings');
      const uIn = document.getElementById('cuUser');
      if (uIn) setTimeout(function () { uIn.focus(); }, 60);
    });

    // Matrix scope pills (Pro & Admin / Alle)
    document.querySelectorAll('#mxScopePills [data-mxscope]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.mxScope = p.getAttribute('data-mxscope') || 'pro';
        document.querySelectorAll('#mxScopePills [data-mxscope]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-mxscope') === state.mxScope);
        });
        renderMatrix();
      });
    });

    // Feedback filter pills
    document.querySelectorAll('#fbFilterPills [data-fbfilter]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.fbFilter = p.getAttribute('data-fbfilter') || 'all';
        document.querySelectorAll('#fbFilterPills [data-fbfilter]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-fbfilter') === state.fbFilter);
        });
        renderFeedbacks();
      });
    });

    // Drawer close
    document.getElementById('drawerCloseBtn').addEventListener('click', closeDrawer);
    document.getElementById('admDrawerScrim').addEventListener('click', closeDrawer);

    // Settings: Create Student Account
    document.getElementById('cuSubmitBtn').addEventListener('click', async function () {
      const u = (document.getElementById('cuUser').value || '').trim();
      const d = (document.getElementById('cuDisplay').value || '').trim() || u;
      const p = (document.getElementById('cuPass').value || '');
      const tier = document.getElementById('cuTier').value || 'paid';
      try {
        await w.LearnDB.authAdminCreateAccount(u, p, d);
        if (w.Access && w.Access.setRole) await w.Access.setRole(u, tier, 'super:dashboard', 'Admin erstellt');
        if (tier === 'paid' || tier === 'pro' || tier === 'super') {
          if (w.Access && w.Access.setKaAllowed) await w.Access.setKaAllowed(u, true, 'admin:dashboard');
          if (w.Access && w.Access.setExcelAllowed) await w.Access.setExcelAllowed(u, true, 'admin:dashboard');
        }
        document.getElementById('cuUser').value = '';
        document.getElementById('cuDisplay').value = '';
        document.getElementById('cuPass').value = '';
        toast(L('Konto ' + d + ' erstellt!', 'Đã tạo tài khoản ' + d + '!'));
        await loadAllData();
      } catch (e) {
        toast((e && e.message) || 'Fehler');
      }
    });

    // Settings: Pro-Code, Daily Goal, Admin Password, Batch Permissions
    document.getElementById('saveProCodeBtn').addEventListener('click', async function () {
      const c = (document.getElementById('setProCode').value || '').trim();
      if (!c) return;
      try {
        await w.Access.setPaidCode(c, 'super:dashboard');
        toast(L('Pro-Code gespeichert', 'Đã lưu mã Pro'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    document.getElementById('saveGoalBtn').addEventListener('click', async function () {
      const m = Math.max(5, Number(document.getElementById('setGoalMin').value) || 30);
      try {
        await w.LearnDB.setAdminGoal(m * 60, 'admin:dashboard');
        if (state.stats) {
          state.stats.daily_goal_sec = m * 60;
          state.stats.goal_sec = m * 60;
        }
        renderTodayAttendance();
        toast(L('Tagesziel auf ' + m + ' Min. gesetzt', 'Đã đặt mục tiêu ' + m + ' phút/ngày'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    document.getElementById('saveAdminPwBtn').addEventListener('click', async function () {
      const pw = (document.getElementById('setAdminPw').value || '').trim();
      if (pw.length < 3) { toast(L('Mindestens 3 Zeichen', 'Tối thiểu 3 ký tự')); return; }
      try {
        await w.Access.setSuperPassword(pw, 'super:dashboard');
        document.getElementById('setAdminPw').value = '';
        toast(L('Admin-Passwort aktualisiert', 'Đã đổi mật khẩu Admin'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });

    async function runBatch(kind, allowed) {
      const nicks = state.users.filter(function (u) { return kind !== 'pro' || u.tier !== 'super'; }).map(function (u) { return u.username; });
      if (!nicks.length) return;
      try {
        if (kind === 'pro') {
          const targetTier = allowed ? 'paid' : 'free';
          toast(L('Aktualisiere ' + nicks.length + ' Benutzer…', 'Đang cập nhật ' + nicks.length + ' học viên…'));
          await Promise.all(nicks.map(function (nick) {
            return w.Access.setRole(nick, targetTier, 'super:batch', allowed ? 'Batch Pro EIN' : 'Batch Basic');
          }));
        } else if (kind === 'ka') {
          await w.Access.batchSetKaAllowed(nicks, allowed, 'admin:dashboard');
        } else {
          await w.Access.batchSetExcelAllowed(nicks, allowed, 'admin:dashboard');
        }
        toast(L('Für alle Benutzer gespeichert', 'Đã lưu thật lên Supabase cho toàn bộ học viên'));
        await loadAllData();
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    }
    const bProOn = document.getElementById('batchProOn');
    const bProOff = document.getElementById('batchProOff');
    if (bProOn) bProOn.addEventListener('click', function () { runBatch('pro', true); });
    if (bProOff) bProOff.addEventListener('click', function () {
      if (!confirm(L('Alle Nicht-Admin-Benutzer auf Basic zurücksetzen?', 'Đưa toàn bộ học viên (trừ Admin) về gói Basic?'))) return;
      runBatch('pro', false);
    });
    document.getElementById('batchKaOn').addEventListener('click', function () { runBatch('ka', true); });
    document.getElementById('batchKaOff').addEventListener('click', function () { runBatch('ka', false); });
    document.getElementById('batchExOn').addEventListener('click', function () { runBatch('ex', true); });
    document.getElementById('batchExOff').addEventListener('click', function () { runBatch('ex', false); });

    const saveManBtn = document.getElementById('saveManifestBtn');
    if (saveManBtn) saveManBtn.addEventListener('click', async function () {
      const patch = {};
      document.querySelectorAll('#admManifestBox [data-man-key]').forEach(function (sel) {
        patch[sel.getAttribute('data-man-key')] = sel.value;
      });
      try {
        if (w.Access && w.Access.saveManifest) await w.Access.saveManifest(patch, 'super:dashboard');
        toast(L('Funktions-Freigabe gespeichert', 'Đã lưu phân quyền tính năng Basic/Pro'));
      } catch (e) { toast((e && e.message) || 'Fehler'); }
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    applyLangUI();
    w.addEventListener('azubi:langchange', applyLangUI);
    checkAutoUnlock();
  });

})(window);
