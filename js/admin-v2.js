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
    userSearch: '',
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
      onlineNowSub: 'Aktiv in den letzten 5 Minuten · Klicken für Details',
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
      fDisabled: 'Gesperrt',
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
      onlineNowSub: 'Hoạt động trong 5 phút qua · Bấm để xem chi tiết',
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
      fDisabled: 'Đã khóa',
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
    if (srch) srch.placeholder = L('Name, @Benutzer, E-Mail…', 'Tìm tên, @username, email…');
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
      const [stats, deStats, accounts, roles, kaList, exList, feedbacks] = await Promise.all([
        w.LearnDB && w.LearnDB.getAdminStats ? w.LearnDB.getAdminStats().catch(function () { return null; }) : null,
        w.LearnDB && w.LearnDB.getDeutschAdminStats ? w.LearnDB.getDeutschAdminStats().catch(function () { return null; }) : null,
        w.LearnDB && w.LearnDB.authListAccounts ? w.LearnDB.authListAccounts().catch(function () { return []; }) : [],
        w.Access && w.Access.listRoles ? w.Access.listRoles().catch(function () { return []; }) : [],
        w.Access && w.Access.loadKaWhitelist ? w.Access.loadKaWhitelist().catch(function () { return []; }) : [],
        w.Access && w.Access.loadExcelWhitelist ? w.Access.loadExcelWhitelist().catch(function () { return []; }) : [],
        w.LearnDB && w.LearnDB.listFeedbacks ? w.LearnDB.listFeedbacks(150).catch(function () { return []; }) : []
      ]);

      state.stats = stats || { players: [], quizzes: [], visits: [], goal_sec: 1800 };
      state.deStats = deStats || { players: [] };
      state.accounts = Array.isArray(accounts) ? accounts : [];
      state.roles = Array.isArray(roles) ? roles : [];
      state.kaSet = new Set((kaList || []).map(function (x) { return normSlug(x); }));
      state.exSet = new Set((exList || []).map(function (x) { return normSlug(x); }));
      state.feedbacks = Array.isArray(feedbacks) ? feedbacks : [];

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
    const todayB = (w.LearnDB && w.LearnDB.berlinDay) ? w.LearnDB.berlinDay() : new Date().toISOString().slice(0, 10);
    const nowMs = Date.now();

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
          todayQuizzes: [],
          currentActivity: '',
          lastSeen: '',
          isOnline: false,
          activeToday: false,
          themes: {},
          quizzes: [],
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

    // 2. Player learning stats
    (state.stats.players || []).forEach(function (p) {
      const u = ensure(p.player);
      if (!u) return;
      if (!u.hasAccount) u.username = p.player;
      u.visits = Number(p.visits) || 0;
      u.quizAttempts = Number(p.quiz_attempts) || 0;
      u.totalSec = Number(p.total_duration_sec) || 0;
      u.todaySec = (p.daily_day === todayB ? (Number(p.daily_duration_sec) || 0) : 0);
      if (p.current_activity) u.currentActivity = p.current_activity;
      if (p.last_seen && (!u.lastSeen || String(p.last_seen) > String(u.lastSeen))) u.lastSeen = p.last_seen;
      u.themes = p.themes || {};
      const lsMs = u.lastSeen ? new Date(u.lastSeen).getTime() : 0;
      u.isOnline = !!(lsMs && (nowMs - lsMs) < 5 * 60 * 1000);
      u.activeToday = u.todaySec > 0 || (u.lastSeen && String(u.lastSeen).slice(0, 10) === todayB);
    });

    // 3. Quizzes per user
    (state.stats.quizzes || []).forEach(function (q) {
      const u = ensure(q.player);
      if (!u) return;
      u.quizzes.push(q);
      if (String(q.at || q.updated_at || '').slice(0, 10) === todayB) {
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
        stripHost.innerHTML = '<div style="color:var(--muted);font-size:.82rem">' + L('Momentan ist niemand online (letzte 5 Min.).', 'Hiện chưa có học viên nào online trong 5 phút qua.') + '</div>';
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

    // Today Attendance & Activity Table
    renderTodayAttendance();

    // 7-day visits bar chart
    const barsHost = document.getElementById('admDayBars');
    if (barsHost) {
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(Date.now() - i * 86400000);
        const iso = d.toISOString().slice(0, 10);
        const lbl = String(d.getDate()).padStart(2, '0') + '.' + String(d.getMonth() + 1).padStart(2, '0');
        days.push({ iso: iso, lbl: lbl, count: 0 });
      }
      (state.stats.visits || []).forEach(function (v) {
        const day = String(v.day || v.started_at || v.at || '').slice(0, 10);
        const slot = days.find(function (d) { return d.iso === day; });
        if (slot) slot.count++;
      });
      const maxC = Math.max(1, Math.max.apply(null, days.map(function (d) { return d.count; })));
      barsHost.innerHTML = days.map(function (d) {
        const pct = Math.max(8, Math.round((d.count / maxC) * 100));
        return '<div class="adm-bar-col">'
          + '<span class="adm-bar-val">' + d.count + '</span>'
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
    const goalSec = Math.max(300, Number(state.stats && state.stats.goal_sec) || 1800);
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

  /* ===== Tab 2: Users Directory ===== */
  function tierTag(tier) {
    if (tier === 'super') return '<span class="adm-tag adm-tag--super">Admin</span>';
    if (tier === 'paid' || tier === 'pro') return '<span class="adm-tag adm-tag--pro">Pro</span>';
    return '<span class="adm-tag">Basic</span>';
  }

  function renderUsersTable() {
    const tbody = document.getElementById('admUsersTbody');
    if (!tbody) return;
    const q = state.userSearch.trim().toLowerCase();
    const list = state.users.filter(function (u) {
      if (state.userFilter === 'today' && !u.activeToday) return false;
      if ((state.userFilter === 'paid' || state.userFilter === 'pro') && u.tier !== 'paid' && u.tier !== 'pro') return false;
      if (state.userFilter === 'free' && u.tier !== 'free') return false;
      if (state.userFilter === 'super' && u.tier !== 'super') return false;
      if (state.userFilter === 'disabled' && !u.disabled) return false;
      if (q) {
        const hay = (u.displayName + ' ' + u.username + ' ' + u.email).toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--muted);padding:28px">' + L('Keine Benutzer gefunden.', 'Không tìm thấy học viên nào.') + '</td></tr>';
      return;
    }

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
      return '<tr data-open-user="' + esc(u.slug) + '">'
        + '<td><div class="adm-user-cell"><span class="adm-av">' + av + '</span><div><b>' + esc(u.displayName) + '</b><div style="font-size:.74rem;color:var(--muted)">@' + esc(u.username) + (u.email ? ' · ' + esc(u.email) : '') + '</div></div></div></td>'
        + '<td><span class="adm-tag">' + authLbl + '</span></td>'
        + '<td>' + quickBtns + '</td>'
        + '<td><span class="adm-dot ' + (u.isOnline ? 'adm-dot--on' : '') + '"></span>' + fmtDate(u.lastSeen) + '</td>'
        + '<td><b>' + fmtDur(u.totalSec) + '</b><div style="font-size:.72rem;color:var(--muted)">' + L('Heute', 'Hôm nay') + ': ' + fmtDur(u.todaySec) + '</div></td>'
        + '<td><b>' + u.quizzes.length + '</b></td>'
        + '<td style="text-align:right"><button type="button" class="adm-btn adm-btn--sm" data-open-user="' + esc(u.slug) + '">' + L('Details →', 'Chi tiết →') + '</button></td>'
        + '</tr>';
    }).join('');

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

    const avgPct = u.quizzes.length
      ? Math.round(u.quizzes.reduce(function (acc, q) { return acc + (Number(q.pct) || 0); }, 0) / u.quizzes.length)
      : 0;
    const doneThemes = Object.keys(u.themes || {}).filter(function (k) { return u.themes[k] === 2; }).length;
    const deVocab = u.deData && u.deData.vocabCount ? u.deData.vocabCount : 0;

    const quizRows = u.quizzes.slice(0, 15).map(function (q) {
      return '<div class="adm-feed__item">'
        + '<div><b>' + esc(q.subject || 'Quiz') + ' · ' + esc(q.quiz || '') + '</b><small>' + fmtDate(q.at || q.updated_at) + '</small></div>'
        + '<span class="adm-tag ' + ((Number(q.pct) || 0) >= 70 ? 'adm-tag--ok' : '') + '">' + Number(q.correct || 0) + '/' + Number(q.total || 0) + ' (' + Number(q.pct || 0) + '%)</span>'
        + '</div>';
    }).join('');

    const body = document.getElementById('drawerBody');
    body.innerHTML =
      '<div class="adm-mini-kpis">'
        + '<div class="adm-mini-kpi"><b>' + fmtDur(u.totalSec) + '</b><span>' + L('Gesamt', 'Tổng giờ') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + fmtDur(u.todaySec) + '</b><span>' + L('Heute', 'Hôm nay') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + u.quizzes.length + '</b><span>' + L('Quizze', 'Bài KT') + '</span></div>'
        + '<div class="adm-mini-kpi"><b>' + avgPct + '%</b><span>' + L('Schnitt', 'TB điểm') + '</span></div>'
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
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Lernfortschritt', 'Tiến độ học tập') + '</h3>'
        + '<div style="font-size:.82rem;display:flex;flex-direction:column;gap:5px">'
          + '<div><strong>Fach (BfK / WiKO / GK):</strong> ' + doneThemes + ' ' + L('Themen erledigt', 'chủ đề đã xong') + '</div>'
          + '<div><strong>Deutsch (A1–C1):</strong> ' + deVocab + ' ' + L('Vokabeln geübt', 'từ vựng đã luyện') + '</div>'
          + '<div><strong>' + L('Besuche', 'Số lượt vào học') + ':</strong> ' + u.visits + '</div>'
        + '</div>'
      + '</div>'

      + '<div class="adm-sec">'
        + '<h3>' + L('Quiz-Historie', 'Lịch sử làm bài') + ' (' + u.quizzes.length + ')</h3>'
        + '<div class="adm-feed">' + (quizRows || '<div style="color:var(--muted);font-size:.8rem">' + L('Noch keine Quiz-Ergebnisse.', 'Chưa có bài kiểm tra nào.') + '</div>') + '</div>'
      + '</div>';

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
      if (goalEl && state.stats && state.stats.goal_sec) {
        goalEl.value = Math.round(Number(state.stats.goal_sec) / 60) || 30;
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

    // User filters & search
    document.querySelectorAll('#userFilterPills [data-ufilter]').forEach(function (p) {
      p.addEventListener('click', function () {
        state.userFilter = p.getAttribute('data-ufilter') || 'all';
        document.querySelectorAll('#userFilterPills [data-ufilter]').forEach(function (x) {
          x.classList.toggle('is-active', x.getAttribute('data-ufilter') === state.userFilter);
        });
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
