/* ==========================================================================
   AzubiHub · Cirrel Glassmorphic OS Shell & GSAP Animation Controller
   Works on index.html (full Sidebar + Rail + Pill) AND every standalone page.
   ========================================================================== */
(function (w) {
  'use strict';

  const THEME_KEY = 'azubi_cirrel_theme';
  const RAIL_KEY = 'azubi_cirrel_rail';
  const LANG_KEY = 'azubi_ui_lang';

  const IC = {
    sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9.5 21v-6h5v6"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    award: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    scale: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5v17"/><path d="M6 6.5h12"/><path d="M6 6.5 3 13.5h6z"/><path d="M18 6.5 15 13.5h6z"/><path d="M8.5 20.5h7"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>',
    panel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3"/><line x1="9" y1="3" x2="9" y2="21"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/></svg>',
    layers: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
  };

  function getSavedTheme() {
    try { return localStorage.getItem(THEME_KEY) || 'light'; } catch (_) { return 'light'; }
  }

  function applyThemeImmediate(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (_) {}
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t === 'dark' ? '#04070d' : '#007aff');
    syncThemeControls(t);
  }

  function getSavedLang() {
    try { return localStorage.getItem(LANG_KEY) === 'vi' ? 'vi' : 'de'; } catch (_) { return 'de'; }
  }

  function t(de, vi) {
    return getSavedLang() === 'vi' ? vi : de;
  }

  function applyLangImmediate(lang, emit) {
    const l = lang === 'vi' ? 'vi' : 'de';
    if (!document.documentElement.hasAttribute('data-seo-lang')) {
      document.documentElement.setAttribute('lang', l);
    }
    document.documentElement.setAttribute('data-ui-lang', l);
    try { localStorage.setItem(LANG_KEY, l); } catch (_) {}
    syncLangControls(l);
    syncThemeControls(getSavedTheme());
    if (emit !== false) {
      try { window.dispatchEvent(new CustomEvent('azubi:langchange', { detail: { lang: l } })); } catch (_) {}
    }
  }

  function toggleLang() {
    const altHref = document.documentElement.getAttribute('data-alt-lang-href');
    if (altHref) {
      const targetLang = document.documentElement.getAttribute('data-seo-lang') === 'de' ? 'vi' : 'de';
      try { localStorage.setItem(LANG_KEY, targetLang); } catch (_) {}
      location.href = altHref;
      return;
    }
    applyLangImmediate(getSavedLang() === 'vi' ? 'de' : 'vi', true);
  }

  function syncLangControls(lang) {
    const seoLang = document.documentElement.getAttribute('data-seo-lang');
    const isVi = seoLang ? seoLang !== 'de' : (lang === 'vi');
    const altHref = document.documentElement.getAttribute('data-alt-lang-href');
    const fLang = document.getElementById('cirrelFloatLang');
    if (fLang) {
      fLang.innerHTML = IC.globe + '<span>' + (isVi ? 'VI' : 'DE') + '</span>';
      fLang.title = altHref
        ? (isVi ? 'Zur deutschen Version wechseln (DE)' : 'Chuyển sang bản tiếng Việt (VI)')
        : (isVi ? 'Đổi ngôn ngữ giao diện (Đang: Tiếng Việt)' : 'Oberflächensprache wechseln (Aktiv: Deutsch)');
    }
    const fStart = document.getElementById('cirrelFloatStart');
    if (fStart) {
      fStart.innerHTML = IC.home + '<span>' + (isVi ? 'Trang chủ' : 'Start') + '</span>';
      fStart.title = isVi ? 'Về trang chủ' : 'Zur Startseite';
    }
    const sideLangLbl = document.getElementById('cirrelLangLbl');
    if (sideLangLbl) sideLangLbl.textContent = isVi ? 'Ngôn ngữ' : 'Sprache';
    document.querySelectorAll('[data-ui-lang-btn]').forEach(function (btn) {
      const active = btn.getAttribute('data-ui-lang-btn') === lang;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const darkLbl = document.getElementById('cirrelThemeLbl');
    if (darkLbl) darkLbl.textContent = isVi ? 'Chế độ tối' : 'Dunkelmodus';
    const srchLbl = document.querySelector('#csideSearch .cside__search-lbl');
    if (srchLbl) srchLbl.textContent = isVi ? 'Tìm nhanh…' : 'Schnellsuche…';
    // Update sidebar groups & items
    document.querySelectorAll('#cirrelSideNav .csnav__group').forEach(function (el) {
      const de = el.getAttribute('data-de');
      const vi = el.getAttribute('data-vi');
      if (de && vi) el.textContent = isVi ? vi : de;
    });
    document.querySelectorAll('#cirrelSideNav .csnav__item').forEach(function (el) {
      const de = el.getAttribute('data-de');
      const vi = el.getAttribute('data-vi');
      if (de && vi) {
        const lbl = el.querySelector('.csnav__label');
        if (lbl) lbl.textContent = isVi ? vi : de;
        el.title = isVi ? vi : de;
      }
      const b = el.querySelector('.csnav__badge');
      if (b && b.getAttribute('data-bde')) {
        b.textContent = isVi ? (b.getAttribute('data-bvi') || b.getAttribute('data-bde')) : b.getAttribute('data-bde');
      }
    });
  }

  // Apply theme & language as early as possible to prevent flash
  applyLangImmediate(getSavedLang(), false);
  applyThemeImmediate(getSavedTheme());

  function syncThemeControls(theme) {
    const isDark = theme === 'dark';
    const sw = document.getElementById('cirrelThemeSwitch');
    if (sw) sw.setAttribute('aria-checked', String(isDark));
    const ico = document.getElementById('cirrelThemeIco');
    if (ico) ico.innerHTML = isDark ? IC.moon : IC.sun;
    const fBtn = document.getElementById('cirrelFloatTheme');
    if (fBtn) {
      const seoLang = document.documentElement.getAttribute('data-seo-lang');
      const isVi = seoLang ? seoLang !== 'de' : (getSavedLang() === 'vi');
      fBtn.innerHTML = (isDark ? IC.sun : IC.moon) + '<span>' + (isDark ? (isVi ? 'Sáng' : 'Hell') : (isVi ? 'Tối' : 'Dunkel')) + '</span>';
      fBtn.title = isDark
        ? (isVi ? 'Chuyển sang chế độ sáng' : 'Zum hellen Modus wechseln')
        : (isVi ? 'Chuyển sang chế độ tối' : 'Zum dunklen Modus wechseln');
    }
  }

  function toggleTheme(event) {
    const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    const next = cur === 'dark' ? 'light' : 'dark';
    const x = (event && typeof event.clientX === 'number' && event.clientX > 0) ? event.clientX : window.innerWidth - 40;
    const y = (event && typeof event.clientY === 'number' && event.clientY > 0) ? event.clientY : window.innerHeight - 40;
    const endRadius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

    if (document.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      try {
        const tr = document.startViewTransition(function () { applyThemeImmediate(next); });
        tr.ready.then(function () {
          document.documentElement.animate(
            { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + endRadius + 'px at ' + x + 'px ' + y + 'px)'] },
            { duration: 560, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
          );
        }).catch(function () {});
        return;
      } catch (_) {}
    }
    applyThemeImmediate(next);
  }

  function injectOrbs() {
    if (document.querySelector('.cirrel-bg')) return;
    const bg = document.createElement('div');
    bg.className = 'cirrel-bg';
    bg.setAttribute('aria-hidden', 'true');
    bg.innerHTML =
      '<i class="orb orb--1"></i>' +
      '<i class="orb orb--2"></i>' +
      '<i class="orb orb--3"></i>' +
      '<i class="orb orb--4"></i>' +
      '<i class="orb orb--5"></i>' +
      '<div class="cirrel-bg__grain"></div>';
    document.body.insertBefore(bg, document.body.firstChild);
  }

  /* ===== Full Main Sidebar for index.html ===== */
  const SIDE_SECTIONS = [
    {
      group: 'LERNEN',
      groupVi: 'HỌC TẬP',
      items: [
        { id: 'home', label: 'Startseite', labelVi: 'Trang chủ', icon: 'home', hash: '#/' },
        { id: 'bfk1', label: 'BfK-1 (LF 2·3·6·9)', labelVi: 'BfK-1 (LF 2·3·6·9)', icon: 'book', hash: '#/bfk/1' },
        { id: 'bfk2', label: 'BfK-2 (Service·Waren)', labelVi: 'BfK-2 (Service·Waren)', icon: 'layers', hash: '#/bfk/2' },
        { id: 'wiko', label: 'WiKO · Recht', labelVi: 'WiKO · Luật', icon: 'scale', hash: '#/fach/wiko' },
        { id: 'gk', label: 'GK · Politik', labelVi: 'GK · Chính trị', icon: 'globe', hash: '#/fach/gk' },
        { id: 'symbole', label: 'Symbole & Servietten', labelVi: 'Ký hiệu & Khăn ăn', icon: 'shield', hash: '#/fach/symbole' },
        { id: 'notes', label: 'AzubiNotes', labelVi: 'AzubiNotes', icon: 'pen', href: 'notes.html', badge: 'NEU', badgeVi: 'MỚI' },
        { id: 'berichtsheft', label: 'Berichtsheft', labelVi: 'Berichtsheft', icon: 'calendar', href: 'berichtsheft.html', badge: 'IHK', badgeVi: 'IHK' }
      ]
    },
    {
      group: 'PRÜFUNGEN',
      groupVi: 'ÔN THI',
      items: [
        { id: 'abschluss', label: 'Abschluss · GVW', labelVi: 'Thi tốt nghiệp · GVW', icon: 'award', hash: '#/abschluss', badge: 'IHK', badgeVi: 'IHK' },
        { id: 'zwischen', label: 'Zwischenprüfung', labelVi: 'Thi giữa khóa (ZP)', icon: 'clock', hash: '#/zwischen' },
        { id: 'plan', label: 'Prüfungsplan', labelVi: 'Lịch ôn thi', icon: 'calendar', hash: '#/plan' },
        { id: 'training', label: 'Klassenarbeiten', labelVi: 'Đề kiểm tra', icon: 'target', hash: '#/on-thi' },
        { id: 'arena', label: 'Prüfungs-Arena', labelVi: 'Đấu trường thi', icon: 'pen', href: 'arena.html' }
      ]
    }
  ];

  function resolveNavId(hash) {
    const h = hash || '#/';
    if (h === '#/' || h === '#') return 'home';
    if (h.startsWith('#/bfk/1') || h.startsWith('#/fach/bfk1')) return 'bfk1';
    if (h.startsWith('#/bfk/2') || h.startsWith('#/fach/bfk2')) return 'bfk2';
    if (h.startsWith('#/fach/wiko')) return 'wiko';
    if (h.startsWith('#/fach/gk') || h.startsWith('#/exam/gk')) return 'gk';
    if (h.startsWith('#/fach/symbole')) return 'symbole';
    if (h.startsWith('#/abschluss')) return 'abschluss';
    if (h.startsWith('#/zwischen')) return 'zwischen';
    if (h.startsWith('#/plan')) return 'plan';
    if (h.startsWith('#/on-thi') || h.startsWith('#/exam/')) return 'training';
    return 'home';
  }

  function positionSidebarPill(animate) {
    const pill = document.getElementById('csnavPill');
    const activeEl = document.querySelector('#cirrelSideNav .csnav__item.is-active');
    if (!pill || !activeEl) return;
    const top = activeEl.offsetTop;
    const height = activeEl.offsetHeight || 38;
    if (animate && typeof w.gsap !== 'undefined') {
      w.gsap.to(pill, { y: top, height: height, opacity: 1, duration: 0.42, ease: 'expo.out' });
    } else {
      pill.style.transform = 'translateY(' + top + 'px)';
      pill.style.height = height + 'px';
      pill.style.opacity = '1';
    }
  }

  function syncStudyFocusMode() {
    const isMain = !!document.getElementById('appPage') && !!document.getElementById('v-home');
    if (!isMain) {
      document.body.classList.add('is-study-focus');
      return;
    }
    const h = (location.hash || '#/').trim();
    const isHome = (h === '' || h === '#' || h === '#/');
    document.body.classList.toggle('is-study-focus', !isHome);
  }

  function syncMainSidebarActive(animate) {
    syncStudyFocusMode();
    const navId = resolveNavId(location.hash);
    document.querySelectorAll('#cirrelSideNav .csnav__item').forEach(function (el) {
      el.classList.toggle('is-active', el.getAttribute('data-cnav') === navId);
    });
    positionSidebarPill(animate !== false);
  }

  function syncSidebarAccount() {
    const nameEl = document.getElementById('csideAcctName');
    const tierEl = document.getElementById('csideAcctTier');
    const avEl = document.getElementById('csideAcctAv');
    if (!nameEl) return;
    const acct = (w.LearnDB && w.LearnDB.authGetAccount && w.LearnDB.authGetAccount()) || null;
    const player = (acct && acct.displayName) || (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) || 'Azubi';
    const tier = (w.Access && w.Access.tier && w.Access.tier()) || 'free';
    const tierLbl = (w.Access && w.Access.tierLabel) ? w.Access.tierLabel(tier) : 'Basic';
    nameEl.textContent = player;
    if (tierEl) tierEl.textContent = tierLbl + ' · AzubiHub';
    if (avEl) {
      if (acct && acct.avatar) {
        avEl.innerHTML = '<img src="' + acct.avatar.replace(/"/g, '&quot;') + '" alt="Avatar" style="width:100%;height:100%;object-fit:cover;border-radius:999px">';
      } else {
        avEl.textContent = String(player).trim().slice(0, 2).toUpperCase() || 'AZ';
      }
    }
  }

  function animateActiveView() {
    if (typeof w.gsap === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const active = document.querySelector('.view.active');
    if (!active) return;
    const cards = active.querySelectorAll('.hero, .exam-banner, .card, .lf-block, .tile, .subject-card');
    if (!cards.length) return;
    const targets = Array.prototype.slice.call(cards, 0, 12);
    w.gsap.fromTo(
      targets,
      { y: 12, opacity: 0.01 },
      { y: 0, opacity: 1, duration: 0.38, stagger: 0.035, ease: 'power3.out', clearProps: 'transform,opacity' }
    );
  }

  function closeMobileDrawer() {
    const side = document.getElementById('cirrelSide');
    const scrim = document.getElementById('cirrelScrim');
    if (side) side.classList.remove('is-open');
    if (scrim) scrim.classList.remove('is-open');
  }

  function openMobileDrawer() {
    const side = document.getElementById('cirrelSide');
    const scrim = document.getElementById('cirrelScrim');
    if (side) side.classList.add('is-open');
    if (scrim) scrim.classList.add('is-open');
    setTimeout(function () { positionSidebarPill(false); }, 60);
  }

  function initMainSidebar() {
    if (document.getElementById('cirrelSide')) return;
    document.body.classList.add('has-cirrel-side');

    try {
      if (localStorage.getItem(RAIL_KEY) === '1' && window.innerWidth > 960) {
        document.documentElement.classList.add('is-rail');
      }
    } catch (_) {}

    const scrim = document.createElement('div');
    scrim.id = 'cirrelScrim';
    scrim.className = 'cirrel-scrim';
    scrim.addEventListener('click', closeMobileDrawer);
    document.body.appendChild(scrim);

    const aside = document.createElement('aside');
    aside.id = 'cirrelSide';
    aside.className = 'cirrel-side cirrel-glass';
    aside.setAttribute('aria-label', 'Hauptnavigation');

    let navHtml = '<div class="csnav__pill" id="csnavPill" aria-hidden="true"></div>';
    const curLang = getSavedLang();
    SIDE_SECTIONS.forEach(function (sec) {
      const grpTxt = curLang === 'vi' ? (sec.groupVi || sec.group) : sec.group;
      navHtml += '<div class="csnav__group" data-de="' + sec.group + '" data-vi="' + (sec.groupVi || sec.group) + '">' + grpTxt + '</div>';
      sec.items.forEach(function (it) {
        const lbl = curLang === 'vi' ? (it.labelVi || it.label) : it.label;
        const bdg = it.badge ? ('<span class="csnav__badge" data-bde="' + it.badge + '" data-bvi="' + (it.badgeVi || it.badge) + '">' + (curLang === 'vi' ? (it.badgeVi || it.badge) : it.badge) + '</span>') : '';
        if (it.href) {
          navHtml += '<a class="csnav__item" data-cnav="' + it.id + '" data-de="' + it.label + '" data-vi="' + (it.labelVi || it.label) + '" href="' + it.href + '" title="' + lbl + '">' +
            IC[it.icon] + '<span class="csnav__label">' + lbl + '</span>' + bdg + '</a>';
        } else {
          navHtml += '<button type="button" class="csnav__item" data-cnav="' + it.id + '" data-de="' + it.label + '" data-vi="' + (it.labelVi || it.label) + '" data-hash="' + it.hash + '" title="' + lbl + '">' +
            IC[it.icon] + '<span class="csnav__label">' + lbl + '</span>' + bdg + '</button>';
        }
      });
    });

    aside.innerHTML =
      '<div class="cside__head">' +
        '<a class="cside__brand" href="#/" id="csideBrand">' +
          '<span class="cside__mark">' + IC.award + '</span>' +
          '<span class="cside__brand-txt"><b>AzubiHub</b><small>Gastronomie OS</small></span>' +
        '</a>' +
        '<button type="button" class="cside__collapse" id="csideCollapse" title="Seitenleiste einklappen" aria-label="Seitenleiste einklappen">' + IC.panel + '</button>' +
      '</div>' +
      '<button type="button" class="cside__search" id="csideSearch" aria-label="Schnellsuche">' +
        IC.search + '<span class="cside__search-lbl">' + (curLang === 'vi' ? 'Tìm nhanh…' : 'Schnellsuche…') + '</span><kbd>⌘K</kbd>' +
      '</button>' +
      '<nav class="csnav" id="cirrelSideNav">' + navHtml + '</nav>' +
      '<div class="cside__foot">' +
        '<div class="ctheme-row">' +
          '<span class="ctheme-row__lbl">' + IC.globe + '<span id="cirrelLangLbl">' + (curLang === 'vi' ? 'Ngôn ngữ' : 'Sprache') + '</span></span>' +
          '<div class="clang-seg" role="group" aria-label="Sprache">' +
            '<button type="button" class="clang-btn' + (curLang === 'de' ? ' is-active' : '') + '" data-ui-lang-btn="de" aria-pressed="' + (curLang === 'de') + '">DE</button>' +
            '<button type="button" class="clang-btn' + (curLang === 'vi' ? ' is-active' : '') + '" data-ui-lang-btn="vi" aria-pressed="' + (curLang === 'vi') + '">VI</button>' +
          '</div>' +
        '</div>' +
        '<div class="ctheme-row">' +
          '<span class="ctheme-row__lbl"><span id="cirrelThemeIco">' + IC.sun + '</span><span id="cirrelThemeLbl">' + (curLang === 'vi' ? 'Chế độ tối' : 'Dunkelmodus') + '</span></span>' +
          '<button type="button" class="cswitch" id="cirrelThemeSwitch" role="switch" aria-checked="false" aria-label="Darstellung umschalten"><span class="cswitch__thumb"></span></button>' +
        '</div>' +
        '<button type="button" class="cacct" id="csideAcct">' +
          '<span class="cacct__av" id="csideAcctAv">AZ</span>' +
          '<span class="cacct__info"><b id="csideAcctName">Azubi</b><small id="csideAcctTier">Basic · AzubiHub</small></span>' +
        '</button>' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:8px;font-size:.7rem;opacity:.72">' +
          '<a href="./rechtliches.html#impressum" style="color:inherit;text-decoration:none">Impressum</a>' +
          '<span>·</span>' +
          '<a href="./rechtliches.html#datenschutz" style="color:inherit;text-decoration:none">Datenschutz</a>' +
          '<span>·</span>' +
          '<button type="button" id="csideCookieBtn" style="background:none;border:none;padding:0;color:inherit;font:inherit;cursor:pointer;text-decoration:underline">Cookies</button>' +
        '</div>' +
      '</div>';

    document.body.appendChild(aside);
    const ckBtn = aside.querySelector('#csideCookieBtn');
    if (ckBtn) ckBtn.addEventListener('click', function () { closeMobileDrawer(); initPrivacyBanner(true); });

    // Inject Mobile menu button into .nav-row
    const navRow = document.querySelector('.nav .nav-row');
    if (navRow && !document.getElementById('cirrelMobileMenuBtn')) {
      const mBtn = document.createElement('button');
      mBtn.type = 'button';
      mBtn.id = 'cirrelMobileMenuBtn';
      mBtn.className = 'cirrel-mobile-menu';
      mBtn.setAttribute('aria-label', 'Menü öffnen');
      mBtn.innerHTML = IC.menu;
      mBtn.addEventListener('click', openMobileDrawer);
      navRow.insertBefore(mBtn, navRow.firstChild);
    }

    // Bind Sidebar events
    aside.querySelector('#csideBrand').addEventListener('click', function (e) {
      e.preventDefault();
      if (typeof w.go === 'function') w.go('#/'); else location.hash = '#/';
      closeMobileDrawer();
    });

    aside.querySelector('#csideCollapse').addEventListener('click', function () {
      if (window.innerWidth <= 960) {
        closeMobileDrawer();
        return;
      }
      const isRail = document.documentElement.classList.toggle('is-rail');
      try { localStorage.setItem(RAIL_KEY, isRail ? '1' : '0'); } catch (_) {}
      setTimeout(function () { positionSidebarPill(false); }, 380);
    });

    aside.querySelector('#csideSearch').addEventListener('click', function () {
      closeMobileDrawer();
      const inp = document.getElementById('searchInput') || document.querySelector('.search input');
      if (inp) { inp.focus(); inp.click(); }
      else if (typeof w.openSearchSheet === 'function') w.openSearchSheet();
    });

    aside.querySelectorAll('#cirrelSideNav button.csnav__item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.getAttribute('data-hash');
        if (target) {
          if (typeof w.go === 'function') w.go(target); else location.hash = target;
        }
        closeMobileDrawer();
      });
    });

    aside.querySelector('#cirrelThemeSwitch').addEventListener('click', toggleTheme);
    aside.querySelectorAll('[data-ui-lang-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLangImmediate(btn.getAttribute('data-ui-lang-btn'), true);
      });
    });

    aside.querySelector('#csideAcct').addEventListener('click', function () {
      closeMobileDrawer();
      const player = (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) || '';
      if (player && typeof w.openAccountSheet === 'function') w.openAccountSheet(player);
      else if (typeof w.showTrackGate === 'function') w.showTrackGate();
    });

    // Global Cmd+K / Ctrl+K quick search
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const inp = document.getElementById('searchInput') || document.querySelector('.search input');
        if (inp) inp.focus();
      } else if (e.key === 'Escape') {
        closeMobileDrawer();
      }
    });

    syncThemeControls(getSavedTheme());
    syncMainSidebarActive(false);
    syncSidebarAccount();
    requestAnimationFrame(function () { positionSidebarPill(false); });
    setTimeout(function () { positionSidebarPill(false); }, 200);
    setTimeout(syncSidebarAccount, 1200);

    window.addEventListener('hashchange', function () {
      syncMainSidebarActive(true);
      setTimeout(animateActiveView, 25);
    });
    window.addEventListener('learn-tier', syncSidebarAccount);
    window.addEventListener('resize', function () { positionSidebarPill(false); });
  }

  /* ===== Floating Mini Bar for Standalone Pages ===== */
  function initStandaloneFloatBar() {
    // Dedicated dashboard pages with their own sidebar (e.g. admin.html) manage their own chrome
    if (document.getElementById('appSidebar')) return;
    if (document.getElementById('cirrelFloatBar')) return;
    const bar = document.createElement('div');
    bar.id = 'cirrelFloatBar';
    bar.className = 'cirrel-float-bar';

    const path = location.pathname || '';
    const isSubDir = /\/(klassenarbeiten|deutsch-a1-c1|fuererschein|furerschein|lid|quellen|Deutsch_a1-c1)\//i.test(path);
    const rootPrefix = document.documentElement.getAttribute('data-root') || (isSubDir ? '../' : './');
    const homeHref = rootPrefix + 'index.html';

    bar.innerHTML =
      '<a class="cirrel-float-btn" id="cirrelFloatStart" href="' + homeHref + '" title="Zur Startseite">' + IC.home + '<span>Start</span></a>' +
      '<button type="button" class="cirrel-float-btn" id="cirrelFloatLang" aria-label="Sprache wechseln"></button>' +
      '<button type="button" class="cirrel-float-btn" id="cirrelFloatTheme" aria-label="Darstellung umschalten"></button>';
    document.body.appendChild(bar);
    bar.querySelector('#cirrelFloatLang').addEventListener('click', toggleLang);
    bar.querySelector('#cirrelFloatTheme').addEventListener('click', toggleTheme);
    syncLangControls(getSavedLang());
    syncThemeControls(getSavedTheme());

    // Gentle GSAP entrance on standalone cards
    if (typeof w.gsap !== 'undefined' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const els = document.querySelectorAll('.card, .hero-box, .panel, .sheet, .wrap > h1');
      if (els.length) {
        w.gsap.fromTo(
          Array.prototype.slice.call(els, 0, 10),
          { y: 14, opacity: 0.01 },
          { y: 0, opacity: 1, duration: 0.42, stagger: 0.04, ease: 'power3.out', clearProps: 'transform,opacity' }
        );
      }
    }
  }

  /* ===== DSGVO / § 25 TDDDG Privacy & Cookie Notice Banner ===== */
  const CONSENT_KEY = 'azubi_consent_v1';

  function initPrivacyBanner(forceShow) {
    try {
      if (new URLSearchParams(location.search).get('embed') === '1') return;
      if (!forceShow && localStorage.getItem(CONSENT_KEY)) return;
    } catch (_) { return; }

    const existing = document.getElementById('azubiCookieBanner');
    if (existing) existing.remove();

    if (!document.getElementById('azubiCookieStyle')) {
      const st = document.createElement('style');
      st.id = 'azubiCookieStyle';
      st.textContent = ''
        + '.az-cookie-bar{position:fixed;left:16px;right:16px;bottom:16px;z-index:10085;max-width:740px;margin:0 auto;'
        + 'background:rgba(255,253,248,0.97);backdrop-filter:blur(14px);color:#1e242b;border:1px solid rgba(30,36,43,0.14);'
        + 'border-radius:16px;padding:14px 18px;box-shadow:0 18px 44px -12px rgba(15,25,45,0.28);'
        + 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;font-family:inherit}'
        + '[data-theme="dark"] .az-cookie-bar{background:rgba(22,28,38,0.97);color:#e2e8f0;border-color:rgba(148,163,184,0.22)}'
        + '.az-cookie-txt{flex:1;min-width:240px;display:flex;align-items:flex-start;gap:10px}'
        + '.az-cookie-ico{width:20px;height:20px;flex-shrink:0;margin-top:2px;color:#007aff}'
        + '.az-cookie-txt strong{display:block;font-size:.86rem;margin-bottom:2px}'
        + '.az-cookie-txt p{margin:0;font-size:.76rem;line-height:1.45;opacity:.82}'
        + '.az-cookie-txt a{color:#007aff;text-decoration:underline;font-weight:600}'
        + '.az-cookie-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
        + '.az-cookie-btn{padding:8px 13px;border-radius:10px;font-size:.78rem;font-weight:700;cursor:pointer;border:1px solid rgba(30,36,43,0.16);background:transparent;color:inherit}'
        + '[data-theme="dark"] .az-cookie-btn{border-color:rgba(148,163,184,0.28)}'
        + '.az-cookie-btn--pri{background:#007aff;border-color:#007aff;color:#ffffff}'
        + '.az-cookie-btn:hover{opacity:.9}';
      document.head.appendChild(st);
    }

    const path = location.pathname || '';
    const isSubDir = /\/(klassenarbeiten|deutsch-a1-c1|fuererschein|furerschein|lid|quellen|Deutsch_a1-c1)\//i.test(path);
    const rootPrefix = document.documentElement.getAttribute('data-root') || (isSubDir ? '../' : './');
    const legalHref = rootPrefix + 'rechtliches.html';
    const seoLang = document.documentElement.getAttribute('data-seo-lang');
    const vi = seoLang ? seoLang !== 'de' : (getSavedLang() === 'vi');

    const bar = document.createElement('div');
    bar.id = 'azubiCookieBanner';
    bar.className = 'az-cookie-bar';
    bar.setAttribute('role', 'dialog');
    bar.setAttribute('aria-label', vi ? 'Thông báo quyền riêng tư & Cookie' : 'Datenschutz- und Speicherhinweis');
    bar.innerHTML = ''
      + '<div class="az-cookie-txt">'
      + '  <svg class="az-cookie-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
      + '  <div>'
      + '    <strong>' + (vi ? 'Quyền riêng tư &amp; Bộ nhớ cục bộ (DSGVO)' : 'Datenschutz &amp; Lokaler Speicher (DSGVO)') + '</strong>'
      + '    <p>' + (vi
        ? 'AzubiHub chỉ dùng bộ nhớ cục bộ cần thiết (đăng nhập, tiến độ học, ghi chú) và tài nguyên hiển thị tùy chọn. Không quảng cáo, không theo dõi. '
        : 'AzubiHub nutzt technisch notwendigen lokalen Speicher (Anmeldung, Lernstand, Notizen) sowie optionale Medien (Schriften, 3D-Sticker). Keine Werbung, kein Tracking. ')
      + '<a href="' + legalHref + '">' + (vi ? 'Impressum &amp; Bảo mật' : 'Impressum &amp; Datenschutz') + '</a></p>'
      + '  </div>'
      + '</div>'
      + '<div class="az-cookie-acts">'
      + '  <button type="button" class="az-cookie-btn" data-consent="essential">' + (vi ? 'Chỉ cần thiết' : 'Nur Notwendig') + '</button>'
      + '  <button type="button" class="az-cookie-btn az-cookie-btn--pri" data-consent="all">' + (vi ? 'Chấp nhận tất cả' : 'Alle akzeptieren') + '</button>'
      + '</div>';

    document.body.appendChild(bar);
    bar.querySelectorAll('[data-consent]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const level = btn.getAttribute('data-consent') || 'essential';
        try { localStorage.setItem(CONSENT_KEY, JSON.stringify({ level: level, ts: Date.now() })); } catch (_) {}
        bar.remove();
      });
    });
  }

  function boot() {
    injectOrbs();
    syncStudyFocusMode();
    const isMain = !!document.getElementById('appPage') && !!document.getElementById('v-home');
    if (isMain) {
      initMainSidebar();
    } else {
      initStandaloneFloatBar();
    }
    initPrivacyBanner(false);
  }

  w.AzubiLang = {
    get: getSavedLang,
    set: function (l) { applyLangImmediate(l, true); },
    toggle: toggleLang,
    t: t,
    isVi: function () { return getSavedLang() === 'vi'; }
  };

  w.CirrelShell = {
    toggleTheme: toggleTheme,
    applyTheme: applyThemeImmediate,
    toggleLang: toggleLang,
    setLang: function (l) { applyLangImmediate(l, true); },
    getLang: getSavedLang,
    syncAccount: syncSidebarAccount,
    syncNav: syncMainSidebarActive,
    openPrivacyBanner: function () { initPrivacyBanner(true); }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
