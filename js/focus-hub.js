/* ==========================================================================
   AzubiHub · Smart Focus Hub (Dynamic Focus Pill + Pomodoro + 6 Lo-Fi Café MP3s)
   Real HTML5 <audio> playback (works on iPhone Safari even on Silent switch!)
   ========================================================================== */
(function (w) {
  'use strict';

  const STORE_GOAL = 'azubi_focus_goal_min';
  const STORE_TRACK = 'azubi_focus_track';
  const STORE_VOL = 'azubi_focus_vol';
  const STORE_LINK = 'azubi_focus_link_music';

  const SVG = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/></svg>',
    reset: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    vol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>',
    coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 19v2M12 17v4M16 19v2"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    disc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/></svg>',
    piano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="8" y1="4" x2="8" y2="14"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="16" y1="4" x2="16" y2="14"/></svg>',
    headphones: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z"/><path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3Z"/></svg>'
  };

  const TRACKS = [
    { id: 'stuttgart-cafe', title: 'Stuttgart Morning Café', sub: 'Warme Rhodes-Akkorde · 76 BPM',        src: './audio/focus/01-stuttgart-cafe.mp3', icon: 'coffee'     },
    { id: 'rainy-lofi',     title: 'Rainy Window Lo-Fi',     sub: 'Sanfter Café-Regen & Piano · 72 BPM',  src: './audio/focus/02-rainy-lofi.mp3',     icon: 'rain'       },
    { id: 'midnight-jazz',  title: 'Midnight Library Jazz',  sub: 'Ruhiger Lo-Fi Jazz · 80 BPM',          src: './audio/focus/03-midnight-jazz.mp3',  icon: 'moon'       },
    { id: 'espresso-beats', title: 'Warm Espresso Beats',    sub: 'Akustik-Gitarre & Chill Beat · 84 BPM',src: './audio/focus/04-espresso-beats.mp3', icon: 'disc'       },
    { id: 'soft-piano',     title: 'Soft Piano Focus',       sub: 'Solo Felt-Piano ohne Drums · 68 BPM',  src: './audio/focus/05-soft-piano.mp3',     icon: 'piano'      },
    { id: 'evening-groove', title: 'Evening Study Groove',   sub: 'Warme Abend-Beats · 78 BPM',           src: './audio/focus/06-evening-groove.mp3', icon: 'headphones' }
  ];

  const PRESETS = [
    { min: 15, label: '15m Sprint' },
    { min: 25, label: '25m Fokus'  },
    { min: 50, label: '50m Deep'   },
    { min: 5,  label: '5m Pause'   }
  ];

  /* ========================================================================
     HTML5 <audio> Lo-Fi Café Player (iPhone Safari & Lock-Screen Ready)
     ======================================================================== */
  const FocusAudio = (function () {
    let audioEl = null;
    let chimeEl = null;
    let playing = false;
    let trackIdx = 0;
    let volume = 0.72;
    let onStateChange = null;

    try {
      const savedIdx = parseInt(localStorage.getItem(STORE_TRACK), 10);
      if (!isNaN(savedIdx) && savedIdx >= 0 && savedIdx < TRACKS.length) trackIdx = savedIdx;
      const savedVol = parseFloat(localStorage.getItem(STORE_VOL));
      if (!isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) volume = savedVol;
    } catch (_) {}

    function ensureAudioEl() {
      if (audioEl) return audioEl;
      audioEl = document.createElement('audio');
      audioEl.id = 'focusAudioEl';
      audioEl.loop = true;
      audioEl.preload = 'auto';
      audioEl.setAttribute('playsinline', '');
      audioEl.setAttribute('webkit-playsinline', '');
      audioEl.volume = volume;
      audioEl.src = TRACKS[trackIdx].src;
      audioEl.style.display = 'none';
      document.body.appendChild(audioEl);

      audioEl.addEventListener('play', function () {
        playing = true;
        updateMediaSession();
        if (onStateChange) onStateChange();
      });
      audioEl.addEventListener('pause', function () {
        playing = false;
        updateMediaSession();
        if (onStateChange) onStateChange();
      });
      audioEl.addEventListener('error', function () {
        playing = false;
        if (onStateChange) onStateChange();
      });

      chimeEl = document.createElement('audio');
      chimeEl.preload = 'none';
      chimeEl.setAttribute('playsinline', '');
      chimeEl.src = './audio/focus/chime.mp3';
      chimeEl.style.display = 'none';
      document.body.appendChild(chimeEl);

      bindMediaSession();
      return audioEl;
    }

    function bindMediaSession() {
      if (!('mediaSession' in navigator)) return;
      try {
        navigator.mediaSession.setActionHandler('play', function () { start(); });
        navigator.mediaSession.setActionHandler('pause', function () { stop(); });
        navigator.mediaSession.setActionHandler('previoustrack', function () { select(trackIdx - 1, true); });
        navigator.mediaSession.setActionHandler('nexttrack', function () { select(trackIdx + 1, true); });
      } catch (_) {}
    }

    function updateMediaSession() {
      if (!('mediaSession' in navigator)) return;
      try {
        const t = TRACKS[trackIdx];
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title,
          artist: 'AzubiHub · Lo-Fi Café',
          album: t.sub
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch (_) {}
    }

    function start() {
      const el = ensureAudioEl();
      const targetSrc = TRACKS[trackIdx].src;
      if (el.getAttribute('data-track-id') !== TRACKS[trackIdx].id) {
        el.src = targetSrc;
        el.setAttribute('data-track-id', TRACKS[trackIdx].id);
        el.load();
      }
      el.volume = volume;
      // Call play() synchronously inside user gesture for iOS Safari reliability
      const p = el.play();
      if (p && typeof p.then === 'function') {
        p.then(function () {
          playing = true;
          updateMediaSession();
          if (onStateChange) onStateChange();
        }).catch(function () {
          playing = false;
          if (onStateChange) onStateChange();
        });
      } else {
        playing = true;
        updateMediaSession();
        if (onStateChange) onStateChange();
      }
    }

    function stop() {
      playing = false;
      if (audioEl) {
        try { audioEl.pause(); } catch (_) {}
      }
      updateMediaSession();
      if (onStateChange) onStateChange();
    }

    function toggle() {
      if (playing || (audioEl && !audioEl.paused)) {
        stop();
        return false;
      }
      start();
      return true;
    }

    function select(index, autoPlay) {
      trackIdx = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
      try { localStorage.setItem(STORE_TRACK, String(trackIdx)); } catch (_) {}
      if (autoPlay || playing) {
        start();
      } else if (audioEl) {
        audioEl.src = TRACKS[trackIdx].src;
        audioEl.setAttribute('data-track-id', TRACKS[trackIdx].id);
      }
      if (onStateChange) onStateChange();
    }

    function setVolume(v) {
      volume = Math.min(1, Math.max(0, Number(v)));
      try { localStorage.setItem(STORE_VOL, String(volume)); } catch (_) {}
      if (audioEl) audioEl.volume = volume;
    }

    function playChime() {
      ensureAudioEl();
      if (!chimeEl) return;
      try {
        chimeEl.currentTime = 0;
        chimeEl.volume = Math.min(1, Math.max(0.45, volume));
        chimeEl.play().catch(function () {});
      } catch (_) {}
    }

    return {
      isPlaying: function () { return playing; },
      getIndex: function () { return trackIdx; },
      getTrack: function () { return TRACKS[trackIdx]; },
      getVolume: function () { return volume; },
      setListener: function (fn) { onStateChange = fn; },
      start: start,
      stop: stop,
      toggle: toggle,
      select: select,
      next: function () { select(trackIdx + 1, true); },
      prev: function () { select(trackIdx - 1, true); },
      setVolume: setVolume,
      playChime: playChime
    };
  })();

  /* ========================================================================
     Smart Focus Bubble & Hub UI Controller (Preserves LearnDB time tracking!)
     ======================================================================== */
  let _goalMin = 60;
  try {
    const g = parseInt(localStorage.getItem(STORE_GOAL), 10);
    if (g === 30 || g === 60 || g === 90) _goalMin = g;
  } catch (_) {}

  let _linkMusic = true;
  try {
    const lm = localStorage.getItem(STORE_LINK);
    if (lm === '0') _linkMusic = false;
  } catch (_) {}

  let _tbTimer = null;
  let _tbElapsed = 0;
  let _tbNotified = false;
  let _tbLastTickMs = 0;
  let _tbPlayer = '';
  let _tbSyncedServer = false;
  let _tbInitialized = false;

  let _pomoPresetMin = 25;
  let _pomoTotalSec = 25 * 60;
  let _pomoRemainSec = 25 * 60;
  let _pomoRunning = false;
  let _pomoLastTick = 0;

  let _panelOpen = false;
  let _dragActive = false;
  let _dragMoved = false;
  let _dragStartX = 0;
  let _dragStartY = 0;
  let _dragOrigRect = null;

  const RING_CIRC = 87.96;

  function localDay(d) {
    if (w.LearnDB && w.LearnDB.berlinDay) return w.LearnDB.berlinDay(d);
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  function currentPlayerKey() {
    try {
      const p = (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) || '';
      return String(p).trim().toLowerCase();
    } catch (_) { return ''; }
  }

  function tbRolloverIfNewDayOrPlayer() {
    const today = localDay();
    const curPlayer = currentPlayerKey();
    const savedDay = localStorage.getItem('tb_today_date');
    const savedPlayer = localStorage.getItem('tb_player') || '';
    const healedV2 = localStorage.getItem('tb_v2_fixed') === '1';

    if (savedDay !== today || (curPlayer && savedPlayer !== curPlayer) || !healedV2) {
      try {
        localStorage.setItem('tb_today_date', today);
        if (curPlayer) localStorage.setItem('tb_player', curPlayer);
        localStorage.setItem('tb_today_sec', '0');
        localStorage.setItem('tb_v2_fixed', '1');
      } catch (_) {}
      _tbElapsed = 0;
      _tbPlayer = curPlayer;
      _tbSyncedServer = false;
      _tbNotified = localStorage.getItem('tb_done_' + today + '_' + curPlayer) === '1';
      const el = document.getElementById('timerBubble');
      if (el) el.classList.toggle('complete', _tbNotified);
      syncDailyFromServer();
    } else if (_tbPlayer !== curPlayer) {
      _tbPlayer = curPlayer;
    }
  }

  function syncDailyFromServer() {
    if (_tbSyncedServer) return;
    if (!w.LearnDB || !w.LearnDB.loadPlayerHistory || !w.LearnDB.getPlayer) return;
    const player = w.LearnDB.getPlayer();
    if (!player) return;
    _tbSyncedServer = true;
    const today = localDay();
    w.LearnDB.loadPlayerHistory(player).then(function (data) {
      const prof = data && data.profile;
      if (!prof || prof.last_day !== today) return;
      const srvSec = Math.max(0, Math.round(Number(prof.daily_duration_sec) || 0));
      // Sanity cap: ignore impossible > 16h daily values; use max of honest local vs server
      if (srvSec > 0 && srvSec < 57600 && srvSec > _tbElapsed) {
        _tbElapsed = srvSec;
        try { localStorage.setItem('tb_today_sec', String(_tbElapsed)); } catch (_) {}
        renderAll();
      }
    }).catch(function () {});
  }

  function fmtStudy(s) {
    s = Math.max(0, Math.round(s));
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60);
    const r = s % 60;
    if (h > 0) return h + 'h ' + String(m).padStart(2, '0') + 'm';
    if (m > 0) return m + 'm ' + String(r).padStart(2, '0') + 's';
    return r + 's';
  }

  function fmtClock(s) {
    s = Math.max(0, Math.round(s));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function clampBubblePosition(el) {
    if (!el || el.style.left === '' || el.style.left === 'auto') return;
    const rect = el.getBoundingClientRect();
    const maxL = Math.max(8, window.innerWidth - (rect.width || 110) - 10);
    const maxT = Math.max(8, window.innerHeight - (rect.height || 50) - 88);
    const curL = parseFloat(el.style.left);
    const curT = parseFloat(el.style.top);
    if (!isNaN(curL)) el.style.left = Math.min(maxL, Math.max(8, curL)) + 'px';
    if (!isNaN(curT)) el.style.top = Math.min(maxT, Math.max(12, curT)) + 'px';
  }

  function notifyUser(msg) {
    if (typeof w.showToast === 'function') w.showToast(msg, 'ok', 4500);
    else if (typeof w.toast === 'function') w.toast(msg, 'ok');
  }

  function ensureHubUI() {
    if (document.getElementById('focusHubPanel')) return;

    const scrim = document.createElement('div');
    scrim.id = 'focusHubScrim';
    scrim.className = 'fh-scrim';
    scrim.addEventListener('click', closePanel);
    document.body.appendChild(scrim);

    const panel = document.createElement('div');
    panel.id = 'focusHubPanel';
    panel.className = 'fh-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Fokus-Hub');

    const presetBtns = PRESETS.map(function (p) {
      return '<button type="button" class="fh-preset' + (p.min === _pomoPresetMin ? ' is-active' : '') + '" data-min="' + p.min + '">' + p.label + '</button>';
    }).join('');

    const trackItems = TRACKS.map(function (t, i) {
      return '<button type="button" class="fh-track" data-track="' + i + '">' +
        '<span class="fh-track__ic">' + SVG[t.icon] + '</span>' +
        '<span class="fh-track__meta"><b>' + t.title + '</b><small>' + t.sub + '</small></span>' +
        '<span class="fh-track__eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
        '</button>';
    }).join('');

    panel.innerHTML =
      '<div class="fh-head">' +
        '<div class="fh-head__title">' + SVG.clock + '<span>Fokus-Hub</span></div>' +
        '<button type="button" class="fh-goal-chip" id="fhGoalChip" title="Tagesziel ändern">Heute: 0m / ' + _goalMin + 'm</button>' +
        '<button type="button" class="fh-close" id="fhClose" aria-label="Schließen">' + SVG.close + '</button>' +
      '</div>' +

      '<div class="fh-section fh-timer-box">' +
        '<div class="fh-timer-top">' +
          '<div class="fh-clock" id="fhClock">25:00</div>' +
          '<div class="fh-timer-btns">' +
            '<button type="button" class="fh-btn-primary" id="fhPomoToggle">' + SVG.play + '<span>Starten</span></button>' +
            '<button type="button" class="fh-btn-icon" id="fhPomoReset" title="Zurücksetzen" aria-label="Zurücksetzen">' + SVG.reset + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="fh-bar"><span id="fhPomoBar"></span></div>' +
        '<div class="fh-presets" id="fhPresets">' + presetBtns + '</div>' +
        '<label class="fh-link-row">' +
          '<input type="checkbox" id="fhLinkMusic"' + (_linkMusic ? ' checked' : '') + '>' +
          '<span>Lo-Fi Café automatisch mit Timer starten/stoppen</span>' +
        '</label>' +
      '</div>' +

      '<div class="fh-section fh-music-box">' +
        '<div class="fh-music-head">' +
          '<span class="fh-music-lbl">' + SVG.coffee + '<span>Lo-Fi Café · 6 Instrumentals</span></span>' +
          '<div class="fh-controls">' +
            '<button type="button" class="fh-btn-icon" id="fhPrev" aria-label="Vorheriger Titel">' + SVG.prev + '</button>' +
            '<button type="button" class="fh-btn-play" id="fhPlay" aria-label="Abspielen oder Pause">' + SVG.play + '</button>' +
            '<button type="button" class="fh-btn-icon" id="fhNext" aria-label="Nächster Titel">' + SVG.next + '</button>' +
          '</div>' +
        '</div>' +
        '<div class="fh-vol-row">' +
          SVG.vol +
          '<input type="range" id="fhVol" min="0" max="100" value="' + Math.round(FocusAudio.getVolume() * 100) + '" aria-label="Lautstärke">' +
          '<span id="fhVolPct">' + Math.round(FocusAudio.getVolume() * 100) + '%</span>' +
        '</div>' +
        '<div class="fh-playlist" id="fhPlaylist">' + trackItems + '</div>' +
      '</div>';

    document.body.appendChild(panel);

    panel.querySelector('#fhClose').addEventListener('click', closePanel);

    panel.querySelector('#fhGoalChip').addEventListener('click', function () {
      _goalMin = _goalMin === 30 ? 60 : (_goalMin === 60 ? 90 : 30);
      try { localStorage.setItem(STORE_GOAL, String(_goalMin)); } catch (_) {}
      renderAll();
    });

    panel.querySelector('#fhPomoToggle').addEventListener('click', togglePomodoro);

    panel.querySelector('#fhPomoReset').addEventListener('click', function () {
      _pomoRunning = false;
      _pomoRemainSec = _pomoTotalSec;
      renderAll();
    });

    panel.querySelectorAll('#fhPresets .fh-preset').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const m = parseInt(btn.getAttribute('data-min'), 10) || 25;
        _pomoPresetMin = m;
        _pomoTotalSec = m * 60;
        _pomoRemainSec = m * 60;
        _pomoRunning = false;
        renderAll();
      });
    });

    panel.querySelector('#fhLinkMusic').addEventListener('change', function (e) {
      _linkMusic = !!e.target.checked;
      try { localStorage.setItem(STORE_LINK, _linkMusic ? '1' : '0'); } catch (_) {}
    });

    panel.querySelector('#fhPlay').addEventListener('click', function () {
      FocusAudio.toggle();
      renderAll();
    });

    panel.querySelector('#fhPrev').addEventListener('click', function () {
      FocusAudio.prev();
      renderAll();
    });

    panel.querySelector('#fhNext').addEventListener('click', function () {
      FocusAudio.next();
      renderAll();
    });

    panel.querySelector('#fhVol').addEventListener('input', function (e) {
      const pct = parseInt(e.target.value, 10) || 0;
      FocusAudio.setVolume(pct / 100);
      const lbl = document.getElementById('fhVolPct');
      if (lbl) lbl.textContent = pct + '%';
    });

    panel.querySelectorAll('#fhPlaylist .fh-track').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const idx = parseInt(btn.getAttribute('data-track'), 10);
        if (idx === FocusAudio.getIndex() && FocusAudio.isPlaying()) {
          FocusAudio.stop();
        } else {
          FocusAudio.select(idx, true);
        }
        renderAll();
      });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && _panelOpen) closePanel();
    });
  }

  function openPanel() {
    ensureHubUI();
    _panelOpen = true;
    document.getElementById('focusHubPanel').classList.add('is-open');
    document.getElementById('focusHubScrim').classList.add('is-open');
    renderAll();
  }

  function closePanel() {
    _panelOpen = false;
    const p = document.getElementById('focusHubPanel');
    const s = document.getElementById('focusHubScrim');
    if (p) p.classList.remove('is-open');
    if (s) s.classList.remove('is-open');
  }

  function togglePanel() {
    if (_panelOpen) closePanel(); else openPanel();
  }

  function togglePomodoro() {
    if (_pomoRunning) {
      _pomoRunning = false;
      if (_linkMusic && FocusAudio.isPlaying()) FocusAudio.stop();
    } else {
      if (_pomoRemainSec <= 0) _pomoRemainSec = _pomoTotalSec;
      _pomoRunning = true;
      _pomoLastTick = Date.now();
      if (_linkMusic && !FocusAudio.isPlaying()) FocusAudio.start();
    }
    renderAll();
  }

  function renderAll() {
    const bubble = document.getElementById('timerBubble');
    const timeEl = document.getElementById('tbTime');
    const subEl = document.getElementById('tbSub');
    const ringEl = document.getElementById('tbRingFill');
    const quickAudio = document.getElementById('tbQuickAudio');
    const isPlaying = FocusAudio.isPlaying();
    const goalSec = _goalMin * 60;

    if (bubble && timeEl) {
      bubble.classList.toggle('is-pomo', _pomoRunning);
      bubble.classList.toggle('is-playing', isPlaying);
      let pct = 0;
      if (_pomoRunning) {
        timeEl.textContent = fmtClock(_pomoRemainSec);
        pct = _pomoTotalSec > 0 ? Math.min(100, ((_pomoTotalSec - _pomoRemainSec) / _pomoTotalSec) * 100) : 0;
        if (subEl) subEl.textContent = _pomoPresetMin === 5 ? 'PAUSE' : 'FOKUS';
      } else {
        const s = Math.max(0, Math.round(_tbElapsed));
        timeEl.textContent = fmtStudy(s);
        pct = Math.min(100, (s / goalSec) * 100);
        if (subEl) subEl.textContent = pct >= 100 ? 'ZIEL OK' : 'HEUTE';
      }
      if (ringEl) {
        ringEl.style.strokeDashoffset = String((RING_CIRC * (1 - pct / 100)).toFixed(2));
      }
      if (quickAudio) {
        quickAudio.classList.toggle('is-playing', isPlaying);
        quickAudio.setAttribute('aria-pressed', String(isPlaying));
        quickAudio.title = isPlaying ? ('Pause: ' + FocusAudio.getTrack().title) : 'Lo-Fi Café starten';
      }
    }

    const panel = document.getElementById('focusHubPanel');
    if (!panel) return;

    const goalChip = document.getElementById('fhGoalChip');
    if (goalChip) {
      const doneMin = Math.floor(Math.max(0, _tbElapsed) / 60);
      goalChip.textContent = 'Heute: ' + doneMin + 'm / ' + _goalMin + 'm';
    }

    const clockEl = document.getElementById('fhClock');
    if (clockEl) clockEl.textContent = fmtClock(_pomoRemainSec);

    const barEl = document.getElementById('fhPomoBar');
    if (barEl) {
      const pct = _pomoTotalSec > 0 ? Math.min(100, ((_pomoTotalSec - _pomoRemainSec) / _pomoTotalSec) * 100) : 0;
      barEl.style.width = pct + '%';
    }

    const pomoBtn = document.getElementById('fhPomoToggle');
    if (pomoBtn) {
      pomoBtn.innerHTML = (_pomoRunning ? SVG.pause : SVG.play) + '<span>' + (_pomoRunning ? 'Pause' : 'Starten') + '</span>';
    }

    panel.querySelectorAll('#fhPresets .fh-preset').forEach(function (b) {
      b.classList.toggle('is-active', parseInt(b.getAttribute('data-min'), 10) === _pomoPresetMin);
    });

    const playBtn = document.getElementById('fhPlay');
    if (playBtn) {
      playBtn.innerHTML = isPlaying ? SVG.pause : SVG.play;
      playBtn.classList.toggle('is-playing', isPlaying);
    }

    const curIdx = FocusAudio.getIndex();
    panel.querySelectorAll('#fhPlaylist .fh-track').forEach(function (btn) {
      const idx = parseInt(btn.getAttribute('data-track'), 10);
      btn.classList.toggle('is-selected', idx === curIdx);
      btn.classList.toggle('is-playing', idx === curIdx && isPlaying);
    });
  }

  function tbTick() {
    tbRolloverIfNewDayOrPlayer();

    const now = Date.now();
    // Advance strictly by real active visible seconds (clamped <= 2s so sleep/wake NEVER inflates!)
    if (document.visibilityState === 'visible') {
      if (_tbLastTickMs > 0) {
        const dt = Math.round((now - _tbLastTickMs) / 1000);
        if (dt >= 1 && dt <= 2) {
          _tbElapsed += dt;
          try { localStorage.setItem('tb_today_sec', String(Math.round(_tbElapsed))); } catch (_) {}
        }
      }
      _tbLastTickMs = now;
    } else {
      _tbLastTickMs = 0;
    }

    const goalSec = _goalMin * 60;
    if (_tbElapsed >= goalSec && !_tbNotified) {
      _tbNotified = true;
      try { localStorage.setItem('tb_done_' + localDay() + '_' + currentPlayerKey(), '1'); } catch (_) {}
      const el = document.getElementById('timerBubble');
      if (el) el.classList.add('complete');
      notifyUser('Tagesziel erreicht! Du hast heute ' + _goalMin + ' Minuten gelernt.');
    }

    if (_pomoRunning) {
      const delta = Math.max(1, Math.min(3, Math.round((now - _pomoLastTick) / 1000)));
      _pomoLastTick = now;
      _pomoRemainSec = Math.max(0, _pomoRemainSec - delta);
      if (_pomoRemainSec <= 0) {
        _pomoRunning = false;
        if (_linkMusic && FocusAudio.isPlaying()) FocusAudio.stop();
        FocusAudio.playChime();
        notifyUser(_pomoPresetMin === 5
          ? 'Pause beendet – bereit für die nächste Fokus-Runde!'
          : 'Fokus-Session (' + _pomoPresetMin + ' Min) geschafft! Kurze Pause empfohlen.');
      }
    }

    renderAll();
  }

  function initBubble() {
    if (_tbInitialized) return;
    const el = document.getElementById('timerBubble');
    if (!el) return;
    _tbInitialized = true;

    FocusAudio.setListener(renderAll);

    el.className = 'timer-bubble collapsed fh-bubble';
    el.innerHTML =
      '<div class="tb-body" id="tbBody">' +
        '<span class="tb-ring" aria-hidden="true">' +
          '<svg class="tb-ring-svg" viewBox="0 0 34 34">' +
            '<circle class="tb-ring-bg" cx="17" cy="17" r="14"/>' +
            '<circle class="tb-ring-fill" id="tbRingFill" cx="17" cy="17" r="14" stroke-dasharray="87.96" stroke-dashoffset="87.96"/>' +
          '</svg>' +
          '<span class="tb-icon" id="tbIcon">' + SVG.clock + '</span>' +
        '</span>' +
        '<span class="tb-meta">' +
          '<span class="tb-time" id="tbTime">0s</span>' +
          '<span class="tb-sub" id="tbSub">HEUTE</span>' +
        '</span>' +
      '</div>' +
      '<span class="tb-sep" aria-hidden="true"></span>' +
      '<button type="button" class="tb-audio-btn" id="tbQuickAudio" aria-label="Lo-Fi Café umschalten" aria-pressed="false">' +
        '<span class="tb-audio-ic">' + SVG.music + '</span>' +
        '<span class="tb-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</button>';

    if (window.innerWidth > 960) {
      try {
        const x = localStorage.getItem('tb_x');
        const y = localStorage.getItem('tb_y');
        if (x && !isNaN(Number(x)) && y && !isNaN(Number(y))) {
          el.style.left = x + 'px';
          el.style.top = y + 'px';
          el.style.right = 'auto';
          el.style.bottom = 'auto';
        }
      } catch (_) {}
    }

    tbRolloverIfNewDayOrPlayer();
    _tbElapsed = Math.max(0, Math.round(Number(localStorage.getItem('tb_today_sec')) || 0));
    _tbLastTickMs = Date.now();
    _tbNotified = localStorage.getItem('tb_done_' + localDay() + '_' + currentPlayerKey()) === '1';
    if (_tbNotified) el.classList.add('complete');
    syncDailyFromServer();

    document.addEventListener('visibilitychange', function () {
      _tbLastTickMs = document.visibilityState === 'visible' ? Date.now() : 0;
    });

    el.style.display = 'inline-flex';
    if (window.innerWidth > 960) clampBubblePosition(el);

    const quickBtn = el.querySelector('#tbQuickAudio');
    quickBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    quickBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      FocusAudio.toggle();
      renderAll();
    });

    el.addEventListener('pointerdown', function (e) {
      if (e.target.closest('#tbQuickAudio')) return;
      _dragActive = true;
      _dragMoved = false;
      _dragStartX = e.clientX;
      _dragStartY = e.clientY;
      _dragOrigRect = el.getBoundingClientRect();
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });

    el.addEventListener('pointermove', function (e) {
      if (!_dragActive || !_dragOrigRect) return;
      const dx = e.clientX - _dragStartX;
      const dy = e.clientY - _dragStartY;
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) _dragMoved = true;
      if (!_dragMoved) return;
      const maxL = Math.max(8, window.innerWidth - _dragOrigRect.width - 8);
      const maxT = Math.max(12, window.innerHeight - _dragOrigRect.height - 84);
      el.style.left = Math.min(maxL, Math.max(8, _dragOrigRect.left + dx)) + 'px';
      el.style.top = Math.min(maxT, Math.max(12, _dragOrigRect.top + dy)) + 'px';
      el.style.right = 'auto';
      el.style.bottom = 'auto';
    });

    function finishDrag(e) {
      if (!_dragActive) return;
      _dragActive = false;
      _dragOrigRect = null;
      try { el.releasePointerCapture(e.pointerId); } catch (_) {}
      if (_dragMoved && window.innerWidth > 960) {
        const r = el.getBoundingClientRect();
        try {
          localStorage.setItem('tb_x', String(Math.round(r.left)));
          localStorage.setItem('tb_y', String(Math.round(r.top)));
        } catch (_) {}
      }
    }

    el.addEventListener('pointerup', finishDrag);
    el.addEventListener('pointercancel', finishDrag);

    el.addEventListener('click', function (e) {
      if (e.target.closest('#tbQuickAudio')) return;
      if (_dragMoved) { _dragMoved = false; return; }
      togglePanel();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth <= 960) {
        el.style.left = '';
        el.style.top = '';
        el.style.right = '';
        el.style.bottom = '';
      } else {
        clampBubblePosition(el);
      }
    });

    if (_tbTimer) clearInterval(_tbTimer);
    _tbTimer = setInterval(tbTick, 1000);
    tbTick();
  }

  const _poll = setInterval(function () {
    if (!document.getElementById('timerBubble')) return;
    if (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) {
      initBubble();
      clearInterval(_poll);
    }
  }, 600);

  w.FocusHub = {
    open: openPanel,
    close: closePanel,
    toggle: togglePanel,
    audio: FocusAudio,
    tracks: TRACKS
  };
})(window);
