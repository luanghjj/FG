/* Shared Supabase client for AzubiHub (anon key – use RLS carefully) */
(function (global) {
  const SB_URL = 'https://bjhdiiimrhvgnegvcpci.supabase.co';
  const SB_ANON =
    'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJqaGRpaWltcmh2Z25lZ3ZjcGNpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzUxMTkzNTEsImV4cCI6MjA5MDY5NTM1MX0.xtra1oFgbM0a6rT6eOEaPO0_j0mpZnyGKYFFbPkK9nc';

  const PLAYER_KEY = 'learn_player_name';
  const PREFIX = 'learn:quiz:';
  const PLAYER_PREFIX = 'learn:player:';
  const GLOBAL_STATS_KEY = 'learn:stats:global';
  const VISIT_PREFIX = 'learn:visit:';
  const ADMIN_GOAL_KEY = 'learn:admin:goal';
  const ADMIN_NOTES_KEY = 'learn:admin:user_notes';
  const ADMIN_REMINDERS_KEY = 'learn:admin:reminders';
  const DEFAULT_DAILY_GOAL_SEC = 3600;
  const SESSION_VISIT_KEY = 'learn_active_visit';
  // Admin-Passwort liegt NICHT mehr im Quellcode.
  // Prüfung: Access.checkSuperPassword() → SHA-256-Hash aus `config`.
  const HEARTBEAT_MS = 30000; // 30s
  const IDLE_TIMEOUT_MS = 180000; // 3 min without user input pauses active time
  const SLEEP_GAP_SEC = 120; // ignore single timer jump > 120s (laptop lid sleep / frozen tab)
  const MAX_VISIT_SEC = 12 * 3600; // hard sanity cap per single visit row

  let _hbTimer = null;
  let _activeVisit = null; // { key, player, startedAt, day, activeSec, resumedAt, lastBeatAt, persistedSec, _pausedAt, _idlePaused }
  let _lastActivityMs = Date.now();
  let _activityBound = false;

  function headers(extra) {
    return Object.assign(
      {
        apikey: SB_ANON,
        Authorization: 'Bearer ' + SB_ANON,
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      extra || {}
    );
  }

  async function sbFetch(path, opts) {
    const options = opts ? Object.assign({}, opts) : {};
    // Always send apikey + Authorization (GET calls were missing this before)
    options.headers = headers(options.headers || {});
    const res = await fetch(SB_URL + path, options);
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (_) {
      data = text;
    }
    if (!res.ok) {
      const msg =
        (data && (data.message || data.error_description || data.hint)) ||
        res.statusText ||
        'Request failed';
      const err = new Error(msg);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

function clean(s) {
    return String(s || '')
      .trim()
      .replace(/\s+/g, '-')
      .replace(
        /[^a-zA-Z0-9._:\-àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđÀÁẠẢÃÂẦẤẬẨẪĂẰẮẶẲẴÈÉẸẺẼÊỀẾỆỂỄÌÍỊỈĨÒÓỌỎÕÔỒỐỘỔỖƠỜỚỢỞỠÙÚỤỦŨƯỨỰỬỮỲÝỴỶỸĐ]/g,
        ''
      );
  }

  function getPlayer() {
    try {
      return (localStorage.getItem(PLAYER_KEY) || '').trim();
    } catch (_) {
      return '';
    }
  }

  function setPlayer(name) {
    const n = String(name || '').trim().slice(0, 32);
    try {
      if (n) localStorage.setItem(PLAYER_KEY, n);
      else localStorage.removeItem(PLAYER_KEY);
    } catch (_) {}
    return n;
  }

  function clearPlayer() {
    try {
      localStorage.removeItem(PLAYER_KEY);
    } catch (_) {}
    // Reset the per-device timer-bubble daily counter so a different nickname
    // starts at 0 instead of inheriting the previous user's accumulated time.
    try {
      localStorage.removeItem('tb_today_sec');
      localStorage.removeItem('tb_today_date');
      localStorage.removeItem('tb_player');
      // remove any tb_done_<day> flags and per-Fach local progress (<fachId>_progress)
      const toDel = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.indexOf('tb_done_') === 0 || /_progress$/.test(k))) toDel.push(k);
      }
      toDel.forEach((k) => localStorage.removeItem(k));
    } catch (_) {}
  }

  function scoreKey(subject, quiz, player) {
    return PREFIX + clean(subject) + ':' + clean(quiz) + ':' + clean(player);
  }

  function playerKey(player) {
    return PLAYER_PREFIX + clean(player);
  }

  async function getConfig(key) {
    const rows = await sbFetch(
      '/rest/v1/config?key=eq.' + encodeURIComponent(key) + '&select=key,value,updated_at'
    );
    return rows && rows[0] ? rows[0] : null;
  }

  async function upsertConfig(key, value) {
    const rows = await sbFetch('/rest/v1/config?on_conflict=key', {
      method: 'POST',
      headers: headers({ Prefer: 'return=representation,resolution=merge-duplicates' }),
      body: JSON.stringify({ key: key, value: value }),
    });
    return (rows && rows[0]) || { key: key, value: value };
  }

  async function deleteConfig(key) {
    return sbFetch('/rest/v1/config?key=eq.' + encodeURIComponent(key), {
      method: 'DELETE',
    });
  }

  async function listConfig(like, limit) {
    const lim = limit || 200;
    return (
      (await sbFetch(
        '/rest/v1/config?key=like.' +
          encodeURIComponent(like) +
          '&select=key,value,updated_at&order=updated_at.desc&limit=' +
          lim
      )) || []
    );
  }

  const QUEUE_KEY = 'learn_score_queue_v1';
  const QUEUE_CAP = 200;

  function readQueue() {
    try {
      return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]');
    } catch (_) {
      return [];
    }
  }
  function writeQueue(list) {
    try {
      const arr = list || [];
      const overflow = arr.length > QUEUE_CAP ? arr.length - QUEUE_CAP : 0;
      const trimmed = arr.slice(-QUEUE_CAP);
      if (overflow > 0) {
        // remember how many were dropped so the UI can warn the user
        localStorage.setItem('learn_score_queue_overflow', String(overflow));
      }
      localStorage.setItem(QUEUE_KEY, JSON.stringify(trimmed));
    } catch (_) {}
  }
  function getQueueOverflow() {
    return Number(localStorage.getItem('learn_score_queue_overflow')) || 0;
  }
  function clearQueueOverflow() {
    try { localStorage.removeItem('learn_score_queue_overflow'); } catch (_) {}
  }

  async function saveQuizScoreOnline({ subject, quiz, correct, total, player, at }) {
    const p = String(player || getPlayer() || '').trim();
    if (!p) throw new Error('Bitte Nickname eingeben');
    const t = Number(total) || 0;
    const c = Number(correct) || 0;
    const pct = t ? Math.round((c / t) * 100) : 0;
    const when = at || new Date().toISOString();
    const key = scoreKey(subject, quiz, p);

    let history = [];
    try {
      const prev = await getConfig(key);
      if (prev && prev.value && Array.isArray(prev.value.history)) {
        history = prev.value.history.slice(-29);
      }
    } catch (_) {}

    history.push({ at: when, correct: c, total: t, pct: pct });

    const value = {
      player: p,
      subject: subject,
      quiz: quiz,
      correct: c,
      total: t,
      pct: pct,
      at: when,
      history: history,
      attempts: history.length,
      app: 'on-thi',
    };

    await upsertConfig(key, value);
    try {
      await touchPlayerQuiz(p, { subject, quiz, correct: c, total: t, pct, at: when });
    } catch (_) {}
    return value;
  }

  async function flushScoreQueue() {
    const q = readQueue();
    if (!q.length) return { flushed: 0, left: 0 };
    const left = [];
    let flushed = 0;
    for (const item of q) {
      try {
        await saveQuizScoreOnline(item);
        flushed++;
      } catch (_) {
        left.push(item);
      }
    }
    writeQueue(left);
    // All queued items synced — clear the overflow warning (items were recovered)
    if (left.length === 0) clearQueueOverflow();
    return { flushed, left: left.length };
  }

  async function saveQuizScore(opts) {
    // Always try online first; queue if offline / network error
    try {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        throw new Error('offline');
      }
      const saved = await saveQuizScoreOnline(opts);
      // also flush any backlog
      flushScoreQueue().catch((e) => { console.warn('flushScoreQueue failed:', e); });
      return saved;
    } catch (e) {
      const p = String((opts && opts.player) || getPlayer() || '').trim();
      if (!p) throw e;
      const t = Number(opts.total) || 0;
      const c = Number(opts.correct) || 0;
      const pct = t ? Math.round((c / t) * 100) : 0;
      const item = {
        subject: opts.subject,
        quiz: opts.quiz,
        correct: c,
        total: t,
        player: p,
        at: new Date().toISOString(),
        pct: pct,
      };
      const q = readQueue();
      q.push(item);
      writeQueue(q);
      const err = new Error('Offline gespeichert — wird später synchronisiert');
      err.queued = true;
      err.value = item;
      throw err;
    }
  }

  // Auto-flush when back online
  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => {
      flushScoreQueue().catch((e) => { console.warn('flushScoreQueue online failed:', e); });
    });
  }

  async function loadLeaderboard({ subject, quiz, limit }) {
    const lim = limit || 10;
    const like = PREFIX + clean(subject) + ':' + clean(quiz) + ':%';
    const rows = await listConfig(like, 100);
    const list = (rows || [])
      .map((r) => r.value || {})
      .filter((v) => v && v.player != null)
      .map((v) => ({
        player: v.player,
        correct: Number(v.correct) || 0,
        total: Number(v.total) || 0,
        pct: Number(v.pct) || 0,
        at: v.at || '',
        attempts: Number(v.attempts) || (Array.isArray(v.history) ? v.history.length : 1),
      }));
    list.sort(
      (a, b) =>
        b.pct - a.pct || b.correct - a.correct || String(b.at).localeCompare(String(a.at))
    );
    const seen = new Set();
    const uniq = [];
    for (const row of list) {
      const k = String(row.player).toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      uniq.push(row);
      if (uniq.length >= lim) break;
    }
    return uniq;
  }

  async function getPlayerProfile(player) {
    const p = String(player || getPlayer() || '').trim();
    if (!p) return null;
    const row = await getConfig(playerKey(p));
    return row ? row.value : null;
  }

  async function loadPlayerHistory(player) {
    const p = String(player || getPlayer() || '').trim();
    if (!p) return { profile: null, quizzes: [] };
    const cacheKey = 'learn_cached_hist_' + clean(p);
    try {
      const profile = await getPlayerProfile(p);
      // all quiz keys for this player
      const rows = await listConfig(PREFIX + '%:' + clean(p), 100);
      // filter exact player suffix match
      const quizzes = (rows || [])
        .map((r) => {
          const v = r.value || {};
          return {
            key: r.key,
            subject: v.subject || '',
            quiz: v.quiz || '',
            correct: Number(v.correct) || 0,
            total: Number(v.total) || 0,
            pct: Number(v.pct) || 0,
            at: v.at || r.updated_at || '',
            attempts: Number(v.attempts) || (Array.isArray(v.history) ? v.history.length : 0),
            history: Array.isArray(v.history) ? v.history : [],
          };
        })
        .filter((q) => clean(q.key.split(':').slice(-1)[0]) === clean(p))
        .sort((a, b) => String(b.at).localeCompare(String(a.at)));
      const result = { profile: profile, quizzes: quizzes };
      try {
        localStorage.setItem(cacheKey, JSON.stringify(result));
      } catch (_) {}
      return result;
    } catch (_) {
      try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) return JSON.parse(cached);
      } catch (__) {}
      return { profile: { player: p, visits: 1, app: 'on-thi' }, quizzes: [] };
    }
  }

  async function touchPlayerQuiz(player, attempt) {
    const p = String(player || '').trim();
    if (!p) return null;
    const key = playerKey(p);
    let profile = null;
    try {
      const row = await getConfig(key);
      profile = row && row.value ? row.value : null;
    } catch (_) {}
    const now = new Date().toISOString();
    if (!profile) {
      profile = {
        player: p,
        created_at: now,
        last_seen: now,
        visits: 0,
        quiz_attempts: 0,
        daily_duration_sec: 0,
        last_day: '',
        quizzes: {},
        app: 'on-thi',
      };
    }
    profile.last_seen = now;
    profile.quiz_attempts = (Number(profile.quiz_attempts) || 0) + 1;
    const qk = clean(attempt.subject) + ':' + clean(attempt.quiz);
    const prev = (profile.quizzes && profile.quizzes[qk]) || null;
    const bestPct = prev ? Math.max(Number(prev.best_pct) || 0, attempt.pct) : attempt.pct;
    profile.quizzes = profile.quizzes || {};
    profile.quizzes[qk] = {
      subject: attempt.subject,
      quiz: attempt.quiz,
      last_correct: attempt.correct,
      last_total: attempt.total,
      last_pct: attempt.pct,
      best_pct: bestPct,
      attempts: (prev ? Number(prev.attempts) || 0 : 0) + 1,
      last_at: attempt.at,
    };
    await upsertConfig(key, profile);
    return profile;
  }

  /**
   * LS-/Thema-Lernfortschritt im Nutzerprofil festhalten.
   *  done === true  → als "erledigt" markieren (grüner Haken im Dashboard)
   *  done === false → Haken entfernen, bleibt aber "angesehen"
   *  done === undefined → nur als "angesehen" markieren (beim Öffnen)
   * Ein bereits erledigtes Thema wird durch bloßes Öffnen NICHT herabgestuft.
   */
  async function markThemeProgress(player, opts) {
    const o = opts || {};
    const p = String(player || getPlayer() || '').trim();
    const themeId = String(o.theme || '').trim();
    if (!p || !themeId) return null;
    const key = playerKey(p);
    let profile = null;
    try {
      const row = await getConfig(key);
      profile = row && row.value ? row.value : null;
    } catch (_) {}
    const now = new Date().toISOString();
    if (!profile) {
      profile = {
        player: p,
        created_at: now,
        last_seen: now,
        visits: 0,
        quiz_attempts: 0,
        total_duration_sec: 0,
        last_session_sec: 0,
        daily_duration_sec: 0,
        last_day: '',
        quizzes: {},
        themes: {},
        app: 'on-thi',
      };
    }
    profile.themes = profile.themes || {};
    const tk = clean(o.fach || '') + ':' + clean(themeId);
    const prev = profile.themes[tk] || {};
    // Status ableiten: explizites o.status (seen|learning|done) hat Vorrang,
    // dann der bool o.done (Kompatibilität), sonst der bisherige Wert.
    const VALID = { seen: 1, learning: 1, done: 1 };
    let status;
    if (o.status && VALID[String(o.status).toLowerCase()]) {
      status = String(o.status).toLowerCase();
    } else if (o.done === true) {
      status = 'done';
    } else if (o.done === false) {
      status = 'seen';
    } else {
      status = prev.status || 'seen';
    }
    const isDone = status === 'done';
    const entry = {
      fach: o.fach || prev.fach || '',
      theme: themeId,
      name: o.name || prev.name || themeId,
      status: status,
      seen_at: prev.seen_at || now,
      done_at: isDone ? (prev.done_at || now) : null,
    };
    profile.themes[tk] = entry;
    profile.last_seen = now;
    await upsertConfig(key, profile);
    return entry;
  }

  function readActiveVisit() {
    try {
      const raw = sessionStorage.getItem(SESSION_VISIT_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function writeActiveVisit(v) {
    _activeVisit = v;
    try {
      if (v) sessionStorage.setItem(SESSION_VISIT_KEY, JSON.stringify(v));
      else sessionStorage.removeItem(SESSION_VISIT_KEY);
    } catch (_) {}
  }

  function durationSec(fromIso, toIso) {
    const a = Date.parse(fromIso || '');
    const b = Date.parse(toIso || '');
    if (!a || !b || b < a) return 0;
    return Math.max(0, Math.round((b - a) / 1000));
  }

  /** Local YYYY-MM-DD in Europe/Berlin (DST-safe). Input: Date or ISO string. */
  function berlinDay(d) {
    const x = d instanceof Date ? d : (d ? new Date(d) : new Date());
    if (isNaN(x.getTime())) return '';
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(x);
  }

  function formatDuration(sec) {
    const s = Math.max(0, Number(sec) || 0);
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    if (m > 0) return m + 'm ' + String(r).padStart(2, '0') + 's';
    return r + 's';
  }

  function normalizeVisit(v) {
    if (!v || !v.key || !v.startedAt) return v;
    const out = Object.assign({}, v);
    if (!out.day) out.day = berlinDay(out.startedAt) || String(out.startedAt).slice(0, 10);
    if (typeof out.activeSec !== 'number' || !isFinite(out.activeSec)) {
      const refEnd = out._pausedAt || out.lastBeatAt || out.startedAt;
      out.activeSec = Math.min(MAX_VISIT_SEC, durationSec(out.startedAt, refEnd));
    }
    if (out.resumedAt === undefined) {
      out.resumedAt = out._pausedAt ? null : (out.lastBeatAt || out.startedAt);
    }
    if (typeof out.persistedSec !== 'number' || !isFinite(out.persistedSec)) {
      out.persistedSec = 0;
    }
    if (!out.curAct) out.curAct = detectCurrentActivity();
    if (!out.activities || typeof out.activities !== 'object') out.activities = {};
    if (!out.persistedActs || typeof out.persistedActs !== 'object') out.persistedActs = {};
    if (!Array.isArray(out.events)) out.events = [];
    return out;
  }

  function computeActiveSec(visit, nowMs) {
    if (!visit || !visit.startedAt) return 0;
    const v = normalizeVisit(visit);
    const base = Math.max(0, Number(v.activeSec) || 0);
    if (v._pausedAt || !v.resumedAt) return Math.min(MAX_VISIT_SEC, Math.round(base));
    const refMs = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
    const resMs = Date.parse(v.resumedAt);
    if (!resMs || refMs <= resMs) return Math.min(MAX_VISIT_SEC, Math.round(base));
    const delta = (refMs - resMs) / 1000;
    const safeDelta = delta > SLEEP_GAP_SEC ? 0 : Math.max(0, delta);
    return Math.min(MAX_VISIT_SEC, Math.round(base + safeDelta));
  }

  function checkpointVisit(visit, nowMs, pauseMode, nextAct) {
    if (!visit || !visit.startedAt) return visit;
    const v = normalizeVisit(visit);
    const refMs = typeof nowMs === 'number' && isFinite(nowMs) ? nowMs : Date.now();
    const refIso = new Date(refMs).toISOString();
    const prevAct = v.curAct || detectCurrentActivity();
    if (!v._pausedAt && v.resumedAt) {
      const resMs = Date.parse(v.resumedAt);
      if (resMs && refMs > resMs) {
        const delta = (refMs - resMs) / 1000;
        if (delta > 0 && delta <= SLEEP_GAP_SEC) {
          v.activeSec = Math.min(MAX_VISIT_SEC, (Number(v.activeSec) || 0) + delta);
          v.activities[prevAct] = Math.min(MAX_VISIT_SEC, (Number(v.activities[prevAct]) || 0) + delta);
          if (v.events.length && v.events[v.events.length - 1].act === prevAct) {
            v.events[v.events.length - 1].sec = Math.round((Number(v.events[v.events.length - 1].sec) || 0) + delta);
          } else {
            v.events.push({ act: prevAct, at: refIso, sec: Math.round(delta) });
          }
        }
      }
    }
    const targetAct = nextAct || detectCurrentActivity();
    if (targetAct && targetAct !== v.curAct) {
      v.curAct = targetAct;
      if (!v.events.length || v.events[v.events.length - 1].act !== targetAct) {
        v.events.push({ act: targetAct, at: refIso, sec: 0 });
      }
    } else if (!v.events.length && prevAct) {
      v.events.push({ act: prevAct, at: refIso, sec: 0 });
    }
    if (v.events.length > 20) v.events = v.events.slice(-20);

    if (pauseMode) {
      v.resumedAt = null;
      if (!v._pausedAt) v._pausedAt = refIso;
    } else {
      v._pausedAt = null;
      v._idlePaused = false;
      v.resumedAt = refIso;
    }
    v.lastBeatAt = refIso;
    writeActiveVisit(v);
    return v;
  }

  function isAdminPage() {
    try {
      const p = String((global.location && global.location.pathname) || '').toLowerCase();
      return p.includes('admin.html');
    } catch (_) {
      return false;
    }
  }

  function bindActivityListeners() {
    if (_activityBound || typeof global.addEventListener !== 'function') return;
    _activityBound = true;
    let lastMark = 0;
    const onAct = () => {
      const now = Date.now();
      if (now - lastMark < 2000) return;
      lastMark = now;
      _lastActivityMs = now;
      const v = _activeVisit || readActiveVisit();
      if (v && v._idlePaused && (typeof document === 'undefined' || document.visibilityState === 'visible')) {
        const nv = normalizeVisit(v);
        const nowIso = new Date(now).toISOString();
        nv._idlePaused = false;
        nv._pausedAt = null;
        nv.resumedAt = nowIso;
        nv.lastBeatAt = nowIso;
        writeActiveVisit(nv);
        heartbeat('active');
      }
    };
    ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel', 'mousemove'].forEach((ev) => {
      try { global.addEventListener(ev, onAct, { passive: true }); } catch (_) {}
    });
  }

  async function persistVisitDuration(visit, ended, reason) {
    if (!visit || !visit.key || !visit.startedAt) return null;
    const v = normalizeVisit(visit);
    const endIso = ended || new Date().toISOString();
    // While paused (tab hidden or idle), cap the recorded duration & last_seen at the pause moment
    const effectiveEnd = v._pausedAt || endIso;
    const effMs = Date.parse(effectiveEnd) || Date.now();
    const sec = Math.min(MAX_VISIT_SEC, Math.max(0, computeActiveSec(v, effMs)));
    const isEnd = reason === 'end' || reason === 'relogin' || reason === 'logout' || reason === 'midnight';
    const vDay = v.day || berlinDay(v.startedAt) || String(v.startedAt).slice(0, 10);
    const roundedActs = {};
    Object.keys(v.activities || {}).forEach((k) => {
      const val = Math.round(Number(v.activities[k]) || 0);
      if (val > 0) roundedActs[k] = val;
    });
    const cleanEvents = (v.events || []).slice(-15).map((ev) => ({
      act: String(ev.act || '').slice(0, 48),
      at: ev.at || effectiveEnd,
      sec: Math.max(0, Math.round(Number(ev.sec) || 0)),
    }));
    const value = {
      player: v.player,
      at: v.startedAt,
      started_at: v.startedAt,
      last_seen: effectiveEnd,
      ended_at: isEnd ? effectiveEnd : null,
      duration_sec: sec,
      day: vDay,
      activities: roundedActs,
      events: cleanEvents,
      reason: reason || 'update',
      app: 'on-thi',
    };
    await upsertConfig(v.key, value);

    // Roll into player profile total/daily/per-activity using per-visit delta
    try {
      const pk = playerKey(v.player);
      const row = await getConfig(pk);
      const profile = (row && row.value) || { player: v.player, app: 'on-thi' };
      const vMap = (profile.visit_map && typeof profile.visit_map === 'object') ? Object.assign({}, profile.visit_map) : {};
      const prevForVisit = Math.max(Number(v.persistedSec) || 0, Number(vMap[v.key]) || 0);
      const delta = Math.max(0, sec - prevForVisit);

      const prevTotal = Math.max(0, Number(profile.total_duration_sec) || 0);
      profile.total_duration_sec = prevTotal + delta;

      const todayB = berlinDay(effectiveEnd);
      const prevDaily = Math.max(0, Number(profile.daily_duration_sec) || 0);
      if (profile.last_day !== todayB) {
        profile.daily_duration_sec = (vDay === todayB) ? sec : delta;
        profile.last_day = todayB;
      } else {
        profile.daily_duration_sec = prevDaily + delta;
      }

      // Per-activity total seconds (delta-safe)
      const actTotals = (profile.activity_sec && typeof profile.activity_sec === 'object')
        ? Object.assign({}, profile.activity_sec)
        : {};
      const pActs = Object.assign({}, v.persistedActs || {});
      Object.keys(roundedActs).forEach((ak) => {
        const actDelta = Math.max(0, roundedActs[ak] - (Number(pActs[ak]) || 0));
        if (actDelta > 0) {
          actTotals[ak] = (Number(actTotals[ak]) || 0) + actDelta;
          pActs[ak] = roundedActs[ak];
        }
      });
      const actKeys = Object.keys(actTotals);
      if (actKeys.length > 30) {
        actKeys.sort((a, b) => (actTotals[b] || 0) - (actTotals[a] || 0));
        actKeys.slice(30).forEach((k) => delete actTotals[k]);
      }
      profile.activity_sec = actTotals;

      // Merge recent_events (newest first, max 30)
      const prevEvs = Array.isArray(profile.recent_events) ? profile.recent_events : [];
      const evMap = {};
      prevEvs.concat(cleanEvents).forEach((e) => {
        if (!e || !e.act || !e.at) return;
        const ek = e.at + '|' + e.act;
        if (!evMap[ek] || (Number(e.sec) || 0) > (Number(evMap[ek].sec) || 0)) {
          evMap[ek] = { act: e.act, at: e.at, sec: Math.max(0, Number(e.sec) || 0) };
        }
      });
      profile.recent_events = Object.values(evMap)
        .sort((a, b) => String(b.at).localeCompare(String(a.at)))
        .slice(0, 30);

      vMap[v.key] = sec;
      const mapKeys = Object.keys(vMap);
      if (mapKeys.length > 20) {
        mapKeys.sort();
        while (mapKeys.length > 20) delete vMap[mapKeys.shift()];
      }
      profile.visit_map = vMap;
      profile.last_session_sec = sec;
      profile.last_visit_key = v.key;
      if (!profile.last_seen || String(effectiveEnd) > String(profile.last_seen)) {
        profile.last_seen = effectiveEnd;
      }
      profile.current_activity = detectCurrentActivity();
      await upsertConfig(pk, profile);

      v.persistedSec = sec;
      v.persistedActs = pActs;
      writeActiveVisit(v);
    } catch (_) {}

    return value;
  }

  function detectCurrentActivity() {
    try {
      const path = String((global.location && global.location.pathname) || '').toLowerCase();
      const hash = String((global.location && global.location.hash) || '').toLowerCase();
      if (path.includes('notes.html')) return 'AzubiNotes';
      if (path.includes('berichtsheft.html')) return 'Berichtsheft';
      if (path.includes('arena.html')) return 'Prüfungs-Arena';
      if (path.includes('admin.html')) return 'Admin';
      if (path.includes('zwischenpruefung.html')) return 'Zwischenprüfung';
      if (path.includes('abschluss-')) return 'Abschlussprüfung';
      if (path.includes('profile.html')) return 'Profil';
      if (path.includes('challenge.html')) return 'Challenge';
      if (path.includes('deutsch')) return 'Deutsch A1–C1';
      if (path.includes('lid')) return 'LiD · Einbürgerung';
      if (path.includes('fuererschein') || path.includes('furerschein')) return 'Führerschein';
      if (path.includes('klassenarbeiten')) return 'Klassenarbeiten';
      const segs = hash.replace(/^#\/?/, '').split('/').filter(Boolean);
      if (hash.startsWith('#/bfk/1') || hash.startsWith('#/fach/bfk1')) {
        const sub = segs[2];
        return sub ? ('BfK-1 · ' + decodeURIComponent(sub).slice(0, 26)) : 'BfK-1';
      }
      if (hash.startsWith('#/bfk/2') || hash.startsWith('#/fach/bfk2')) {
        const sub = segs[2];
        return sub ? ('BfK-2 · ' + decodeURIComponent(sub).slice(0, 26)) : 'BfK-2';
      }
      if (hash.startsWith('#/fach/wiko')) {
        const sub = segs[2];
        return sub ? ('WiKO · ' + decodeURIComponent(sub).slice(0, 24)) : 'WiKO · Recht';
      }
      if (hash.startsWith('#/fach/gk') || hash.startsWith('#/exam/gk')) return 'GK · Politik';
      if (hash.startsWith('#/fach/symbole')) return 'Symbole & Servietten';
      if (hash.startsWith('#/abschluss')) return 'Abschlussprüfung';
      if (hash.startsWith('#/zwischen')) return 'Zwischenprüfung';
      if (hash.startsWith('#/on-thi') || hash.startsWith('#/exam/')) return 'Klassenarbeiten';
      if (hash.startsWith('#/plan')) return 'Prüfungsplan';
      return 'Startseite';
    } catch (_) {
      return 'Startseite';
    }
  }

  function getActiveVisitDurationSec() {
    const visit = _activeVisit || readActiveVisit();
    if (!visit || !visit.startedAt) return 0;
    const v = normalizeVisit(visit);
    if (v._pausedAt || !v.resumedAt) return computeActiveSec(v, Date.now());
    const nowMs = Date.now();
    // Cap uncommitted idle tail to _lastActivityMs when idle threshold exceeded
    const refMs = (nowMs - _lastActivityMs >= IDLE_TIMEOUT_MS) ? _lastActivityMs : nowMs;
    return computeActiveSec(v, refMs);
  }

  /** Immutable key of the currently active visit, or null. Does NOT mutate on visibilitychange. */
  function getActiveVisitKey() {
    const visit = _activeVisit || readActiveVisit();
    return (visit && visit.key) || null;
  }

  /** startedAt (ISO) of the currently active visit, or null. Used to detect visit changes. */
  function getActiveVisitStartedAt() {
    const visit = _activeVisit || readActiveVisit();
    return (visit && visit.startedAt) || null;
  }

  function stopHeartbeat() {
    if (_hbTimer) {
      clearInterval(_hbTimer);
      _hbTimer = null;
    }
  }

  function startHeartbeat() {
    stopHeartbeat();
    bindActivityListeners();
    _hbTimer = setInterval(() => {
      heartbeat('timer');
    }, HEARTBEAT_MS);
  }

  /** Resume duration tracking after navigation (same tab sessionStorage). */
  function resumeVisitTracking() {
    if (isAdminPage()) return false;
    const raw = readActiveVisit();
    if (!raw || !raw.key) return false;
    const visit = normalizeVisit(raw);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    _lastActivityMs = nowMs;
    // Resume active slice on navigation into a new page
    if (typeof document === 'undefined' || document.visibilityState === 'visible') {
      visit._pausedAt = null;
      visit._idlePaused = false;
      visit.resumedAt = nowIso;
    }
    writeActiveVisit(visit);
    bindVisitLifecycle();
    startHeartbeat();
    heartbeat('resume');
    return true;
  }

  /** Ensure visit tracking is running for any logged-in learner on any page (except admin.html). */
  async function ensureVisitTracking() {
    if (isAdminPage()) return false;
    const p = getPlayer();
    if (!p) return false;
    const existing = _activeVisit || readActiveVisit();
    if (existing && existing.key && clean(existing.player) === clean(p)) {
      return resumeVisitTracking();
    }
    const nowMs = Date.now();
    const now = new Date(nowMs).toISOString();
    const bDay = berlinDay(now) || now.slice(0, 10);
    const visitKey = VISIT_PREFIX + bDay + ':' + clean(p) + ':' + nowMs;
    const visit = {
      key: visitKey,
      player: p,
      startedAt: now,
      day: bDay,
      activeSec: 0,
      resumedAt: (typeof document !== 'undefined' && document.visibilityState === 'hidden') ? null : now,
      _pausedAt: (typeof document !== 'undefined' && document.visibilityState === 'hidden') ? now : null,
      _idlePaused: false,
      lastBeatAt: now,
      persistedSec: 0,
    };
    _lastActivityMs = nowMs;
    writeActiveVisit(visit);
    try {
      await upsertConfig(visitKey, {
        player: p,
        at: now,
        started_at: now,
        last_seen: now,
        ended_at: null,
        duration_sec: 0,
        day: bDay,
        reason: 'auto-start',
        app: 'on-thi',
      });
    } catch (_) {}
    bindVisitLifecycle();
    startHeartbeat();
    heartbeat('auto-start');
    return true;
  }

  async function heartbeat(reason) {
    if (isAdminPage()) return null;
    const raw = _activeVisit || readActiveVisit();
    if (!raw) return null;
    let visit = normalizeVisit(raw);
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    const r = reason || 'heartbeat';

    // 1. Tab hidden on timer tick: stay silent (no phantom time, no ghost "Online")
    if (r === 'timer' && typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      if (!visit._pausedAt) {
        checkpointVisit(visit, nowMs, true);
      }
      return null;
    }

    // 2. Idle timeout while visible: pause at _lastActivityMs & stop heartbeating until user returns
    if (r === 'timer' && (nowMs - _lastActivityMs) >= IDLE_TIMEOUT_MS) {
      if (visit._idlePaused) return null;
      const idleAtMs = Math.max(Date.parse(visit.startedAt) || 0, _lastActivityMs);
      visit = checkpointVisit(visit, idleAtMs, true);
      visit._idlePaused = true;
      visit._pausedAt = new Date(idleAtMs).toISOString();
      writeActiveVisit(visit);
      try {
        return await persistVisitDuration(visit, visit._pausedAt, 'idle');
      } catch (_) {
        return null;
      }
    }

    // 3. Berlin midnight rollover: close yesterday's visit and open a clean visit for today
    const todayB = berlinDay(nowIso);
    if (visit.day && todayB && visit.day !== todayB && r !== 'hidden' && r !== 'idle') {
      try {
        visit = checkpointVisit(visit, nowMs, true);
        await persistVisitDuration(visit, nowIso, 'midnight');
      } catch (_) {}
      const newKey = VISIT_PREFIX + todayB + ':' + clean(visit.player) + ':' + nowMs;
      visit = {
        key: newKey,
        player: visit.player,
        startedAt: nowIso,
        day: todayB,
        activeSec: 0,
        resumedAt: nowIso,
        _pausedAt: null,
        _idlePaused: false,
        lastBeatAt: nowIso,
        persistedSec: 0,
      };
      writeActiveVisit(visit);
      try {
        return await persistVisitDuration(visit, nowIso, 'midnight-start');
      } catch (_) {
        return null;
      }
    }

    // 4. Normal active/pause checkpoint & persist
    if (r === 'hidden') {
      visit = checkpointVisit(visit, nowMs, true);
    } else if (!visit._pausedAt) {
      visit = checkpointVisit(visit, nowMs, false);
    }
    try {
      return await persistVisitDuration(visit, nowIso, r);
    } catch (_) {
      return null;
    }
  }

  async function endVisit(reason) {
    stopHeartbeat();
    const raw = _activeVisit || readActiveVisit();
    if (!raw) return null;
    const nowMs = Date.now();
    const visit = checkpointVisit(normalizeVisit(raw), nowMs, true);
    try {
      const saved = await persistVisitDuration(visit, new Date(nowMs).toISOString(), reason || 'end');
      writeActiveVisit(null);
      return saved;
    } catch (_) {
      writeActiveVisit(null);
      return null;
    }
  }

  function bindVisitLifecycle() {
    bindActivityListeners();
    if (global.__learnVisitBound) return;
    global.__learnVisitBound = true;
    const flush = () => {
      if (isAdminPage()) return;
      const raw = _activeVisit || readActiveVisit();
      if (!raw) return;
      const nowMs = Date.now();
      const visit = normalizeVisit(raw);
      const endIso = new Date(nowMs).toISOString();
      const effectiveEnd = visit._pausedAt || endIso;
      const sec = computeActiveSec(visit, Date.parse(effectiveEnd) || nowMs);
      // Persist checkpoint into sessionStorage so same-tab navigation keeps exact activeSec
      if (!visit._pausedAt) {
        visit.activeSec = sec;
        visit.resumedAt = endIso;
        visit.lastBeatAt = endIso;
        writeActiveVisit(visit);
      }
      const body = JSON.stringify({
        key: visit.key,
        value: {
          player: visit.player,
          at: visit.startedAt,
          started_at: visit.startedAt,
          last_seen: effectiveEnd,
          ended_at: null,
          duration_sec: sec,
          day: visit.day || berlinDay(visit.startedAt) || String(visit.startedAt).slice(0, 10),
          reason: 'pagehide',
          app: 'on-thi',
        },
      });
      try {
        fetch(SB_URL + '/rest/v1/config?on_conflict=key', {
          method: 'POST',
          headers: headers({ Prefer: 'resolution=merge-duplicates' }),
          body: body,
          keepalive: true,
        });
      } catch (_) {}
    };
    global.addEventListener('visibilitychange', () => {
      if (isAdminPage()) return;
      const raw = _activeVisit || readActiveVisit();
      if (!raw) return;
      const nowMs = Date.now();
      const nowIso = new Date(nowMs).toISOString();
      if (document.visibilityState === 'hidden') {
        checkpointVisit(raw, nowMs, true);
        heartbeat('hidden');
      } else if (document.visibilityState === 'visible') {
        _lastActivityMs = nowMs;
        const visit = normalizeVisit(raw);
        visit._pausedAt = null;
        visit._idlePaused = false;
        visit.resumedAt = nowIso;
        visit.lastBeatAt = nowIso;
        writeActiveVisit(visit);
        heartbeat('visible');
      }
    });
    let _navTimer = null;
    global.addEventListener('hashchange', () => {
      if (isAdminPage()) return;
      const raw = _activeVisit || readActiveVisit();
      if (!raw) return;
      const nowMs = Date.now();
      _lastActivityMs = nowMs;
      const nextAct = detectCurrentActivity();
      checkpointVisit(raw, nowMs, false, nextAct);
      if (_navTimer) clearTimeout(_navTimer);
      _navTimer = setTimeout(() => {
        heartbeat('nav');
      }, 3000);
    });
    global.addEventListener('pagehide', flush);
    global.addEventListener('beforeunload', flush);
  }

  async function loginOrRegister(nickname) {
    const p = String(nickname || '').trim().slice(0, 32);
    if (!p) throw new Error('Nickname darf nicht leer sein');
    if (p.length < 2) throw new Error('Nickname: mindestens 2 Zeichen');
    // If the nickname changes, reset the per-device timer-bubble daily counter
    // so the new user starts at 0 instead of inheriting the previous user's time.
    try {
      const prev = localStorage.getItem('tb_player') || '';
      if (prev && prev !== p) {
        localStorage.removeItem('tb_today_sec');
        localStorage.removeItem('tb_today_date');
        const toDel = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.indexOf('tb_done_') === 0 || /_progress$/.test(k))) toDel.push(k);
        }
        toDel.forEach((k) => localStorage.removeItem(k));
      }
      localStorage.setItem('tb_player', p);
    } catch (_) {}
    setPlayer(p);
    const key = playerKey(p);
    const now = new Date().toISOString();
    let existing = null;
    try {
      const row = await getConfig(key);
      existing = row && row.value ? row.value : null;
    } catch (_) {}

    // Reuse active visit in this tab (auto-login / re-render) so we don't inflate visits & reset timer
    const active = _activeVisit || readActiveVisit();
    const sameOpenSession =
      active &&
      active.player &&
      clean(active.player) === clean(p) &&
      active.key &&
      active.startedAt;

    const isNew = !existing;
    const profile = existing || {
      player: p,
      created_at: now,
      last_seen: now,
      visits: 0,
      quiz_attempts: 0,
      total_duration_sec: 0,
      last_session_sec: 0,
      daily_duration_sec: 0,
      last_day: '',
      quizzes: {},
      app: 'on-thi',
    };
    profile.player = p;
    profile.last_seen = now;
    if (!sameOpenSession) {
      profile.visits = (Number(profile.visits) || 0) + 1;
    }
    if (profile.total_duration_sec == null) profile.total_duration_sec = 0;
    try {
      await upsertConfig(key, profile);
    } catch (_) {}

    if (sameOpenSession) {
      _activeVisit = active;
      bindVisitLifecycle();
      startHeartbeat();
      try { await heartbeat('relogin-resume'); } catch (e) { console.warn('heartbeat relogin-resume failed:', e); }
      let history = { profile: profile, quizzes: [] };
      try { history = await loadPlayerHistory(p); } catch (_) {}
      return { player: p, isNew: isNew, profile: profile, history: history, visitKey: active.key, resumed: true };
    }

    // close previous open session in this tab (if any)
    try { await endVisit('relogin'); } catch (e) { console.warn('endVisit relogin failed:', e); }

    // visit log (one row per visit event) with duration tracking
    const bDay = berlinDay(now) || now.slice(0, 10);
    const visitKey = VISIT_PREFIX + bDay + ':' + clean(p) + ':' + Date.now();
    const visit = {
      key: visitKey,
      player: p,
      startedAt: now,
      day: bDay,
      activeSec: 0,
      resumedAt: now,
      _pausedAt: null,
      _idlePaused: false,
      lastBeatAt: now,
      persistedSec: 0,
    };
    _lastActivityMs = Date.now();
    try {
      await upsertConfig(visitKey, {
        player: p,
        at: now,
        started_at: now,
        last_seen: now,
        ended_at: null,
        duration_sec: 0,
        day: bDay,
        reason: 'start',
        app: 'on-thi',
      });
    } catch (_) {}
    writeActiveVisit(visit);
    bindVisitLifecycle();
    startHeartbeat();

    // global counters
    try {
      const gRow = await getConfig(GLOBAL_STATS_KEY);
      const g = (gRow && gRow.value) || {
        total_visits: 0,
        unique_players: 0,
        app: 'on-thi',
      };
      g.total_visits = (Number(g.total_visits) || 0) + 1;
      if (isNew) g.unique_players = (Number(g.unique_players) || 0) + 1;
      g.updated_at = now;
      g.last_player = p;
      await upsertConfig(GLOBAL_STATS_KEY, g);
    } catch (_) {}

    const history = await loadPlayerHistory(p);
    return { player: p, isNew: isNew, profile: profile, history: history, visitKey: visitKey };
  }

  async function getAdminStats() {
    const [players, quizzes, visits, globalRow, goalRow] = await Promise.all([
      listConfig(PLAYER_PREFIX + '%', 500),
      listConfig(PREFIX + '%', 500),
      listConfig(VISIT_PREFIX + '%', 1000),
      getConfig(GLOBAL_STATS_KEY),
      getConfig(ADMIN_GOAL_KEY),
    ]);

    const playerList = (players || [])
      .map((r) => r.value || {})
      .filter((v) => v && v.player)
      .map((v) => ({
        player: v.player,
        visits: Number(v.visits) || 0,
        quiz_attempts: Number(v.quiz_attempts) || 0,
        total_duration_sec: Number(v.total_duration_sec) || 0,
        last_session_sec: Number(v.last_session_sec) || 0,
        daily_duration_sec: Number(v.daily_duration_sec) || 0,
        daily_day: v.last_day || '',
        created_at: v.created_at || '',
        last_seen: v.last_seen || '',
        current_activity: v.current_activity || '',
        activity_sec: (v.activity_sec && typeof v.activity_sec === 'object') ? v.activity_sec : {},
        recent_events: Array.isArray(v.recent_events) ? v.recent_events : [],
        quizzes: v.quizzes || {},
        themes: v.themes || {},
      }))
      .sort((a, b) => String(b.last_seen).localeCompare(String(a.last_seen)));

    const quizList = (quizzes || [])
      .map((r) => ({ key: r.key, ...(r.value || {}), updated_at: r.updated_at }))
      .filter((v) => v.player)
      .sort((a, b) => String(b.at || b.updated_at || '').localeCompare(String(a.at || a.updated_at || '')));

    const visitList = (visits || [])
      .map((r) => {
        const v = r.value || {};
        const started = v.started_at || v.at || '';
        const ended = v.ended_at || v.last_seen || '';
        let sec = Number(v.duration_sec);
        // Only fall back to started->ended when ended is explicitly present (never now!)
        if ((!isFinite(sec) || sec <= 0) && started && ended && ended !== started) {
          sec = durationSec(started, ended);
        }
        sec = Math.min(MAX_VISIT_SEC, Math.max(0, Number(sec) || 0));
        return {
          key: r.key,
          player: v.player,
          at: started || v.at || '',
          started_at: started,
          ended_at: v.ended_at || '',
          last_seen: v.last_seen || ended || '',
          duration_sec: sec,
          day: berlinDay(started || v.at || v.last_seen) || v.day || String(started || '').slice(0, 10),
          activities: (v.activities && typeof v.activities === 'object') ? v.activities : {},
          events: Array.isArray(v.events) ? v.events : [],
          reason: v.reason || '',
        };
      })
      .filter((v) => v && v.player)
      .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));

    // Derive per-player daily & total Lernzeit using case-insensitive slug keys (Berlin day).
    const todayB = berlinDay();
    const dailyFromVisits = {};
    const totalFromVisits = {};
    const lastSeenFromVisits = {};
    const displayBySlug = {};
    for (const v of visitList) {
      if (!v.player) continue;
      const slug = clean(v.player).toLowerCase();
      if (!slug) continue;
      if (!displayBySlug[slug]) displayBySlug[slug] = v.player;
      const vSec = Number(v.duration_sec) || 0;
      totalFromVisits[slug] = (Number(totalFromVisits[slug]) || 0) + vSec;
      const vDay = v.day || berlinDay(v.started_at || v.at || v.last_seen);
      if (vDay === todayB) {
        dailyFromVisits[slug] = (Number(dailyFromVisits[slug]) || 0) + vSec;
      }
      const ls = v.last_seen || v.started_at || '';
      if (ls && (!lastSeenFromVisits[slug] || String(ls) > String(lastSeenFromVisits[slug]))) {
        lastSeenFromVisits[slug] = ls;
      }
    }

    // Merge player rows by case-insensitive slug & reconcile daily/total with visit logs.
    const bySlug = {};
    for (const p of playerList) {
      const slug = clean(p.player).toLowerCase();
      if (!slug) continue;
      if (!bySlug[slug]) {
        bySlug[slug] = p;
      } else {
        const cur = bySlug[slug];
        cur.visits = (Number(cur.visits) || 0) + (Number(p.visits) || 0);
        cur.quiz_attempts = (Number(cur.quiz_attempts) || 0) + (Number(p.quiz_attempts) || 0);
        cur.total_duration_sec = Math.max(Number(cur.total_duration_sec) || 0, Number(p.total_duration_sec) || 0);
        if (p.daily_day === todayB && cur.daily_day !== todayB) {
          cur.daily_duration_sec = Number(p.daily_duration_sec) || 0;
          cur.daily_day = todayB;
        } else if (p.daily_day === todayB && cur.daily_day === todayB) {
          cur.daily_duration_sec = Math.max(Number(cur.daily_duration_sec) || 0, Number(p.daily_duration_sec) || 0);
        }
        if (p.last_seen && (!cur.last_seen || String(p.last_seen) > String(cur.last_seen))) {
          cur.last_seen = p.last_seen;
          if (p.current_activity) cur.current_activity = p.current_activity;
        }
        cur.themes = Object.assign({}, p.themes || {}, cur.themes || {});
        cur.quizzes = Object.assign({}, p.quizzes || {}, cur.quizzes || {});
        const mergedActs = Object.assign({}, cur.activity_sec || {});
        Object.keys(p.activity_sec || {}).forEach((ak) => {
          mergedActs[ak] = (Number(mergedActs[ak]) || 0) + (Number(p.activity_sec[ak]) || 0);
        });
        cur.activity_sec = mergedActs;
        cur.recent_events = (cur.recent_events || []).concat(p.recent_events || [])
          .sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))
          .slice(0, 30);
      }
    }
    const allSlugs = new Set([...Object.keys(bySlug), ...Object.keys(dailyFromVisits), ...Object.keys(totalFromVisits)]);
    const mergedPlayers = [];
    for (const slug of allSlugs) {
      if (!bySlug[slug]) {
        bySlug[slug] = {
          player: displayBySlug[slug] || slug,
          visits: 0,
          quiz_attempts: 0,
          total_duration_sec: 0,
          last_session_sec: 0,
          daily_duration_sec: 0,
          daily_day: '',
          created_at: '',
          last_seen: lastSeenFromVisits[slug] || '',
          current_activity: '',
          quizzes: {},
          themes: {},
        };
      }
      const entry = bySlug[slug];
      const visitDaily = Number(dailyFromVisits[slug]) || 0;
      const visitTotal = Number(totalFromVisits[slug]) || 0;
      const profDaily = Number(entry.daily_duration_sec) || 0;
      const profDayIsToday = entry.daily_day === todayB;
      entry.daily_duration_sec = visitDaily > 0
        ? visitDaily
        : (profDayIsToday ? profDaily : 0);
      if (visitDaily > 0) entry.daily_day = todayB;
      entry.total_duration_sec = Math.max(Number(entry.total_duration_sec) || 0, visitTotal);
      const lsV = lastSeenFromVisits[slug] || '';
      const lsP = entry.last_seen || '';
      if (lsV && (!lsP || String(lsV) > String(lsP))) entry.last_seen = lsV;
      mergedPlayers.push(entry);
    }
    mergedPlayers.sort((a, b) => String(b.last_seen).localeCompare(String(a.last_seen)));

    // unique visitors from merged player profiles
    const unique = mergedPlayers.length;
    const totalVisits = mergedPlayers.reduce((s, p) => s + (Number(p.visits) || 0), 0);
    const totalQuizAttempts = quizList.reduce(
      (s, q) => s + (Number(q.attempts) || (Array.isArray(q.history) ? q.history.length : 1)),
      0
    );
    const totalDurationSec = visitList.reduce((s, v) => s + (Number(v.duration_sec) || 0), 0);
    const avgDurationSec = visitList.length ? Math.round(totalDurationSec / visitList.length) : 0;

    // by subject/quiz aggregates
    const byQuiz = {};
    for (const q of quizList) {
      const k = (q.subject || '?') + ' / ' + (q.quiz || '?');
      if (!byQuiz[k]) byQuiz[k] = { label: k, players: 0, attempts: 0, avgPct: 0, _sum: 0 };
      byQuiz[k].players += 1;
      byQuiz[k].attempts += Number(q.attempts) || 1;
      byQuiz[k]._sum += Number(q.pct) || 0;
    }
    const quizAgg = Object.values(byQuiz).map((x) => {
      x.avgPct = x.players ? Math.round(x._sum / x.players) : 0;
      delete x._sum;
      return x;
    });

    const dailyGoalSec = (goalRow && goalRow.value && Number(goalRow.value.goal_sec)) || DEFAULT_DAILY_GOAL_SEC;

    return {
      unique_players: unique,
      total_visits: totalVisits,
      visit_events: visitList.length,
      total_quiz_rows: quizList.length,
      total_quiz_attempts: totalQuizAttempts,
      total_duration_sec: totalDurationSec,
      avg_duration_sec: avgDurationSec,
      daily_goal_sec: dailyGoalSec,
      goal_sec: dailyGoalSec,
      global: (globalRow && globalRow.value) || null,
      players: mergedPlayers,
      quizzes: quizList,
      visits: visitList.slice(0, 100),
      // Volle Visit-Liste (bis 1000) für Admin-Dashboard: Heute-Statistik, Online-Status, 14-Tage-Chart
      visits_all: visitList,
      quizAgg: quizAgg,
    };
  }

  async function getAdminGoal() {
    try {
      const row = await getConfig(ADMIN_GOAL_KEY);
      const v = row && row.value;
      const g = v && Number(v.goal_sec);
      return g > 0 ? g : DEFAULT_DAILY_GOAL_SEC;
    } catch (_) {
      return DEFAULT_DAILY_GOAL_SEC;
    }
  }

  async function setAdminGoal(goalSec, by) {
    const g = Math.max(60, Math.round(Number(goalSec) || DEFAULT_DAILY_GOAL_SEC));
    await upsertConfig(ADMIN_GOAL_KEY, {
      goal_sec: g,
      updated_at: new Date().toISOString(),
      by: by || 'admin',
    });
    return g;
  }

  // Veraltet. Die Passwortprüfung läuft jetzt über Access.checkSuperPassword()
  // (SHA-256-Hash aus `config`) – hier steht absichtlich kein Klartext mehr.
  // Gibt immer false zurück, damit alter Code nicht versehentlich öffnet.
  function checkAdminPassword() {
    return false;
  }

  async function ping() {
    await sbFetch('/rest/v1/config?select=key&limit=1');
    return true;
  }

  /* ===== Challenge rooms (realtime game) ===== */
  const CHALLENGE_PREFIX = 'learn:challenge:room:';
  const CHALLENGE_RESULT_PREFIX = 'learn:challenge:result:';

  function challengeRoomKey(code) {
    return CHALLENGE_PREFIX + String(code || '').toUpperCase();
  }

  function makeRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += chars[Math.floor(Math.random() * chars.length)];
    return s;
  }

  async function getChallengeRoom(code) {
    const row = await getConfig(challengeRoomKey(code));
    return row ? { key: row.key, value: row.value, updated_at: row.updated_at } : null;
  }

  async function saveChallengeRoom(code, value, expectedV) {
    const key = challengeRoomKey(code);
    value = value || {};
    value.code = String(code || value.code || '').toUpperCase();
    value.updated_at = new Date().toISOString();
    value.app = 'on-thi';
    if (expectedV == null) {
      // plain write (creation, host-only) — keeps whatever version the room has
      const row = await upsertConfig(key, value);
      return row && row.value ? row.value : value;
    }
    // compare-and-set on the version field: PATCH only matches if value->>v is
    // still the version we read, so a concurrent writer can never be clobbered
    // silently. Returns the saved room, or null on conflict (caller re-reads).
    const oldV = Number(expectedV) || 0;
    const nextV = oldV + 1;
    value.v = nextV;
    // NOTE: only the param name is percent-encoded; the `=` between name and
    // value must stay literal so PostgREST parses the JSON-path filter.
    const verCond = oldV === 0 ? 'value-%3E%3Ev=is.null' : 'value-%3E%3Ev=eq.' + oldV;
    const rows = await sbFetch(
      '/rest/v1/config?key=eq.' +
        encodeURIComponent(key) +
        '&' +
        verCond +
        '&select=key,value,updated_at',
      {
        method: 'PATCH',
        headers: headers({ Prefer: 'return=representation' }),
        body: JSON.stringify({ value: value }),
      }
    );
    if (rows && rows.length) return rows[0].value;
    return null;
  }

  /**
   * Optimistic-concurrency read-modify-write for a challenge room.
   * Supabase config rows are last-write-wins on the JSON `value` column, so a
   * plain get→mutate→save loses updates when two players write within the same
   * ~1s. This helper:
   *   1. reads the room,
   *   2. lets `mutator(room)` apply a per-player patch,
   *   3. saves via compare-and-set on the room's `v` version field
   *      (saveChallengeRoom(code, room, expectedV)),
   *   4. if the CAS failed (a concurrent writer saved first), re-reads the
   *      latest room, re-applies the mutator, and retries.
   * `mutator` MUST be side-effect-free w.r.t. its inputs and deterministic so
   * re-applying on a fresher room is safe. Returns the final saved room.
   */
  async function withChallengeRoom(code, mutator, opts) {
    const attempts = (opts && opts.attempts) || 5;
    let row = await getChallengeRoom(code);
    if (!row || !row.value) throw new Error('Raum nicht gefunden');
    for (let i = 0; i < attempts; i++) {
      const room = row.value;
      const expectedV = Number(room.v) || 0;
      const patch = mutator(room);
      if (patch === false) return room; // mutator chose not to write
      const saved = await saveChallengeRoom(code, room, expectedV);
      if (saved) return saved;
      // clobbered — adopt the freshest room and retry the mutation on it
      row = await getChallengeRoom(code);
      if (!row || !row.value) return room;
    }
    // gave up; return whatever we last saw
    const last = await getChallengeRoom(code);
    return last && last.value ? last.value : row.value;
  }

  async function createChallengeRoom({ host, settings }) {
    const player = String(host || getPlayer() || '').trim();
    if (!player) throw new Error('Bitte Nickname eingeben');
    let code = '';
    let tries = 0;
    while (tries < 8) {
      code = makeRoomCode();
      const existing = await getChallengeRoom(code);
      if (!existing) break;
      tries++;
    }
    const now = new Date().toISOString();
    const st = settings || {};
    const room = {
      code: code,
      host: player,
      status: 'lobby',
      created_at: now,
      updated_at: now,
      v: 1,
      settings: {
        mode: st.mode || 'classic',
        subjects: st.subjects && st.subjects.length ? st.subjects : ['bfk2'],
        count: Number(st.count) || 10,
        secondsPerQ: st.secondsPerQ == null ? 15 : Number(st.secondsPerQ),
        mixed: !!(st.subjects && st.subjects.length > 1),
        seed: Number(st.seed) || (Date.now() % 1000000000),
        lives: st.mode === 'survival' ? (Number(st.lives) || 3) : null,
      },
      players: {},
      question_ids: [],
      q_index: 0,
      q_started_at: null,
      scores: {},
      answers: {},
      eliminated: {},
      finished_at: null,
      app: 'on-thi',
    };
    room.players[player] = { ready: true, joined_at: now };
    room.scores[player] = {
      correct: 0,
      answered: 0,
      streak: 0,
      bestStreak: 0,
      points: 0,
      lives: room.settings.mode === 'survival' ? (room.settings.lives || 3) : null,
      eliminated: false,
    };
    await saveChallengeRoom(code, room);
    return room;
  }

  async function joinChallengeRoom(code, playerName) {
    const player = String(playerName || getPlayer() || '').trim();
    if (!player) throw new Error('Bitte Nickname eingeben');
    const c = String(code || '').trim().toUpperCase();
    if (c.length < 4) throw new Error('Code ungültig');
    const now = new Date().toISOString();
    return withChallengeRoom(c, (room) => {
      if (room.status === 'finished') throw new Error('Raum ist bereits beendet');
      room.players = room.players || {};
      room.scores = room.scores || {};
      if (!room.players[player]) {
        // limit players
        if (Object.keys(room.players).length >= 6) throw new Error('Raum ist voll (max 6)');
        room.players[player] = { ready: false, joined_at: now };
      }
      if (!room.scores[player]) {
        const mode = (room.settings && room.settings.mode) || 'classic';
        room.scores[player] = {
          correct: 0,
          answered: 0,
          streak: 0,
          bestStreak: 0,
          points: 0,
          lives: mode === 'survival' ? ((room.settings && room.settings.lives) || 3) : null,
          eliminated: false,
        };
      }
      room.players[player].last_seen = now;
    }, { attempts: 6 });
  }

  async function setChallengeReady(code, playerName, ready) {
    const player = String(playerName || getPlayer() || '').trim();
    const readyVal = !!ready;
    const now = new Date().toISOString();
    return withChallengeRoom(code, (room) => {
      if (!room.players || !room.players[player]) throw new Error('Nicht im Raum');
      room.players[player].ready = readyVal;
      room.players[player].last_seen = now;
    });
  }

  async function updateChallengeSettings(code, hostName, settings) {
    const host = String(hostName || getPlayer() || '').trim();
    return withChallengeRoom(code, (room) => {
      if (room.host !== host) throw new Error('Nur der Host kann Einstellungen ändern');
      if (room.status !== 'lobby') throw new Error('Spiel läuft bereits');
      room.settings = Object.assign({}, room.settings || {}, settings || {});
      room.settings.mixed = !!(room.settings.subjects && room.settings.subjects.length > 1);
    });
  }

  async function startChallengeRoom(code, hostName, questionIds) {
    const host = String(hostName || getPlayer() || '').trim();
    return withChallengeRoom(code, (room) => {
      if (room.host !== host) throw new Error('Nur der Host kann starten');
      if (room.status !== 'lobby' && room.status !== 'countdown') throw new Error('Raum nicht im Lobby');
      const ids = questionIds || room.question_ids || [];
      if (!ids.length) throw new Error('Keine Fragen gewählt');
      const now = new Date().toISOString();
      // reset scores for live run
      const mode = (room.settings && room.settings.mode) || 'classic';
      const lives = mode === 'survival' ? ((room.settings && room.settings.lives) || 3) : null;
      room.scores = room.scores || {};
      Object.keys(room.players || {}).forEach((p) => {
        room.scores[p] = {
          correct: 0,
          answered: 0,
          streak: 0,
          bestStreak: 0,
          points: 0,
          lives: lives,
          eliminated: false,
        };
      });
      room.eliminated = {};
      room.answers = {};
      room.question_ids = ids;
      room.q_index = 0;
      room.status = 'countdown';
      room.countdown_ends_at = new Date(Date.now() + 3000).toISOString();
      room.q_started_at = null;
      room.started_at = now;
      room.finished_at = null;
    });
  }

  async function goLiveChallenge(code, hostName) {
    const host = String(hostName || getPlayer() || '').trim();
    return withChallengeRoom(code, (room) => {
      if (room.host !== host) throw new Error('Nur der Host');
      if (room.status !== 'countdown' && room.status !== 'lobby') return false;
      room.status = 'live';
      room.q_index = 0;
      room.q_started_at = new Date().toISOString();
    });
  }

  async function submitChallengeAnswer(code, playerName, qIndex, choiceIndex, isCorrect, meta) {
    const player = String(playerName || getPlayer() || '').trim();
    const qi = Number(qIndex);
    const nowIso = new Date().toISOString();
    const ms = meta && meta.ms != null ? Number(meta.ms) : null;
    const choice = Number(choiceIndex);
    const correct = !!isCorrect;

    return withChallengeRoom(code, (room) => {
      if (room.status !== 'live') throw new Error('Spiel nicht aktiv');
      if (qi !== Number(room.q_index)) throw new Error('Frage bereits vorbei');
      room.scores = room.scores || {};
      room.scores[player] = room.scores[player] || {
        correct: 0, answered: 0, streak: 0, bestStreak: 0, points: 0, lives: null, eliminated: false,
      };
      // eliminated players cannot answer
      if (room.scores[player].eliminated) return false;

      room.answers = room.answers || {};
      const key = String(qi);
      room.answers[key] = room.answers[key] || {};
      // lock first answer
      if (room.answers[key][player] != null && room.answers[key][player].choice != null) {
        return false; // already answered
      }
      const ansEntry = { choice: choice, correct: correct, at: nowIso, ms: ms };
      room.answers[key][player] = ansEntry;

      room.scores[player].answered = (Number(room.scores[player].answered) || 0) + 1;
      const mode = (room.settings && room.settings.mode) || 'classic';
      const sec = Number((room.settings && room.settings.secondsPerQ) || 0);

      let newCorrect = Number(room.scores[player].correct) || 0;
      let newPoints = Number(room.scores[player].points) || 0;
      let newStreak = Number(room.scores[player].streak) || 0;
      let newBest = Number(room.scores[player].bestStreak) || 0;
      let newLives = room.scores[player].lives;
      let nowEliminated = !!room.scores[player].eliminated;

      if (correct) {
        newCorrect += 1;
        newStreak += 1;
        newBest = Math.max(newBest, newStreak);
        let pts = 1;
        if (mode === 'speed') {
          if (sec > 0 && ms != null) {
            const left = Math.max(0, sec * 1000 - ms);
            pts = 1 + Math.min(2, Math.floor((left / (sec * 1000)) * 3));
          } else {
            pts = 1;
          }
        } else if (mode === 'streak') {
          pts = newStreak;
        } else if (mode === 'sudden' || mode === 'survival') {
          pts = 1;
        }
        newPoints += pts;
      } else {
        newStreak = 0;
        if (mode === 'sudden') {
          nowEliminated = true;
          room.eliminated = room.eliminated || {};
          room.eliminated[player] = true;
        } else if (mode === 'survival') {
          newLives = Math.max(0, (Number(room.scores[player].lives) || 0) - 1);
          if (newLives <= 0) {
            nowEliminated = true;
            room.eliminated = room.eliminated || {};
            room.eliminated[player] = true;
          }
        }
      }
      room.scores[player].correct = newCorrect;
      room.scores[player].streak = newStreak;
      room.scores[player].bestStreak = newBest;
      room.scores[player].points = newPoints;
      room.scores[player].lives = newLives;
      room.scores[player].eliminated = nowEliminated;

      if (room.players && room.players[player]) {
        room.players[player].last_seen = nowIso;
      }

      // Auto-finish if only one player remains (sudden/survival)
      if (mode === 'sudden' || mode === 'survival') {
        const alive = Object.keys(room.players || {}).filter((p) => !(room.scores[p] && room.scores[p].eliminated));
        if (alive.length <= 1 && Object.keys(room.players || {}).length > 1) {
          room.status = 'finished';
          room.finished_at = nowIso;
          room.q_started_at = null;
        }
      }
    });
  }

  async function advanceChallengeQuestion(code, hostName) {
    const host = String(hostName || getPlayer() || '').trim();
    return withChallengeRoom(code, (room) => {
      if (room.host !== host) throw new Error('Nur der Host kann weiter schalten');
      if (room.status !== 'live') return false;
      const total = (room.question_ids || []).length;
      const next = Number(room.q_index) + 1;
      if (next >= total) {
        room.status = 'finished';
        room.finished_at = new Date().toISOString();
        room.q_started_at = null;
      } else {
        room.q_index = next;
        room.q_started_at = new Date().toISOString();
      }
    });
  }

  async function finishChallengeRoom(code, hostName) {
    const host = String(hostName || getPlayer() || '').trim();
    return withChallengeRoom(code, (room) => {
      // allow any client to finalize if already past last question via host race
      // (host check intentionally permissive — see comment above the call site)
      room.status = 'finished';
      room.finished_at = room.finished_at || new Date().toISOString();
      room.q_started_at = null;
    });
  }

  async function saveChallengeResult(code, playerName, room) {
    const player = String(playerName || getPlayer() || '').trim();
    if (!player || !room) return null;
    const sc = (room.scores && room.scores[player]) || { correct: 0, answered: 0, points: 0, bestStreak: 0 };
    const total = (room.question_ids || []).length || sc.answered || 0;
    const correct = Number(sc.correct) || 0;
    const pct = total ? Math.round((correct / total) * 100) : 0;
    const key = CHALLENGE_RESULT_PREFIX + String(code).toUpperCase() + ':' + clean(player);
    const value = {
      code: String(code).toUpperCase(),
      player: player,
      correct: correct,
      total: total,
      pct: pct,
      points: Number(sc.points) || correct,
      bestStreak: Number(sc.bestStreak) || 0,
      mode: (room.settings && room.settings.mode) || 'classic',
      subjects: (room.settings && room.settings.subjects) || [],
      at: new Date().toISOString(),
      app: 'on-thi',
    };
    await upsertConfig(key, value);
    // also personal quiz history
    try {
      await saveQuizScore({
        subject: 'CHALLENGE',
        quiz: String(code).toUpperCase(),
        correct: correct,
        total: total,
        player: player,
      });
    } catch (e) { console.warn('saveQuizScore challenge failed:', e); }
    return value;
  }

  /**
   * Subscribe to room changes.
   * Tries Supabase Realtime; falls back to polling every pollMs.
   * Returns unsubscribe function.
   */
  function subscribeChallengeRoom(code, onUpdate, pollMs) {
    const c = String(code || '').toUpperCase();
    const key = challengeRoomKey(c);
    let stopped = false;
    let timer = null;
    let lastJson = '';
    let realtimeOk = false;
    let ws = null;

    async function pull() {
      if (stopped) return;
      try {
        const row = await getChallengeRoom(c);
        const val = row && row.value ? row.value : null;
        const j = JSON.stringify(val);
        if (j !== lastJson) {
          lastJson = j;
          if (onUpdate) onUpdate(val, row);
        }
      } catch (_) {}
    }

    // Always poll as reliable fallback (Realtime may be disabled)
    const ms = Math.max(800, Number(pollMs) || 1500);
    timer = setInterval(pull, ms);
    pull();

    // Optional: try Realtime websocket (best-effort, ignore failures)
    try {
      // PostgREST realtime via supabase realtime v1 endpoint is project-dependent;
      // polling is the supported path for this static app.
      realtimeOk = false;
    } catch (_) {
      realtimeOk = false;
    }

    return function unsubscribe() {
      stopped = true;
      if (timer) clearInterval(timer);
      timer = null;
      try {
        if (ws) ws.close();
      } catch (_) {}
    };
  }

  /* ===== Freitext Exam Arena (Realtime multiplayer exam rooms) ===== */
  const ARENA_ROOM_PREFIX = 'learn:arena:room:';

  function arenaRoomKey(code) {
    return ARENA_ROOM_PREFIX + String(code || '').toUpperCase().trim();
  }

  function makeArenaCode() {
    const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
    let s = '';
    for (let i = 0; i < 5; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
    return s;
  }

  async function getArenaRoom(code) {
    const key = arenaRoomKey(code);
    return await getConfig(key);
  }

  async function saveArenaRoom(code, room) {
    const key = arenaRoomKey(code);
    room.updated_at = new Date().toISOString();
    room.v = (Number(room.v) || 0) + 1;
    return await upsertConfig(key, room);
  }

  async function withArenaRoom(code, mutator) {
    let row = await getArenaRoom(code);
    if (!row || !row.value) throw new Error('Không tìm thấy phòng thi');
    for (let i = 0; i < 5; i++) {
      const room = row.value;
      const patch = mutator(room);
      if (patch === false) return room;
      const saved = await saveArenaRoom(code, room);
      if (saved) return saved;
      row = await getArenaRoom(code);
      if (!row || !row.value) return room;
    }
    const last = await getArenaRoom(code);
    return last && last.value ? last.value : row.value;
  }

  async function createArenaRoom({ host, examId, durationMinutes }) {
    const player = String(host || getPlayer() || '').trim();
    if (!player) throw new Error('Vui lòng nhập Nickname');
    let code = '';
    let tries = 0;
    while (tries < 8) {
      code = makeArenaCode();
      const ex = await getArenaRoom(code);
      if (!ex) break;
      tries++;
    }
    const now = new Date().toISOString();
    const room = {
      code: code,
      host: player,
      status: 'lobby', // lobby | running | review | finished
      examId: examId || 'bfk1-ka3',
      durationMinutes: Number(durationMinutes) || 30,
      startedAt: null,
      created_at: now,
      updated_at: now,
      v: 1,
      participants: {
        [player]: {
          name: player,
          isHost: true,
          joinedAt: now,
          status: 'ready', // ready | working | submitted
          progress: 0,
          answers: {},
          score: null,
          maxScore: 35,
          breakdown: {},
          submittedAt: null,
          timeSpentSec: 0
        }
      }
    };
    await upsertConfig(arenaRoomKey(code), room);
    return room;
  }

  async function joinArenaRoom(code, player) {
    const p = String(player || getPlayer() || '').trim();
    if (!p) throw new Error('Vui lòng nhập tên');
    return await withArenaRoom(code, (room) => {
      if (!room.participants) room.participants = {};
      if (!room.participants[p]) {
        room.participants[p] = {
          name: p,
          isHost: false,
          joinedAt: new Date().toISOString(),
          status: 'ready',
          progress: 0,
          answers: {},
          score: null,
          maxScore: 35,
          breakdown: {},
          submittedAt: null,
          timeSpentSec: 0
        };
      }
    });
  }

  async function startArenaRoom(code) {
    const now = new Date().toISOString();
    return await withArenaRoom(code, (room) => {
      room.status = 'running';
      room.startedAt = now;
      Object.keys(room.participants || {}).forEach((k) => {
        room.participants[k].status = 'working';
      });
    });
  }

  async function updateArenaProgress(code, player, progress, answers) {
    const p = String(player || getPlayer() || '').trim();
    return await withArenaRoom(code, (room) => {
      if (room.participants && room.participants[p]) {
        room.participants[p].progress = Number(progress) || 0;
        if (answers) room.participants[p].answers = answers;
      }
    });
  }

  async function submitArenaAnswer(code, player, { answers, score, maxScore, breakdown, timeSpentSec }) {
    const p = String(player || getPlayer() || '').trim();
    const now = new Date().toISOString();
    const res = await withArenaRoom(code, (room) => {
      if (room.participants && room.participants[p]) {
        const u = room.participants[p];
        u.status = 'submitted';
        u.answers = answers || u.answers;
        u.score = Number(score) || 0;
        u.maxScore = Number(maxScore) || 35;
        u.breakdown = breakdown || {};
        u.submittedAt = now;
        u.timeSpentSec = Number(timeSpentSec) || 0;
      }
      const allSub = Object.values(room.participants || {}).every(
        (x) => x.status === 'submitted'
      );
      if (allSub) {
        room.status = 'finished';
      }
    });

    try {
      await saveQuizScore({
        subject: 'ARENA',
        quiz: String(code).toUpperCase(),
        correct: Math.round(Number(score) || 0),
        total: Math.round(Number(maxScore) || 35),
        player: p
      });
    } catch (_) {}

    return res;
  }

  function subscribeArenaRoom(code, onUpdate, pollMs) {
    const c = String(code || '').toUpperCase();
    let stopped = false;
    let timer = null;
    let lastJson = '';

    async function pull() {
      if (stopped) return;
      try {
        const row = await getArenaRoom(c);
        const val = row && row.value ? row.value : null;
        const j = JSON.stringify(val);
        if (j !== lastJson) {
          lastJson = j;
          if (onUpdate) onUpdate(val, row);
        }
      } catch (_) {}
    }

    const ms = Math.max(1000, Number(pollMs) || 1600);
    timer = setInterval(pull, ms);
    pull();

    return function unsubscribe() {
      stopped = true;
      if (timer) clearInterval(timer);
      timer = null;
    };
  }

  /* ===== Chat rooms (realtime chat) ===== */
  const CHAT_ROOM_PREFIX = 'learn:chat:room:';
  const CHAT_MSG_PREFIX = 'learn:chat:msg:';
  const CHAT_DEFAULT_ROOMS = [
    { slug: 'chung', name: 'Chung', icon: '💬' },
  ];

  function chatRoomKey(slug) {
    return CHAT_ROOM_PREFIX + clean(slug);
  }
  function chatMsgKey(slug, id) {
    return CHAT_MSG_PREFIX + clean(slug) + ':' + id;
  }

  async function chatGetRoom(slug) {
    const row = await getConfig(chatRoomKey(slug));
    return row && row.value ? row.value : null;
  }

  async function chatSaveRoom(slug, value) {
    const key = chatRoomKey(slug);
    value = value || {};
    value.slug = String(slug || value.slug || '').toLowerCase();
    value.updated_at = new Date().toISOString();
    value.app = 'on-thi';
    const row = await upsertConfig(key, value);
    return row && row.value ? row.value : value;
  }

  async function chatEnsureDefaults() {
    for (const d of CHAT_DEFAULT_ROOMS) {
      try {
        const existing = await chatGetRoom(d.slug);
        if (!existing) {
          const now = new Date().toISOString();
          await chatSaveRoom(d.slug, {
            slug: d.slug,
            name: d.name,
            icon: d.icon || '💬',
            owner: 'system',
            members: {},
            created_at: now,
            updated_at: now,
          });
        }
      } catch (_) {}
    }
  }

  async function chatListRooms() {
    const rows = (await listConfig(CHAT_ROOM_PREFIX + '%')) || [];
    return rows
      .map((r) => (r && r.value ? r.value : null))
      .filter(Boolean)
      .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''));
  }

  async function chatCreateRoom(name, player) {
    const raw = String(name || '').trim().slice(0, 40);
    if (!raw) throw new Error('Raumname darf nicht leer sein');
    let slug = clean(raw);
    if (!slug) slug = 'phong';
    let room = await chatGetRoom(slug);
    if (!room) {
      const now = new Date().toISOString();
      room = await chatSaveRoom(slug, {
        slug: slug,
        name: raw,
        icon: '💬',
        owner: player || 'system',
        members: {},
        created_at: now,
        updated_at: now,
      });
    }
    return room;
  }

  /**
   * Optimistic-concurrency read-modify-write for a chat room (presence, …).
   * Mirrors withChallengeRoom: mutator(room, mark) applies a patch and records
   * verification fns; retries if a concurrent write clobbered the patch.
   */
  async function withChatRoom(slug, mutator, opts) {
    const attempts = (opts && opts.attempts) || 5;
    let room = await chatGetRoom(slug);
    if (!room) throw new Error('Raum existiert nicht');
    for (let i = 0; i < attempts; i++) {
      const marks = [];
      const mark = (fn) => marks.push(fn);
      const patch = mutator(room, mark);
      if (patch === false) return room;
      const saved = await chatSaveRoom(slug, room);
      const after = await chatGetRoom(slug);
      if (!after) return saved;
      const ok = marks.every((fn) => {
        try {
          return fn(after);
        } catch (_) {
          return false;
        }
      });
      if (ok) return after;
      room = after;
    }
    return (await chatGetRoom(slug)) || room;
  }

  async function chatTouchPresence(slug, player) {
    if (!slug || !player) return null;
    return withChatRoom(slug, (room, mark) => {
      const now = new Date().toISOString();
      room.members = room.members || {};
      room.members[player] = room.members[player] || {};
      room.members[player].last_seen = now;
      if (!room.members[player].joined_at) room.members[player].joined_at = now;
      const ts = now;
      mark((r) => !!(r.members && r.members[player] && r.members[player].last_seen === ts));
    });
  }

  async function chatSendMessage(slug, sender, msg) {
    const id = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    const m = {
      id: id,
      room: clean(slug),
      sender: sender || '?',
      kind: (msg && msg.kind) || 'text',
      at: new Date().toISOString(),
    };
    if (m.kind === 'voice') {
      m.audio = msg.audio;
      m.audioDur = Number(msg.audioDur) || 0;
    } else if (msg && msg.image) {
      m.image = msg.image;
      if (msg.text) m.text = String(msg.text).slice(0, 4000);
    } else if (msg && msg.text !== undefined) {
      m.text = String(msg.text).slice(0, 4000);
    }
    const row = await upsertConfig(chatMsgKey(slug, id), m);
    return row && row.value ? row.value : m;
  }

  async function chatDeleteMessage(slug, id) {
    if (!slug || !id) return false;
    await deleteConfig(chatMsgKey(slug, id));
    return true;
  }

  async function chatClearAll(slug) {
    const s = clean(slug);
    let page = 0;
    for (;;) {
      const msgs = await chatListMessages(s, 500);
      if (!msgs.length) break;
      for (const m of msgs) {
        if (m && m.id) await deleteConfig(chatMsgKey(s, m.id));
      }
      if (msgs.length < 500) break;
      page++;
      if (page > 50) break;
    }
    return true;
  }

  async function chatPurgeNonDefault() {
    const rooms = await chatListRooms();
    for (const r of rooms) {
      const slug = clean(r.slug);
      if (slug === 'chung') continue;
      await chatClearAll(slug);
      await deleteConfig(chatRoomKey(slug));
    }
    return true;
  }

  async function chatListMessages(slug, limit) {
    const lim = Math.min(500, Number(limit) || 200);
    const like = CHAT_MSG_PREFIX + clean(slug) + ':%';
    const rows =
      (await sbFetch(
        '/rest/v1/config?key=like.' +
          encodeURIComponent(like) +
          '&select=key,value,updated_at&order=updated_at.asc&limit=' +
          lim
      )) || [];
    return rows.map((r) => (r && r.value ? r.value : null)).filter(Boolean);
  }

  /**
   * Subscribe to new chat messages (polling, mirrors subscribeChallengeRoom).
   * First pull reports the existing history via onMessages(msgs, true);
   * later pulls only deliver fresh messages.
   * Returns unsubscribe function.
   */
  function subscribeChatRoom(slug, onMessages, pollMs) {
    const s = clean(slug);
    let stopped = false;
    let timer = null;
    let first = true;
    const seen = {};
    let have = null;
    async function pull() {
      if (stopped) return;
      try {
        const msgs = await chatListMessages(s, 200);
        if (first) {
          first = false;
          have = {};
          for (const m of msgs) {
            if (m && m.id) {
              seen[m.id] = true;
              have[m.id] = true;
            }
          }
          if (onMessages) onMessages(msgs, true);
          return;
        }
        const next = {};
        for (const m of msgs) {
          if (m && m.id) {
            next[m.id] = true;
            if (!seen[m.id]) {
              seen[m.id] = true;
              if (onMessages) onMessages([m], false);
            }
          }
        }
        if (have) {
          const gone = [];
          for (const id in have) {
            if (!next[id]) gone.push({ id: id, deleted: true });
          }
          if (gone.length && onMessages) onMessages(gone, false);
        }
        have = next;
      } catch (_) {}
    }
    const ms = Math.max(800, Number(pollMs) || 1000);
    timer = setInterval(pull, ms);
    pull();
    return function unsubscribe() {
      stopped = true;
      if (timer) clearInterval(timer);
      timer = null;
    };
  }

  // ===== DEUTSCH TRACKING & DISCIPLINE (A1–B1) =====
  const DEUTSCH_VOCAB_PREFIX = 'learn:deutsch:vocab:';
  const DEUTSCH_GRAMMAR_PREFIX = 'learn:deutsch:grammar:';
  const DEUTSCH_SETTINGS_KEY = 'learn:deutsch:discipline_settings';

  async function getDisciplineSettings() {
    try {
      const cfg = await getConfig(DEUTSCH_SETTINGS_KEY);
      if (cfg && cfg.value) {
        return typeof cfg.value === 'string' ? JSON.parse(cfg.value) : cfg.value;
      }
    } catch (_) {}
    return {
      minRepeats: 3,
      passThresholdPct: 80,
      dailyVocabGoal: 20,
      dailyGrammarGoal: 5,
      strictLevelGate: true
    };
  }

  async function saveDisciplineSettings(settings) {
    return upsertConfig(DEUTSCH_SETTINGS_KEY, settings);
  }

  async function saveVocabDrillProgress(player, item) {
    const pl = clean(player || getPlayer() || 'gast');
    const wordId = item.wordId || item.id || ('w_' + Date.now());
    const now = new Date().toISOString();
    
    // Save to local storage cache first
    let localData = {};
    try {
      localData = JSON.parse(localStorage.getItem('learn_vocab_drill_' + pl) || '{}');
    } catch (_) {}
    
    localData[wordId] = Object.assign({}, localData[wordId] || {}, {
      wordId,
      german: item.german || '',
      article: item.article || '',
      vietnamese: item.vietnamese || '',
      level: item.level || 'B1',
      specialty: item.specialty || 'all',
      repeats: (item.repeats || 1),
      mistakes: (item.mistakes || 0),
      passedAt: now
    });
    
    try {
      localStorage.setItem('learn_vocab_drill_' + pl, JSON.stringify(localData));
    } catch (_) {}

    // Async sync to Supabase
    try {
      const key = DEUTSCH_VOCAB_PREFIX + pl;
      const remote = await getConfig(key);
      let remoteData = (remote && remote.value) ? (typeof remote.value === 'string' ? JSON.parse(remote.value) : remote.value) : {};
      remoteData[wordId] = localData[wordId];
      await upsertConfig(key, remoteData);
    } catch (e) {
      console.warn('saveVocabDrillProgress offline/fail:', e);
    }
    return localData[wordId];
  }

  async function getVocabDrillData(player) {
    const pl = clean(player || getPlayer() || 'gast');
    let data = {};
    try {
      data = JSON.parse(localStorage.getItem('learn_vocab_drill_' + pl) || '{}');
    } catch (_) {}
    try {
      const key = DEUTSCH_VOCAB_PREFIX + pl;
      const remote = await getConfig(key);
      if (remote && remote.value) {
        const parsed = typeof remote.value === 'string' ? JSON.parse(remote.value) : remote.value;
        data = Object.assign({}, parsed, data);
      }
    } catch (_) {}
    return data;
  }

  async function saveGrammarMastery(player, item) {
    const pl = clean(player || getPlayer() || 'gast');
    const topicId = item.topicId || item.id || ('g_' + Date.now());
    const now = new Date().toISOString();

    let localData = {};
    try {
      localData = JSON.parse(localStorage.getItem('learn_grammar_mastery_' + pl) || '{}');
    } catch (_) {}

    localData[topicId] = Object.assign({}, localData[topicId] || {}, {
      topicId,
      title: item.title || '',
      score: item.score || 0,
      total: item.total || 0,
      retryCount: item.retryCount || 0,
      mistakes: item.mistakes || 0,
      is100Pct: (item.score === item.total && item.total > 0),
      passedAt: now
    });

    try {
      localStorage.setItem('learn_grammar_mastery_' + pl, JSON.stringify(localData));
    } catch (_) {}

    try {
      const key = DEUTSCH_GRAMMAR_PREFIX + pl;
      const remote = await getConfig(key);
      let remoteData = (remote && remote.value) ? (typeof remote.value === 'string' ? JSON.parse(remote.value) : remote.value) : {};
      remoteData[topicId] = localData[topicId];
      await upsertConfig(key, remoteData);
    } catch (e) {
      console.warn('saveGrammarMastery offline/fail:', e);
    }
    return localData[topicId];
  }

  async function getGrammarMasteryData(player) {
    const pl = clean(player || getPlayer() || 'gast');
    let data = {};
    try {
      data = JSON.parse(localStorage.getItem('learn_grammar_mastery_' + pl) || '{}');
    } catch (_) {}
    try {
      const key = DEUTSCH_GRAMMAR_PREFIX + pl;
      const remote = await getConfig(key);
      if (remote && remote.value) {
        const parsed = typeof remote.value === 'string' ? JSON.parse(remote.value) : remote.value;
        data = Object.assign({}, parsed, data);
      }
    } catch (_) {}
    return data;
  }

  async function getDeutschAdminStats() {
    const [vocabConfigs, grammarConfigs, settings, adminStats] = await Promise.all([
      listConfig(DEUTSCH_VOCAB_PREFIX + '%', 100).catch(() => []),
      listConfig(DEUTSCH_GRAMMAR_PREFIX + '%', 100).catch(() => []),
      getDisciplineSettings().catch(() => ({ minRepeats: 3, passThresholdPct: 80, dailyVocabGoal: 20 })),
      getAdminStats().catch(() => ({ players: [], quizzes: [], visits: [] }))
    ]);

    const playersMap = {};

    // Map base players
    (adminStats.players || []).forEach(p => {
      const nick = (p.player || '').toLowerCase();
      if (!nick) return;
      playersMap[nick] = {
        player: p.player,
        visits: p.visits || 0,
        total_duration_sec: p.total_duration_sec || 0,
        last_seen: p.last_seen || null,
        vocabCompleted: 0,
        vocabToday: 0,
        grammarMastered: 0,
        grammarRetries: 0,
        telcExams: [],
        redAlerts: []
      };
    });

    const berlinToday = (berlinDay ? berlinDay() : new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format());

    // Parse vocab configs
    vocabConfigs.forEach(cfg => {
      const nick = cfg.key.replace(DEUTSCH_VOCAB_PREFIX, '').toLowerCase();
      if (!playersMap[nick]) {
        playersMap[nick] = {
          player: nick,
          visits: 1,
          total_duration_sec: 0,
          last_seen: cfg.updated_at,
          vocabCompleted: 0,
          vocabToday: 0,
          grammarMastered: 0,
          grammarRetries: 0,
          telcExams: [],
          redAlerts: []
        };
      }
      try {
        const val = typeof cfg.value === 'string' ? JSON.parse(cfg.value) : cfg.value;
        const words = Object.values(val || {});
        playersMap[nick].vocabCompleted = words.length;
        playersMap[nick].vocabToday = words.filter(w => (w.passedAt && w.passedAt.slice(0, 10) === berlinToday)).length;
      } catch (_) {}
    });

    // Parse grammar configs
    const weakGrammarTopics = {};
    grammarConfigs.forEach(cfg => {
      const nick = cfg.key.replace(DEUTSCH_GRAMMAR_PREFIX, '').toLowerCase();
      if (!playersMap[nick]) {
        playersMap[nick] = {
          player: nick,
          visits: 1,
          total_duration_sec: 0,
          last_seen: cfg.updated_at,
          vocabCompleted: 0,
          vocabToday: 0,
          grammarMastered: 0,
          grammarRetries: 0,
          telcExams: [],
          redAlerts: []
        };
      }
      try {
        const val = typeof cfg.value === 'string' ? JSON.parse(cfg.value) : cfg.value;
        const topics = Object.values(val || {});
        playersMap[nick].grammarMastered = topics.filter(t => t.is100Pct).length;
        playersMap[nick].grammarRetries = topics.reduce((acc, t) => acc + (t.retryCount || 0), 0);
        
        topics.forEach(t => {
          if (t.mistakes > 0 || t.retryCount > 0) {
            const tId = t.topicId || t.title;
            if (!weakGrammarTopics[tId]) {
              weakGrammarTopics[tId] = { topicId: tId, title: t.title || tId, totalMistakes: 0, totalRetries: 0, studentCount: 0 };
            }
            weakGrammarTopics[tId].totalMistakes += (t.mistakes || 0);
            weakGrammarTopics[tId].totalRetries += (t.retryCount || 0);
            weakGrammarTopics[tId].studentCount += 1;
          }
        });
      } catch (_) {}
    });

    // Parse Deutsch / TELC quiz attempts
    (adminStats.quizzes || []).forEach(q => {
      const nick = (q.player || '').toLowerCase();
      const subj = (q.subject || '').toLowerCase();
      if (subj.includes('deutsch') || subj.includes('telc') || subj.includes('goethe') || subj.includes('b1') || subj.includes('a1')) {
        if (playersMap[nick]) {
          playersMap[nick].telcExams.push(q);
        }
      }
    });

    // Evaluate Red Alerts
    const redAlerts = [];
    const now = new Date();
    Object.values(playersMap).forEach(p => {
      const reasons = [];
      if (p.vocabToday < (settings.dailyVocabGoal || 20)) {
        reasons.push(`Tagesziel von ${settings.dailyVocabGoal || 20} Vokabeln nicht erreicht (heute: ${p.vocabToday})`);
      }
      if (p.last_seen) {
        const daysDiff = (now.getTime() - new Date(p.last_seen).getTime()) / (1000 * 3600 * 24);
        if (daysDiff > 2) {
          reasons.push(`Seit ${Math.floor(daysDiff)} Tagen nicht gelernt`);
        }
      } else {
        reasons.push('Kein Lernverlauf vorhanden');
      }
      if (reasons.length > 0) {
        p.redAlerts = reasons;
        redAlerts.push({ player: p.player, reasons, last_seen: p.last_seen, vocabToday: p.vocabToday });
      }
    });

    return {
      settings,
      players: Object.values(playersMap),
      totalStudents: Object.keys(playersMap).length,
      weakGrammarTopics: Object.values(weakGrammarTopics).sort((a, b) => b.totalMistakes - a.totalMistakes),
      redAlerts,
      adminStats
    };
  }

  // --- Feedback Management ---
  const FEEDBACK_PREFIX = 'feedback:';
  let _lastFbSubmitTime = 0;

  async function saveFeedback(fb) {
    if (!fb || !fb.comment) return { ok: false, error: 'Empty feedback' };
    const now = Date.now();
    if (now - _lastFbSubmitTime < 15000) {
      return { ok: false, error: 'Vui lòng chờ ít nhất 15 giây trước khi gửi tiếp góp ý.' };
    }
    _lastFbSubmitTime = now;
    const id = Date.now() + '_' + Math.random().toString(36).slice(2, 7);
    const key = FEEDBACK_PREFIX + id;
    const payload = {
      id: id,
      target: fb.target || 'General',
      tag: fb.tag || 'Khác',
      comment: String(fb.comment || '').trim(),
      player: fb.player || 'Ẩn danh',
      createdAt: fb.createdAt || new Date().toISOString(),
      status: 'new'
    };

    // Luu vao LocalStorage du phong
    try {
      const localList = JSON.parse(localStorage.getItem('azubihub_feedbacks_local') || '[]');
      localList.unshift(payload);
      if (localList.length > 100) localList.pop();
      localStorage.setItem('azubihub_feedbacks_local', JSON.stringify(localList));
    } catch (_) {}

    try {
      await upsertConfig(key, payload);
      return { ok: true, id: id };
    } catch (err) {
      console.warn('saveFeedback to Supabase failed, kept locally:', err);
      return { ok: true, id: id, offline: true };
    }
  }

  async function listFeedbacks(limit) {
    try {
      const rows = await listConfig(FEEDBACK_PREFIX + '%', limit || 150);
      if (rows && rows.length > 0) {
        return rows.map(function(r) {
          const v = r.value || {};
          return {
            key: r.key,
            id: v.id || r.key.replace(FEEDBACK_PREFIX, ''),
            target: v.target || 'Chung',
            tag: v.tag || 'Khác',
            comment: v.comment || '',
            player: v.player || 'Ẩn danh',
            createdAt: v.createdAt || r.updated_at,
            status: v.status || 'new'
          };
        });
      }
    } catch (err) {
      console.warn('listFeedbacks error:', err);
    }
    // Fallback reading local storage
    try {
      return JSON.parse(localStorage.getItem('azubihub_feedbacks_local') || '[]');
    } catch (_) {
      return [];
    }
  }

  async function updateFeedbackStatus(key, status) {
    try {
      const existing = await getConfig(key);
      if (!existing || !existing.value) return false;
      const val = existing.value;
      val.status = status;
      await upsertConfig(key, val);
      return true;
    } catch (e) {
      console.warn('updateFeedbackStatus failed:', e);
      return false;
    }
  }

  async function deleteFeedback(key) {
    try {
      await deleteConfig(key);
      return true;
    } catch (e) {
      console.warn('deleteFeedback failed:', e);
      return false;
    }
  }

  /* ============================================================
     ACCOUNT AUTH (Username + Any Password & Google OAuth)
     ============================================================ */
  const ACCT_PREFIX = 'learn:acct:';
  const ACCT_LOCAL_KEY = 'azubi_account_v1';

  // Pure-JS SHA-256 (works on HTTPS, localhost, AND HTTP LAN on iPhone/iPad where crypto.subtle is unavailable)
  function sha256Hex(ascii) {
    const rightRotate = function (value, amount) { return (value >>> amount) | (value << (32 - amount)); };
    const mathPow = Math.pow;
    const maxWord = mathPow(2, 32);
    let result = '';
    const words = [];
    const asciiBitLength = ascii.length * 8;
    const hash = [];
    const k = [];
    let primeCounter = 0;
    const isComposite = {};
    for (let candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (let i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while ((ascii.length % 64) - 56) ascii += '\x00';
    for (let i = 0; i < ascii.length; i++) {
      const j = ascii.charCodeAt(i);
      words[i >> 2] |= j << (((3 - i) % 4) * 8);
    }
    words[words.length] = (asciiBitLength / maxWord) | 0;
    words[words.length] = asciiBitLength;
    for (let j = 0; j < words.length; ) {
      const w = words.slice(j, (j += 16));
      const oldHash = hash.slice(0);
      for (let i = 0; i < 64; i++) {
        const w15 = w[i - 15], w2 = w[i - 2];
        const a = hash[0], e = hash[4];
        const temp1 = hash[7] + (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
          (w[i] = i < 16 ? w[i] : (w[i - 16] + (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) | 0);
        const temp2 = (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash.unshift((temp1 + temp2) | 0);
        hash[4] = (hash[4] + temp1) | 0;
        hash.pop();
      }
      for (let i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (let i = 0; i < 8; i++) {
      for (let j = 3; j + 1; j--) {
        const b = (hash[i] >> (j * 8)) & 255;
        result += (b < 16 ? '0' : '') + b.toString(16);
      }
    }
    return result;
  }

  function hashPassword(username, password) {
    const salt = 'azubihub::v1::' + clean(String(username || '').toLowerCase());
    return sha256Hex(salt + '::' + String(password || ''));
  }

  function authGetAccount() {
    try {
      const raw = localStorage.getItem(ACCT_LOCAL_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function authSetLocalAccount(acct) {
    try {
      if (acct) localStorage.setItem(ACCT_LOCAL_KEY, JSON.stringify(acct));
      else localStorage.removeItem(ACCT_LOCAL_KEY);
    } catch (_) {}
  }

  function authLogout() {
    authSetLocalAccount(null);
    clearPlayer();
  }

  async function authCheckUsername(username) {
    const rawUser = String(username || '').trim();
    if (rawUser.length < 2) throw new Error('Benutzername muss mindestens 2 Zeichen lang sein.');
    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    const existingRow = await getConfig(key);
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
    if (existing && existing.disabled) {
      return {
        exists: true,
        hasPassword: !!existing.pwHash,
        disabled: true,
        username: existing.username || rawUser,
        displayName: existing.displayName || existing.username || rawUser,
        slug: slug
      };
    }
    if (existing && existing.pwHash) {
      return {
        exists: true,
        hasPassword: true,
        disabled: false,
        username: existing.username || rawUser,
        displayName: existing.displayName || existing.username || rawUser,
        slug: slug
      };
    }
    if (existing && existing.provider === 'google') {
      return {
        exists: true,
        hasPassword: false,
        isGoogleOnly: true,
        disabled: false,
        username: existing.username || rawUser,
        displayName: existing.displayName || existing.username || rawUser,
        slug: slug
      };
    }
    let legacyProfile = null;
    try { legacyProfile = await getPlayerProfile(rawUser); } catch (_) {}
    if (legacyProfile && legacyProfile.player) {
      return {
        exists: true,
        hasPassword: false,
        legacy: true,
        disabled: false,
        username: legacyProfile.player,
        displayName: legacyProfile.player,
        slug: slug
      };
    }
    return {
      exists: false,
      hasPassword: false,
      disabled: false,
      username: rawUser,
      displayName: rawUser,
      slug: slug
    };
  }

  async function authRegister(username, password) {
    const rawUser = String(username || '').trim();
    const rawPass = String(password || '');
    if (rawUser.length < 2) throw new Error('Benutzername muss mindestens 2 Zeichen lang sein.');
    if (rawPass.length < 1) throw new Error('Bitte ein Passwort eingeben.');

    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    const pwHash = hashPassword(slug, rawPass);

    let existingRow = null;
    try { existingRow = await getConfig(key); } catch (_) {}
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
    if (existing && existing.pwHash) {
      throw new Error('Dieser Benutzername existiert bereits — bitte zu „Anmelden“ wechseln.');
    }

    const acct = {
      username: rawUser,
      slug: slug,
      provider: 'password',
      pwHash: pwHash,
      avatar: '',
      email: '',
      createdAt: new Date().toISOString()
    };

    try { await upsertConfig(key, acct); } catch (_) {}
    authSetLocalAccount({ username: acct.username, slug: acct.slug, provider: 'password', avatar: '', email: '', createdAt: acct.createdAt });
    return await loginOrRegister(rawUser);
  }

  async function authLogin(username, password) {
    const rawUser = String(username || '').trim();
    const rawPass = String(password || '');
    if (rawUser.length < 2) throw new Error('Bitte Benutzernamen eingeben.');
    if (rawPass.length < 1) throw new Error('Bitte Passwort eingeben.');

    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    const pwHash = hashPassword(slug, rawPass);

    let existingRow = null;
    try { existingRow = await getConfig(key); } catch (_) {}
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;

    if (existing && existing.disabled) {
      throw new Error('Dieses Konto wurde vom Administrator gesperrt.');
    }

    if (existing && existing.pwHash) {
      if (existing.pwHash !== pwHash) {
        throw new Error('Passwort ist nicht korrekt — bitte prüfen.');
      }
      authSetLocalAccount({
        username: existing.username || rawUser,
        displayName: existing.displayName || existing.username || rawUser,
        slug: slug,
        provider: existing.provider || 'password',
        avatar: existing.avatar || '',
        email: existing.email || '',
        createdAt: existing.createdAt || new Date().toISOString()
      });
      return await loginOrRegister(existing.username || rawUser);
    }

    // Backwards-compatible: if this nickname existed before password auth, attach password seamlessly
    let legacyProfile = null;
    try { legacyProfile = await getPlayerProfile(rawUser); } catch (_) {}
    if (legacyProfile && legacyProfile.player) {
      const migrated = {
        username: legacyProfile.player,
        slug: slug,
        provider: 'password',
        pwHash: pwHash,
        avatar: '',
        email: '',
        createdAt: new Date().toISOString()
      };
      try { await upsertConfig(key, migrated); } catch (_) {}
      authSetLocalAccount({ username: migrated.username, slug: slug, provider: 'password', avatar: '', email: '', createdAt: migrated.createdAt });
      return await loginOrRegister(migrated.username);
    }

    throw new Error('Konto nicht gefunden — bitte zuerst „Konto erstellen“ wählen.');
  }

  async function authChangePassword(username, newPassword) {
    const rawUser = String(username || '').trim();
    const rawPass = String(newPassword || '');
    if (!rawUser || rawPass.length < 1) throw new Error('Bitte neues Passwort eingeben.');
    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    let existingRow = null;
    try { existingRow = await getConfig(key); } catch (_) {}
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
    const updated = Object.assign({
      username: rawUser,
      displayName: rawUser,
      slug: slug,
      provider: 'password',
      avatar: '',
      email: '',
      createdAt: new Date().toISOString()
    }, existing || {}, {
      pwHash: hashPassword(slug, rawPass),
      updatedAt: new Date().toISOString()
    });
    await upsertConfig(key, updated);
    return true;
  }

  async function authUpdateProfile(username, patch) {
    const rawUser = String(username || '').trim();
    if (!rawUser) throw new Error('Nicht angemeldet.');
    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    let existingRow = null;
    try { existingRow = await getConfig(key); } catch (_) {}
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
    const localCur = authGetAccount() || {};
    const merged = Object.assign({
      username: rawUser,
      displayName: localCur.displayName || rawUser,
      slug: slug,
      provider: localCur.provider || 'password',
      avatar: localCur.avatar || '',
      email: localCur.email || '',
      createdAt: localCur.createdAt || new Date().toISOString()
    }, existing || {}, patch || {}, {
      updatedAt: new Date().toISOString()
    });
    try { await upsertConfig(key, merged); } catch (_) {}
    authSetLocalAccount({
      username: merged.username,
      displayName: merged.displayName || merged.username,
      slug: merged.slug,
      provider: merged.provider,
      avatar: merged.avatar || '',
      email: merged.email || '',
      createdAt: merged.createdAt
    });
    return merged;
  }

  function authStartGoogle() {
    const redirectTo = encodeURIComponent(window.location.origin + window.location.pathname);
    window.location.href = SB_URL + '/auth/v1/authorize?provider=google&redirect_to=' + redirectTo;
  }

  async function authHandleGoogleCallback() {
    const hash = window.location.hash || '';
    const search = window.location.search || '';
    const hParams = new URLSearchParams(hash.replace(/^#/, ''));
    const sParams = new URLSearchParams(search.replace(/^\?/, ''));
    const oauthErr = hParams.get('error_description') || hParams.get('error') || sParams.get('error_description') || sParams.get('error');
    if (oauthErr) {
      try { history.replaceState(null, '', window.location.pathname + '#/'); } catch (_) {}
      return { error: String(oauthErr) };
    }
    if (!hash.includes('access_token=')) return null;
    const token = hParams.get('access_token');
    if (!token) return null;

    try {
      const res = await fetch(SB_URL + '/auth/v1/user', {
        headers: {
          apikey: SB_ANON,
          Authorization: 'Bearer ' + token
        }
      });
      if (!res.ok) return { error: 'Google-Anmeldung konnte nicht verifiziert werden.' };
      const user = await res.json();
      const meta = user.user_metadata || {};
      const displayName = (meta.full_name || meta.name || (user.email ? user.email.split('@')[0] : 'Azubi')).trim().slice(0, 32);
      const slug = clean(displayName.toLowerCase());
      const acctKey = ACCT_PREFIX + slug;
      let existingRow = null;
      try { existingRow = await getConfig(acctKey); } catch (_) {}
      const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
      if (existing && existing.disabled) {
        try { history.replaceState(null, '', window.location.pathname + '#/'); } catch (_) {}
        return { error: 'Dieses Konto wurde vom Administrator gesperrt.' };
      }
      const nowIso = new Date().toISOString();
      const acct = Object.assign({}, existing || {}, {
        username: (existing && existing.username) || displayName,
        displayName: (existing && existing.displayName) || displayName,
        slug: slug,
        provider: (existing && existing.pwHash) ? existing.provider : 'google',
        email: user.email || (existing && existing.email) || '',
        avatar: meta.avatar_url || meta.picture || (existing && existing.avatar) || '',
        googleId: user.id || (existing && existing.googleId) || '',
        createdAt: (existing && existing.createdAt) || nowIso,
        updatedAt: nowIso
      });
      try { await upsertConfig(acctKey, acct); } catch (_) {}
      authSetLocalAccount({
        username: acct.username,
        displayName: acct.displayName,
        slug: acct.slug,
        provider: acct.provider,
        email: acct.email,
        avatar: acct.avatar,
        createdAt: acct.createdAt
      });
      try { history.replaceState(null, '', window.location.pathname + '#/'); } catch (_) {}
      const loginRes = await loginOrRegister(acct.username);
      return { account: acct, loginRes: loginRes };
    } catch (e) {
      console.warn('Google OAuth callback error:', e);
      return { error: (e && e.message) || 'Google-Anmeldung fehlgeschlagen.' };
    }
  }

  async function authListAccounts() {
    const rows = await listConfig(ACCT_PREFIX + '%', 500);
    return (rows || []).map(function (r) {
      const v = (r && r.value) || {};
      return {
        key: r.key,
        username: v.username || v.slug || '',
        displayName: v.displayName || v.username || v.slug || '',
        slug: v.slug || clean(String(v.username || '').toLowerCase()),
        provider: v.provider || 'password',
        email: v.email || '',
        avatar: v.avatar || '',
        disabled: !!v.disabled,
        hasPassword: !!v.pwHash,
        createdAt: v.createdAt || r.updated_at || '',
        updatedAt: v.updatedAt || r.updated_at || ''
      };
    }).filter(function (a) { return !!a.username; });
  }

  async function authAdminCreateAccount(username, password, displayName) {
    const rawUser = String(username || '').trim().slice(0, 32);
    const rawPass = String(password || '');
    if (rawUser.length < 2) throw new Error('Benutzername muss mindestens 2 Zeichen lang sein.');
    if (rawPass.length < 1) throw new Error('Bitte ein Passwort eingeben.');
    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    const now = new Date().toISOString();
    const record = {
      username: rawUser,
      displayName: String(displayName || rawUser).trim().slice(0, 36) || rawUser,
      slug: slug,
      provider: 'password',
      pwHash: hashPassword(slug, rawPass),
      avatar: '',
      email: '',
      disabled: false,
      createdAt: now,
      updatedAt: now
    };
    await upsertConfig(key, record);
    // Ensure a player profile row exists too so user appears immediately in stats
    const pKey = playerKey(rawUser);
    let pRow = null;
    try { pRow = await getConfig(pKey); } catch (_) {}
    if (!pRow || !pRow.value) {
      try {
        await upsertConfig(pKey, {
          player: rawUser,
          created_at: now,
          last_seen: now,
          visits: 0,
          quiz_attempts: 0,
          total_duration_sec: 0,
          daily_duration_sec: 0,
          quizzes: {},
          themes: {},
          app: 'on-thi'
        });
      } catch (_) {}
    }
    return record;
  }

  async function authAdminSetDisabled(username, disabled) {
    const rawUser = String(username || '').trim();
    if (!rawUser) throw new Error('Benutzername fehlt.');
    const slug = clean(rawUser.toLowerCase());
    const key = ACCT_PREFIX + slug;
    let existingRow = null;
    try { existingRow = await getConfig(key); } catch (_) {}
    const existing = (existingRow && existingRow.value) ? existingRow.value : existingRow;
    const updated = Object.assign({
      username: rawUser,
      displayName: rawUser,
      slug: slug,
      provider: 'password',
      avatar: '',
      email: '',
      createdAt: new Date().toISOString()
    }, existing || {}, {
      disabled: !!disabled,
      updatedAt: new Date().toISOString()
    });
    await upsertConfig(key, updated);
    return updated;
  }

  /* ===== Cloud Sync for Berichtsheft & Saved Bookmarks per User ===== */
  async function syncSaveBerichtsheft(username, data) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug || !data) return false;
    try {
      await upsertConfig('learn:bh:' + slug, {
        player: username || getPlayer() || slug,
        updatedAt: new Date().toISOString(),
        data: data
      });
      return true;
    } catch (_) { return false; }
  }

  async function syncLoadBerichtsheft(username) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug) return null;
    try {
      const row = await getConfig('learn:bh:' + slug);
      return (row && row.value && row.value.data) ? row.value.data : null;
    } catch (_) { return null; }
  }

  async function syncSaveBookmarks(username, list) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug || !Array.isArray(list)) return false;
    try {
      await upsertConfig('learn:bm:' + slug, {
        player: username || getPlayer() || slug,
        updatedAt: new Date().toISOString(),
        list: list.slice(0, 120)
      });
      return true;
    } catch (_) { return false; }
  }

  async function syncLoadBookmarks(username) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug) return null;
    try {
      const row = await getConfig('learn:bm:' + slug);
      return (row && row.value && Array.isArray(row.value.list)) ? row.value.list : null;
    } catch (_) { return null; }
  }

  /* Lightweight Cloud Sync for AzubiNotes (iPad <-> MacBook <-> iPhone) */
  function stripHeavyNotesForCloud(rawState) {
    if (!rawState || typeof rawState !== 'object') return null;
    const years = Array.isArray(rawState.years) ? rawState.years : [];
    const books = (Array.isArray(rawState.notebooks) ? rawState.notebooks : []).slice(0, 40).map(function (b) {
      return {
        id: b.id,
        fachId: b.fachId,
        title: b.title,
        sourceHash: b.sourceHash || '',
        sourceTopic: b.sourceTopic || '',
        updatedAt: b.updatedAt || Date.now(),
        pages: (b.pages || []).slice(0, 30).map(function (pg) {
          const bg = (pg.bgImage && String(pg.bgImage).length <= 160000) ? pg.bgImage : null;
          const imgs = (pg.images || []).filter(function (im) { return im && im.src && String(im.src).length <= 120000; });
          return {
            id: pg.id,
            paper: pg.paper || 'lined',
            bgImage: bg,
            strokes: (pg.strokes || []).slice(0, 400),
            textBoxes: (pg.textBoxes || []).slice(0, 80),
            stickyNotes: (pg.stickyNotes || []).slice(0, 40),
            images: imgs.slice(0, 6)
          };
        })
      };
    });
    return { years: years, notebooks: books };
  }

  async function syncSaveNotes(username, stateObj) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug || !stateObj) return false;
    try {
      const compact = stripHeavyNotesForCloud(stateObj);
      if (!compact) return false;
      await upsertConfig('learn:notes:' + slug, {
        player: username || getPlayer() || slug,
        updatedAt: new Date().toISOString(),
        data: compact
      });
      return true;
    } catch (_) { return false; }
  }

  async function syncLoadNotes(username) {
    const slug = clean(String(username || getPlayer() || '').toLowerCase());
    if (!slug) return null;
    try {
      const row = await getConfig('learn:notes:' + slug);
      return (row && row.value && row.value.data) ? row.value.data : null;
    } catch (_) { return null; }
  }

  /* ===== Admin User Notes & Targeted Reminders ===== */
  function normAdminSlug(s) {
    return String(s || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_');
  }

  async function getAdminUserNotes() {
    try {
      const row = await getConfig(ADMIN_NOTES_KEY);
      return (row && row.value && typeof row.value === 'object') ? row.value : {};
    } catch (_) {
      return {};
    }
  }

  async function saveAdminUserNote(username, patch) {
    const slug = normAdminSlug(username);
    if (!slug) throw new Error('Ungültiger Benutzername');
    const cur = await getAdminUserNotes();
    const note = String((patch && patch.note) || '').trim().slice(0, 240);
    const tag = String((patch && patch.tag) || '').trim().slice(0, 40);
    if (!note && !tag) {
      delete cur[slug];
    } else {
      cur[slug] = { note: note, tag: tag, updatedAt: new Date().toISOString() };
    }
    await upsertConfig(ADMIN_NOTES_KEY, cur);
    return cur;
  }

  async function getAdminReminders() {
    try {
      const row = await getConfig(ADMIN_REMINDERS_KEY);
      const arr = (row && row.value && Array.isArray(row.value.items)) ? row.value.items : [];
      return arr.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    } catch (_) {
      return [];
    }
  }

  async function sendAdminReminder(targets, message) {
    const msg = String(message || '').trim().slice(0, 320);
    if (!msg) throw new Error('Nachricht darf nicht leer sein');
    const rawTargets = Array.isArray(targets) ? targets : [targets];
    const cleanTargets = Array.from(new Set(rawTargets.map((t) => (t === 'all' ? 'all' : normAdminSlug(t))).filter(Boolean)));
    if (!cleanTargets.length) throw new Error('Mindestens ein Empfänger erforderlich');
    const cur = await getAdminReminders();
    const item = {
      id: 'rem_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      targets: cleanTargets,
      message: msg,
      createdAt: new Date().toISOString(),
      readBy: {},
    };
    const next = [item].concat(cur).slice(0, 40);
    await upsertConfig(ADMIN_REMINDERS_KEY, { items: next, updatedAt: item.createdAt });
    return item;
  }

  async function dismissAdminReminder(reminderId, username) {
    const slug = normAdminSlug(username || getPlayer());
    if (!reminderId || !slug) return false;
    const cur = await getAdminReminders();
    let changed = false;
    cur.forEach((r) => {
      if (r && r.id === reminderId) {
        r.readBy = (r.readBy && typeof r.readBy === 'object') ? r.readBy : {};
        if (!r.readBy[slug]) {
          r.readBy[slug] = new Date().toISOString();
          changed = true;
        }
      }
    });
    if (changed) {
      await upsertConfig(ADMIN_REMINDERS_KEY, { items: cur, updatedAt: new Date().toISOString() });
    }
    return changed;
  }

  async function deleteAdminReminder(reminderId) {
    if (!reminderId) return false;
    const cur = await getAdminReminders();
    const next = cur.filter((r) => r && r.id !== reminderId);
    await upsertConfig(ADMIN_REMINDERS_KEY, { items: next, updatedAt: new Date().toISOString() });
    return true;
  }

  async function checkAndShowReminders() {
    if (isAdminPage() || typeof document === 'undefined') return;
    const p = getPlayer();
    if (!p) return;
    const mySlug = normAdminSlug(p);
    if (!mySlug) return;
    try {
      const list = await getAdminReminders();
      const unread = list.find((r) => {
        if (!r || !r.id || !r.message) return false;
        const t = Array.isArray(r.targets) ? r.targets : [];
        const match = t.includes('all') || t.includes(mySlug);
        if (!match) return false;
        return !(r.readBy && r.readBy[mySlug]);
      });
      if (!unread || document.getElementById('azubiReminderBar')) return;
      const bar = document.createElement('div');
      bar.id = 'azubiReminderBar';
      bar.setAttribute('role', 'status');
      bar.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:10090;max-width:min(520px,92vw);width:max-content;display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:14px;background:var(--surface,#1e242b);color:var(--ink,#f6f3ec);border:1.5px solid rgba(0,122,255,0.45);box-shadow:0 14px 36px rgba(0,0,0,0.22);font-family:inherit;font-size:13.5px;line-height:1.4;';
      const darkBg = (document.documentElement.getAttribute('data-theme') === 'dark');
      if (!darkBg) {
        bar.style.background = '#1e242b';
        bar.style.color = '#f6f3ec';
      }
      const ico = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;color:#60a5fa"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>';
      const msgDiv = document.createElement('div');
      msgDiv.style.cssText = 'flex:1;min-width:0;';
      msgDiv.innerHTML = '<div style="font-size:10.5px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#93c5fd;margin-bottom:2px">Erinnerung · Nhắc học</div>';
      const txt = document.createElement('div');
      txt.textContent = unread.message;
      msgDiv.appendChild(txt);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = 'OK';
      btn.style.cssText = 'flex-shrink:0;padding:6px 13px;border-radius:9px;border:none;background:#007aff;color:#fff;font-weight:700;font-size:12.5px;cursor:pointer;font-family:inherit;';
      btn.addEventListener('click', () => {
        bar.remove();
        dismissAdminReminder(unread.id, p).catch(() => {});
      });
      bar.innerHTML = ico;
      bar.appendChild(msgDiv);
      bar.appendChild(btn);
      document.body.appendChild(bar);
    } catch (_) {}
  }

  global.LearnDB = {
    url: SB_URL,
    getAdminUserNotes,
    saveAdminUserNote,
    getAdminReminders,
    sendAdminReminder,
    dismissAdminReminder,
    deleteAdminReminder,
    syncSaveBerichtsheft,
    syncLoadBerichtsheft,
    syncSaveBookmarks,
    syncLoadBookmarks,
    syncSaveNotes,
    syncLoadNotes,
    authCheckUsername,
    authRegister,
    authLogin,
    authChangePassword,
    authUpdateProfile,
    authGetAccount,
    authSetLocalAccount,
    authLogout,
    authStartGoogle,
    authHandleGoogleCallback,
    authListAccounts,
    authAdminCreateAccount,
    authAdminSetDisabled,
    getConfig,
    upsertConfig,
    listConfig,
    getPlayer,
    setPlayer,
    clearPlayer,
    saveQuizScore,
    markThemeProgress,
    flushScoreQueue,
    getQueueOverflow,
    clearQueueOverflow,
    loadLeaderboard,
    loadPlayerHistory,
    getPlayerProfile,
    loginOrRegister,
    getAdminStats,
    getAdminGoal,
    setAdminGoal,
    checkAdminPassword,
    ping,
    heartbeat,
    endVisit,
    formatDuration,
    getActiveVisitDurationSec,
    getActiveVisitKey,
    getActiveVisitStartedAt,
    berlinDay,
    bindVisitLifecycle,
    resumeVisitTracking,
    ensureVisitTracking,
    // deutsch discipline & tracking
    getDisciplineSettings,
    saveDisciplineSettings,
    saveVocabDrillProgress,
    getVocabDrillData,
    saveGrammarMastery,
    getGrammarMasteryData,
    getDeutschAdminStats,
    // challenge
    createChallengeRoom,
    joinChallengeRoom,
    getChallengeRoom,
    saveChallengeRoom,
    setChallengeReady,
    updateChallengeSettings,
    startChallengeRoom,
    goLiveChallenge,
    submitChallengeAnswer,
    advanceChallengeQuestion,
    finishChallengeRoom,
    saveChallengeResult,
    subscribeChallengeRoom,
    // arena (freitext exam arena)
    createArenaRoom,
    joinArenaRoom,
    getArenaRoom,
    saveArenaRoom,
    startArenaRoom,
    updateArenaProgress,
    submitArenaAnswer,
    subscribeArenaRoom,
    // chat
    chatEnsureDefaults,
    chatListRooms,
    chatCreateRoom,
    chatGetRoom,
    chatTouchPresence,
    chatSendMessage,
    chatListMessages,
    chatDeleteMessage,
    chatClearAll,
    chatPurgeNonDefault,
    subscribeChatRoom,
    // feedback
    saveFeedback,
    listFeedbacks,
    updateFeedbackStatus,
    deleteFeedback,
  };

  // Auto-start / auto-resume visit tracking on all learning pages (skip admin.html)
  if (typeof document !== 'undefined' && typeof global.addEventListener === 'function') {
    const bootTracking = () => {
      if (isAdminPage()) return;
      const p = String((global.location && global.location.pathname) || '').toLowerCase();
      const isHome = p === '/' || p.endsWith('/index.html') && !p.includes('/lid/') && !p.includes('/fuererschein/') && !p.includes('/furerschein/') && !p.includes('/deutsch');
      if (isHome) {
        setTimeout(() => {
          if (!_activeVisit && getPlayer()) ensureVisitTracking();
        }, 1200);
      } else if (getPlayer()) {
        ensureVisitTracking();
      }
      setTimeout(() => { checkAndShowReminders(); }, 1800);
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bootTracking, { once: true });
    } else {
      bootTracking();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
