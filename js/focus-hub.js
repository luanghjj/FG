/* ==========================================================================
   AzubiHub · Smart Focus Hub (Intelligent Timer Bubble + Pomodoro + 7 Focus Tracks)
   100% Offline-ready Web Audio API soundscapes & Lo-Fi synth · Zero dependencies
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
    piano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="8" y1="4" x2="8" y2="14"/><line x1="12" y1="4" x2="12" y2="20"/><line x1="16" y1="4" x2="16" y2="14"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 19v2M12 17v4M16 19v2"/></svg>',
    waves: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 14c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/><path d="M2 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3q1 4 4 6.5t3 5.5a7 7 0 1 1-14 0q0-3 2-5.5t2-3.5q.5 2 2 2.5 0-3 1-5.5z"/></svg>',
    radio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="2"/><path d="M16.24 7.76a6 6 0 0 1 0 8.49M7.76 16.24a6 6 0 0 1 0-8.49"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M4.93 19.07a10 10 0 0 1 0-14.14"/></svg>',
    coffee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>',
    wind: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>'
  };

  const TRACKS = [
    { id: 'lofi',   title: 'Lo-Fi Study Piano',    sub: 'Warme Rhodes-Akkorde · 68 BPM',       icon: 'piano'  },
    { id: 'rain',   title: 'Sanfter Regen',        sub: 'Gleichmäßiger Fensterregen',          icon: 'rain'   },
    { id: 'brown',  title: 'Tiefes Rauschen',      sub: 'Brown Noise · Tiefe Konzentration',   icon: 'waves'  },
    { id: 'alpha',  title: 'Alpha-Wellen · 10 Hz', sub: 'Sanfte Fokus-Frequenz (Kopfhörer)',   icon: 'radio'  },
    { id: 'fire',   title: 'Kaminfeuer',           sub: 'Knisternde Wärme zum Lesen',          icon: 'flame'  },
    { id: 'ocean',  title: 'Nachtwind & Meer',     sub: 'Ruhige Wellen im Atemrhythmus',       icon: 'wind'   },
    { id: 'cafe',   title: 'Bibliothek & Café',    sub: 'Leise Raumatmosphäre + sanfte Pads',  icon: 'coffee' }
  ];

  const PRESETS = [
    { min: 15, label: '15m Sprint' },
    { min: 25, label: '25m Fokus'  },
    { min: 50, label: '50m Deep'   },
    { min: 5,  label: '5m Pause'   }
  ];

  /* ========================================================================
     Web Audio API Procedural Focus Audio Engine (Smooth, Warm, 100% Offline)
     ======================================================================== */
  const FocusAudio = (function () {
    let ctx = null;
    let masterGain = null;
    let currentNodes = [];
    let currentTimers = [];
    let playing = false;
    let trackIdx = 0;
    let volume = 0.55;

    try {
      const savedIdx = parseInt(localStorage.getItem(STORE_TRACK), 10);
      if (!isNaN(savedIdx) && savedIdx >= 0 && savedIdx < TRACKS.length) trackIdx = savedIdx;
      const savedVol = parseFloat(localStorage.getItem(STORE_VOL));
      if (!isNaN(savedVol) && savedVol >= 0 && savedVol <= 1) volume = savedVol;
    } catch (_) {}

    function ensureCtx() {
      const AC = w.AudioContext || w.webkitAudioContext;
      if (!AC) return null;
      if (!ctx) {
        ctx = new AC();
        masterGain = ctx.createGain();
        masterGain.gain.value = 0.0001;
        masterGain.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return ctx;
    }

    function createNoiseBuffer(ac, seconds, type) {
      const len = Math.floor(ac.sampleRate * seconds);
      const buf = ac.createBuffer(2, len, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const out = buf.getChannelData(ch);
        if (type === 'brown') {
          let last = 0;
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            last = (last + 0.02 * white) / 1.02;
            out[i] = last * 3.2;
          }
        } else {
          // Pink noise (Paul Kellet's filter)
          let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
          for (let i = 0; i < len; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.065;
            b6 = white * 0.115926;
          }
        }
      }
      return buf;
    }

    function clearGraph() {
      currentTimers.forEach(function (id) { clearInterval(id); clearTimeout(id); });
      currentTimers = [];
      currentNodes.forEach(function (n) {
        try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
        try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
      });
      currentNodes = [];
    }

    function trackNode(n) {
      currentNodes.push(n);
      return n;
    }

    function playWarmChord(ac, dest, freqs, startTime, dur, peakGain) {
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1450, startTime);
      lp.frequency.exponentialRampToValueAtTime(520, startTime + dur);

      const env = ac.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peakGain, startTime + 0.09);
      env.gain.exponentialRampToValueAtTime(peakGain * 0.55, startTime + dur * 0.45);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

      lp.connect(env);
      env.connect(dest);

      freqs.forEach(function (f, idx) {
        const osc = ac.createOscillator();
        osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(f + (idx - 1.5) * 0.35, startTime);
        const g = ac.createGain();
        g.gain.value = 1 / freqs.length;
        osc.connect(g);
        g.connect(lp);
        osc.start(startTime);
        osc.stop(startTime + dur + 0.08);
      });
    }

    function buildTrack(id) {
      const ac = ensureCtx();
      if (!ac) return;
      clearGraph();

      const bus = trackNode(ac.createGain());
      bus.gain.value = 1;
      bus.connect(masterGain);

      if (id === 'lofi') {
        // Warm Lo-Fi Study Piano (Cmaj9 -> Am9 -> Fmaj9 -> G13) + soft vinyl bed
        const vinylSrc = trackNode(ac.createBufferSource());
        vinylSrc.buffer = createNoiseBuffer(ac, 4, 'pink');
        vinylSrc.loop = true;
        const vFilter = trackNode(ac.createBiquadFilter());
        vFilter.type = 'bandpass';
        vFilter.frequency.value = 1200;
        vFilter.Q.value = 0.7;
        const vGain = trackNode(ac.createGain());
        vGain.gain.value = 0.04;
        vinylSrc.connect(vFilter);
        vFilter.connect(vGain);
        vGain.connect(bus);
        vinylSrc.start();

        // Subtle warm echo delay
        const delay = trackNode(ac.createDelay(1.0));
        delay.delayTime.value = 0.44;
        const fb = trackNode(ac.createGain());
        fb.gain.value = 0.28;
        const dFilter = trackNode(ac.createBiquadFilter());
        dFilter.type = 'lowpass';
        dFilter.frequency.value = 1100;
        const chordBus = trackNode(ac.createGain());
        chordBus.gain.value = 0.9;
        chordBus.connect(bus);
        chordBus.connect(delay);
        delay.connect(dFilter);
        dFilter.connect(fb);
        fb.connect(delay);
        dFilter.connect(bus);

        const chords = [
          [130.81, 196.00, 246.94, 293.66, 329.63], // Cmaj9
          [110.00, 164.81, 196.00, 246.94, 261.63], // Am9
          [87.31,  174.61, 220.00, 261.63, 329.63], // Fmaj7
          [98.00,  174.61, 220.00, 246.94, 293.66]  // G13sus
        ];
        const pent = [392.00, 440.00, 493.88, 523.25, 587.33, 659.25];
        let step = 0;

        function scheduleBar() {
          if (!playing || !ctx) return;
          const now = ac.currentTime + 0.04;
          playWarmChord(ac, chordBus, chords[step % chords.length], now, 3.4, 0.26);
          // Occasional gentle melody droplet
          if (Math.random() > 0.25) {
            const note = pent[Math.floor(Math.random() * pent.length)];
            playWarmChord(ac, chordBus, [note], now + 1.55, 1.4, 0.09);
          }
          if (Math.random() > 0.45) {
            const note2 = pent[Math.floor(Math.random() * pent.length)];
            playWarmChord(ac, chordBus, [note2], now + 2.45, 1.1, 0.07);
          }
          step++;
        }
        scheduleBar();
        currentTimers.push(setInterval(scheduleBar, 3520));

      } else if (id === 'rain') {
        // Gentle window rain: pink noise bed + soft low rumble + tiny raindrop taps
        const src = trackNode(ac.createBufferSource());
        src.buffer = createNoiseBuffer(ac, 6, 'pink');
        src.loop = true;
        const lp = trackNode(ac.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.value = 1850;
        const hp = trackNode(ac.createBiquadFilter());
        hp.type = 'highpass';
        hp.frequency.value = 180;
        const g = trackNode(ac.createGain());
        g.gain.value = 0.48;
        src.connect(hp);
        hp.connect(lp);
        lp.connect(g);
        g.connect(bus);
        src.start();

        const bed = trackNode(ac.createBufferSource());
        bed.buffer = createNoiseBuffer(ac, 5, 'brown');
        bed.loop = true;
        const bedLp = trackNode(ac.createBiquadFilter());
        bedLp.type = 'lowpass';
        bedLp.frequency.value = 260;
        const bedG = trackNode(ac.createGain());
        bedG.gain.value = 0.24;
        bed.connect(bedLp);
        bedLp.connect(bedG);
        bedG.connect(bus);
        bed.start();

      } else if (id === 'brown') {
        // Deep smooth Brown Noise for laser focus
        const src = trackNode(ac.createBufferSource());
        src.buffer = createNoiseBuffer(ac, 8, 'brown');
        src.loop = true;
        const lp = trackNode(ac.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.value = 380;
        const g = trackNode(ac.createGain());
        g.gain.value = 0.46;
        src.connect(lp);
        lp.connect(g);
        g.connect(bus);
        src.start();

      } else if (id === 'alpha') {
        // 10 Hz Alpha Binaural Beat on warm 210/220 Hz carrier + subtle pink air
        const merger = trackNode(ac.createChannelMerger(2));
        const oscL = trackNode(ac.createOscillator());
        const oscR = trackNode(ac.createOscillator());
        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.value = 210;
        oscR.frequency.value = 220;
        const gL = trackNode(ac.createGain());
        const gR = trackNode(ac.createGain());
        gL.gain.value = 0.14;
        gR.gain.value = 0.14;
        oscL.connect(gL);
        oscR.connect(gR);
        gL.connect(merger, 0, 0);
        gR.connect(merger, 0, 1);
        merger.connect(bus);
        oscL.start();
        oscR.start();

        // Warm 5th drone (315 Hz) very soft
        const pad = trackNode(ac.createOscillator());
        pad.type = 'triangle';
        pad.frequency.value = 105;
        const padLp = trackNode(ac.createBiquadFilter());
        padLp.type = 'lowpass';
        padLp.frequency.value = 260;
        const padG = trackNode(ac.createGain());
        padG.gain.value = 0.12;
        pad.connect(padLp);
        padLp.connect(padG);
        padG.connect(bus);
        pad.start();

      } else if (id === 'fire') {
        // Cozy fireplace rumble + random soft crackle pops
        const rumble = trackNode(ac.createBufferSource());
        rumble.buffer = createNoiseBuffer(ac, 6, 'brown');
        rumble.loop = true;
        const lp = trackNode(ac.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.value = 220;
        const g = trackNode(ac.createGain());
        g.gain.value = 0.42;
        rumble.connect(lp);
        lp.connect(g);
        g.connect(bus);
        rumble.start();

        function crackle() {
          if (!playing || !ctx) return;
          const now = ac.currentTime;
          const cSrc = ac.createBufferSource();
          cSrc.buffer = createNoiseBuffer(ac, 0.04, 'pink');
          const bp = ac.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 1800 + Math.random() * 2400;
          bp.Q.value = 2.5;
          const cg = ac.createGain();
          cg.gain.setValueAtTime(0.001, now);
          cg.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.12, now + 0.004);
          cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
          cSrc.connect(bp);
          bp.connect(cg);
          cg.connect(bus);
          cSrc.start(now);
          cSrc.stop(now + 0.04);
          currentTimers.push(setTimeout(crackle, 140 + Math.random() * 620));
        }
        crackle();

      } else if (id === 'ocean') {
        // Breathing ocean waves (slow 8s LFO modulating lowpass & gain)
        const src = trackNode(ac.createBufferSource());
        src.buffer = createNoiseBuffer(ac, 8, 'pink');
        src.loop = true;
        const lp = trackNode(ac.createBiquadFilter());
        lp.type = 'lowpass';
        lp.frequency.value = 520;
        const wg = trackNode(ac.createGain());
        wg.gain.value = 0.34;

        const lfo = trackNode(ac.createOscillator());
        lfo.type = 'sine';
        lfo.frequency.value = 0.12; // ~8.3s wave cycle
        const lfoFilterGain = trackNode(ac.createGain());
        lfoFilterGain.gain.value = 320;
        const lfoAmpGain = trackNode(ac.createGain());
        lfoAmpGain.gain.value = 0.14;
        lfo.connect(lfoFilterGain);
        lfoFilterGain.connect(lp.frequency);
        lfo.connect(lfoAmpGain);
        lfoAmpGain.connect(wg.gain);

        src.connect(lp);
        lp.connect(wg);
        wg.connect(bus);
        src.start();
        lfo.start();

      } else if (id === 'cafe') {
        // Warm quiet library / cafe room tone + soft slow harmonic pads
        const room = trackNode(ac.createBufferSource());
        room.buffer = createNoiseBuffer(ac, 6, 'brown');
        room.loop = true;
        const bp = trackNode(ac.createBiquadFilter());
        bp.type = 'bandpass';
        bp.frequency.value = 460;
        bp.Q.value = 0.55;
        const rg = trackNode(ac.createGain());
        rg.gain.value = 0.28;
        room.connect(bp);
        bp.connect(rg);
        rg.connect(bus);
        room.start();

        const chords = [
          [146.83, 220.00, 261.63, 329.63], // Dm9
          [130.81, 196.00, 246.94, 329.63]  // Cmaj7
        ];
        let idx = 0;
        function padStep() {
          if (!playing || !ctx) return;
          playWarmChord(ac, bus, chords[idx % chords.length], ac.currentTime + 0.05, 5.6, 0.11);
          idx++;
        }
        padStep();
        currentTimers.push(setInterval(padStep, 5800));
      }
    }

    function playChime() {
      const ac = ensureCtx();
      if (!ac) return;
      const now = ac.currentTime + 0.02;
      [523.25, 659.25, 783.99, 1046.5].forEach(function (freq, i) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t = now + i * 0.14;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(t);
        osc.stop(t + 1.15);
      });
    }

    function updateMediaSession() {
      if (!('mediaSession' in navigator)) return;
      try {
        const t = TRACKS[trackIdx];
        navigator.mediaSession.metadata = new MediaMetadata({
          title: t.title,
          artist: 'AzubiHub Fokus-Musik',
          album: t.sub
        });
        navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
      } catch (_) {}
    }

    function start() {
      const ac = ensureCtx();
      if (!ac) return;
      playing = true;
      buildTrack(TRACKS[trackIdx].id);
      const now = ac.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(Math.max(0.001, volume), now + 0.4);
      updateMediaSession();
    }

    function stop() {
      playing = false;
      if (ctx && masterGain) {
        const now = ctx.currentTime;
        masterGain.gain.cancelScheduledValues(now);
        masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
        masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
        setTimeout(function () { if (!playing) clearGraph(); }, 340);
      } else {
        clearGraph();
      }
      updateMediaSession();
    }

    function toggle() {
      if (playing) stop(); else start();
      return playing;
    }

    function select(index, autoPlay) {
      trackIdx = ((index % TRACKS.length) + TRACKS.length) % TRACKS.length;
      try { localStorage.setItem(STORE_TRACK, String(trackIdx)); } catch (_) {}
      if (autoPlay || playing) {
        start();
      }
    }

    function setVolume(v) {
      volume = Math.min(1, Math.max(0, Number(v)));
      try { localStorage.setItem(STORE_VOL, String(volume)); } catch (_) {}
      if (ctx && masterGain && playing) {
        masterGain.gain.setTargetAtTime(Math.max(0.001, volume), ctx.currentTime, 0.06);
      }
    }

    return {
      isPlaying: function () { return playing; },
      getIndex: function () { return trackIdx; },
      getTrack: function () { return TRACKS[trackIdx]; },
      getVolume: function () { return volume; },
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

  // Daily study tracker state (100% compatible with existing LearnDB & tb_today_sec)
  let _tbTimer = null;
  let _tbElapsed = 0;
  let _tbNotified = false;
  let _tbBaseline = 0;
  let _tbVisitKey = null;
  let _tbInitialized = false;

  // Pomodoro state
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

  function localDay(d) {
    if (w.LearnDB && w.LearnDB.berlinDay) return w.LearnDB.berlinDay(d);
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  function tbRolloverIfNewDay() {
    const today = localDay();
    const savedDay = localStorage.getItem('tb_today_date');
    if (savedDay !== today) {
      localStorage.setItem('tb_today_date', today);
      localStorage.setItem('tb_today_sec', '0');
      _tbBaseline = 0;
      _tbElapsed = 0;
      _tbNotified = localStorage.getItem('tb_done_' + today) === '1';
      const el = document.getElementById('timerBubble');
      if (el) el.classList.toggle('complete', _tbNotified);
    }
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
    const maxT = Math.max(8, window.innerHeight - (rect.height || 48) - 88);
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
          '<span>Fokus-Musik automatisch mit Timer starten/stoppen</span>' +
        '</label>' +
      '</div>' +

      '<div class="fh-section fh-music-box">' +
        '<div class="fh-music-head">' +
          '<span class="fh-music-lbl">' + SVG.music + '<span>Fokus-Musik · 7 Klänge</span></span>' +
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

    panel.querySelector('#fhPomoToggle').addEventListener('click', function () {
      togglePomodoro();
    });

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

  const RING_CIRC = 87.96; // 2 * PI * 14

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
        quickAudio.title = isPlaying ? ('Pause: ' + FocusAudio.getTrack().title) : 'Fokus-Musik starten';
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
    tbRolloverIfNewDay();

    // Update daily LearnDB elapsed time
    if (w.LearnDB && w.LearnDB.getActiveVisitDurationSec) {
      const live = Number(w.LearnDB.getActiveVisitDurationSec()) || 0;
      const visitKey = (w.LearnDB.getActiveVisitStartedAt && w.LearnDB.getActiveVisitStartedAt()) || 'none';
      if (visitKey !== _tbVisitKey) {
        _tbVisitKey = visitKey;
        _tbBaseline = Number(localStorage.getItem('tb_today_sec')) || 0;
      }
      _tbElapsed = _tbBaseline + live;
      if (_tbElapsed > _tbBaseline) {
        localStorage.setItem('tb_today_sec', String(Math.round(_tbElapsed)));
      }
    } else {
      _tbElapsed = Number(localStorage.getItem('tb_today_sec')) || 0;
    }

    // Check daily goal
    const goalSec = _goalMin * 60;
    if (_tbElapsed >= goalSec && !_tbNotified) {
      _tbNotified = true;
      localStorage.setItem('tb_done_' + localDay(), '1');
      const el = document.getElementById('timerBubble');
      if (el) el.classList.add('complete');
      notifyUser('Tagesziel erreicht! Du hast heute ' + _goalMin + ' Minuten gelernt.');
    }

    // Tick Pomodoro countdown accurately using wall-clock delta
    if (_pomoRunning) {
      const now = Date.now();
      const delta = Math.max(1, Math.round((now - _pomoLastTick) / 1000));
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

    // Upgrade inner markup to Cirrel Dynamic Focus Pill (SVG progress ring + 2-line readout + music button)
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
      '<button type="button" class="tb-audio-btn" id="tbQuickAudio" aria-label="Fokus-Musik umschalten" aria-pressed="false">' +
        '<span class="tb-audio-ic">' + SVG.music + '</span>' +
        '<span class="tb-eq" aria-hidden="true"><i></i><i></i><i></i></span>' +
      '</button>';

    // Restore desktop dragged position only (on mobile keep neatly anchored bottom-right!)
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

    tbRolloverIfNewDay();
    _tbBaseline = Number(localStorage.getItem('tb_today_sec')) || 0;
    _tbNotified = localStorage.getItem('tb_done_' + localDay()) === '1';
    if (_tbNotified) el.classList.add('complete');

    el.style.display = 'inline-flex';
    if (window.innerWidth > 960) clampBubblePosition(el);

    // Quick music button: 1 tap toggles Focus Music without opening panel
    const quickBtn = el.querySelector('#tbQuickAudio');
    quickBtn.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    quickBtn.addEventListener('click', function (e) {
      e.stopPropagation();
      FocusAudio.toggle();
      renderAll();
    });

    // Drag handling on the pill (clamped inside viewport)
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
      const nextL = Math.min(maxL, Math.max(8, _dragOrigRect.left + dx));
      const nextT = Math.min(maxT, Math.max(12, _dragOrigRect.top + dy));
      el.style.left = nextL + 'px';
      el.style.top = nextT + 'px';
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

  // Boot once logged in (same hook as legacy timerBubble)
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
