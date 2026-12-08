/* ==========================================================================
   AzubiHub · Personal Profile Controller
   Learned Progress · AzubiNotes & Berichtsheft · Bookmarks · File Uploads
   ========================================================================== */
(function (w) {
  'use strict';

  const FILES_DB_NAME = 'AzubiProfileFilesDB';
  const FILES_STORE = 'files';

  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let _toastTimer = null;
  function toast(msg) {
    const el = document.getElementById('prToast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 2400);
  }

  function currentUser() {
    const acct = w.LearnDB && w.LearnDB.authGetAccount ? w.LearnDB.authGetAccount() : null;
    const player = (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) || (acct && acct.username) || '';
    return { player: player, acct: acct };
  }

  /* ===== IndexedDB for User Uploaded PDFs & Images ===== */
  function openFilesDB() {
    return new Promise(function (resolve, reject) {
      if (!w.indexedDB) { reject(new Error('No IDB')); return; }
      const req = w.indexedDB.open(FILES_DB_NAME, 1);
      req.onupgradeneeded = function (e) {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(FILES_STORE)) {
          db.createObjectStore(FILES_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  async function listUploadedFiles(owner) {
    try {
      const db = await openFilesDB();
      return await new Promise(function (resolve, reject) {
        const tx = db.transaction(FILES_STORE, 'readonly');
        const req = tx.objectStore(FILES_STORE).getAll();
        req.onsuccess = function () {
          const all = req.result || [];
          resolve(all.filter(function (f) { return !owner || f.owner === owner; }).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); }));
        };
        req.onerror = function () { reject(req.error); };
      });
    } catch (_) {
      return [];
    }
  }

  async function saveUploadedFile(rec) {
    const db = await openFilesDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(FILES_STORE, 'readwrite');
      tx.objectStore(FILES_STORE).put(rec);
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error); };
    });
  }

  async function deleteUploadedFile(id) {
    const db = await openFilesDB();
    return new Promise(function (resolve, reject) {
      const tx = db.transaction(FILES_STORE, 'readwrite');
      tx.objectStore(FILES_STORE).delete(id);
      tx.oncomplete = resolve;
      tx.onerror = function () { reject(tx.error); };
    });
  }

  /* ===== Bookmarks (Saved Materials per User) ===== */
  function bookmarkKey(user) {
    return 'azubi_saved_items_' + (user || 'guest').toLowerCase();
  }

  function loadBookmarks(user) {
    try {
      const raw = localStorage.getItem(bookmarkKey(user));
      return raw ? JSON.parse(raw) : [];
    } catch (_) { return []; }
  }

  function saveBookmarks(user, list) {
    try { localStorage.setItem(bookmarkKey(user), JSON.stringify(list)); } catch (_) {}
  }

  /* ===== Render Profile Header & KPIs ===== */
  async function renderHeader() {
    const u = currentUser();
    const nameEl = document.getElementById('prName');
    const avEl = document.getElementById('prAvatar');
    const metaEl = document.getElementById('prMeta');

    if (!u.player) {
      if (nameEl) nameEl.textContent = 'Chưa đăng nhập';
      if (avEl) avEl.textContent = '?';
      if (metaEl) metaEl.innerHTML = '<span class="pr-pill">Khách</span>';
      return;
    }

    if (nameEl) nameEl.textContent = u.player;
    if (avEl) {
      if (u.acct && u.acct.avatar) {
        avEl.innerHTML = '<img src="' + esc(u.acct.avatar) + '" alt="Avatar">';
      } else {
        avEl.textContent = u.player.slice(0, 2).toUpperCase();
      }
    }

    const providerLbl = (u.acct && u.acct.provider === 'google') ? 'Google Account' : 'Tài khoản mật khẩu';
    const emailHtml = (u.acct && u.acct.email) ? '<span class="pr-pill">' + esc(u.acct.email) + '</span>' : '';
    if (metaEl) metaEl.innerHTML = '<span class="pr-pill">' + providerLbl + '</span>' + emailHtml;

    const streak = localStorage.getItem('azubi_streak') || '1';
    const elStreak = document.getElementById('kpiStreak');
    if (elStreak) elStreak.textContent = streak + ' ngày';

    // Load Cloud History from Supabase
    if (w.LearnDB && w.LearnDB.loadPlayerHistory) {
      try {
        const hist = await w.LearnDB.loadPlayerHistory(u.player);
        const prof = hist.profile || {};
        const qs = hist.quizzes || [];
        const totalSec = Number(prof.total_duration_sec) || 0;
        const timeTxt = w.LearnDB.formatDuration ? w.LearnDB.formatDuration(totalSec) : Math.round(totalSec / 60) + 'm';
        document.getElementById('kpiTime').textContent = timeTxt || '0s';
        document.getElementById('kpiQuizzes').textContent = String(qs.length);
        document.getElementById('kpiLast').textContent = qs[0] ? (qs[0].pct + '%') : '—';
        renderLearnedPanel(qs);
      } catch (_) {
        renderLearnedPanel([]);
      }
    }
  }

  /* ===== Tab 1: Learned Lessons & Quiz History ===== */
  function renderLearnedPanel(quizzes) {
    const host = document.getElementById('prLearnedList');
    if (!host) return;

    const doneThemes = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (/^(bfk1_status|fach_status)/.test(k || '')) {
          const obj = JSON.parse(localStorage.getItem(k) || '{}');
          Object.keys(obj).forEach(function (tid) {
            if (obj[tid] === 2) doneThemes.push({ id: tid, src: k });
          });
        }
      }
    } catch (_) {}

    let html = '';
    if (doneThemes.length) {
      html += '<div style="margin-bottom:14px"><strong style="font-size:.86rem;color:var(--muted)">BÀI HỌC ĐÃ HOÀN THÀNH (' + doneThemes.length + ')</strong><div class="pr-list" style="margin-top:8px">';
      doneThemes.slice(0, 12).forEach(function (t) {
        html += '<div class="pr-row"><div class="pr-row__main"><b>' + esc(t.id) + '</b><span>Đã hoàn thành</span></div><a class="pr-btn pr-btn--sm" href="./index.html">Mở học →</a></div>';
      });
      html += '</div></div>';
    }

    html += '<strong style="font-size:.86rem;color:var(--muted)">LỊCH SỬ LÀM QUIZ (' + (quizzes ? quizzes.length : 0) + ')</strong>';
    if (!quizzes || !quizzes.length) {
      html += '<div class="pr-empty">Chưa có bài Quiz nào được lưu. Hãy làm thử một bài Quiz trên AzubiHub!</div>';
    } else {
      html += '<div class="pr-list" style="margin-top:8px">';
      quizzes.slice(0, 15).forEach(function (q) {
        html += '<div class="pr-row">'
          + '<div class="pr-row__main"><b>' + esc(q.subject || 'Quiz') + ' · ' + esc(q.quiz || '') + '</b>'
          + '<span>Ngày: ' + esc((q.at || '').slice(0, 10)) + ' · Lần thử: ' + (q.attempts || 1) + '</span></div>'
          + '<span class="pr-pill">' + (q.correct || 0) + '/' + (q.total || 0) + ' (' + (q.pct || 0) + '%)</span>'
          + '</div>';
      });
      html += '</div>';
    }
    host.innerHTML = html;
  }

  /* ===== Tab 2: AzubiNotes & Berichtsheft Overview ===== */
  async function renderWorkspacePanel() {
    const host = document.getElementById('prWorkspaceList');
    if (!host) return;
    let html = '';

    // Read AzubiNotes from IndexedDB
    let notebooks = [];
    try {
      const req = w.indexedDB.open('AzubiNotesDB', 1);
      notebooks = await new Promise(function (resolve) {
        req.onerror = function () { resolve([]); };
        req.onsuccess = function () {
          try {
            const db = req.result;
            if (!db.objectStoreNames.contains('appState')) { resolve([]); return; }
            const tx = db.transaction('appState', 'readonly');
            const g = tx.objectStore('appState').get('azubinotes_state_v2');
            g.onsuccess = function () { resolve((g.result && g.result.notebooks) || []); };
            g.onerror = function () { resolve([]); };
          } catch (_) { resolve([]); }
        };
      });
    } catch (_) {}

    html += '<div class="pr-sec-head"><h2>Sổ tay AzubiNotes (' + notebooks.length + ')</h2><a class="pr-btn pr-btn--sm pr-btn--primary" href="./notes.html">Mở AzubiNotes →</a></div>';
    if (!notebooks.length) {
      html += '<div class="pr-empty">Chưa có cuốn sổ tay nào. Mở AzubiNotes để bắt đầu ghi chú!</div>';
    } else {
      html += '<div class="pr-list" style="margin-bottom:18px">';
      notebooks.slice(0, 8).forEach(function (nb) {
        html += '<div class="pr-row"><div class="pr-row__main"><b>' + esc(nb.title) + '</b><span>' + ((nb.pages && nb.pages.length) || 1) + ' trang</span></div><a class="pr-btn pr-btn--sm" href="./notes.html">Mở sổ →</a></div>';
      });
      html += '</div>';
    }

    // Read Berichtsheft weeks
    let wkCount = 0;
    try {
      const raw = localStorage.getItem('azubi_ihk_berichtsheft_v2');
      if (raw) {
        const parsed = JSON.parse(raw);
        wkCount = Object.keys(parsed.weeks || {}).length;
      }
    } catch (_) {}

    html += '<div class="pr-sec-head" style="margin-top:16px"><h2>Berichtsheft (Đã tạo ' + wkCount + ' tuần)</h2><a class="pr-btn pr-btn--sm pr-btn--primary" href="./berichtsheft.html">Mở Berichtsheft →</a></div>';
    host.innerHTML = html;
  }

  /* ===== Tab 3: Saved Materials / Bookmarks ===== */
  function renderBookmarksPanel() {
    const u = currentUser();
    const list = loadBookmarks(u.player);
    const host = document.getElementById('prBookmarkList');
    if (!host) return;
    if (!list.length) {
      host.innerHTML = '<div class="pr-empty">Chưa có mục ghi nhớ nào. Thêm từ vựng, công thức hoặc link bài học cần ôn lại ở trên!</div>';
      return;
    }
    host.innerHTML = '<div class="pr-list">' + list.map(function (it) {
      return '<div class="pr-row">'
        + '<div class="pr-row__main"><b>' + esc(it.title) + '</b><span>' + esc(it.fach || 'Chung') + (it.note ? ' · ' + esc(it.note) : '') + '</span></div>'
        + '<div class="pr-row__actions"><button type="button" class="pr-btn pr-btn--sm pr-btn--danger" data-del-bm="' + esc(it.id) + '">Xóa</button></div>'
        + '</div>';
    }).join('') + '</div>';

    host.querySelectorAll('[data-del-bm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const id = btn.getAttribute('data-del-bm');
        const next = loadBookmarks(u.player).filter(function (x) { return x.id !== id; });
        saveBookmarks(u.player, next);
        renderBookmarksPanel();
        toast('Đã xóa mục đã lưu');
      });
    });
  }

  /* ===== Tab 4: Uploaded Files (PDF / Images) ===== */
  async function renderFilesPanel() {
    const u = currentUser();
    const files = await listUploadedFiles(u.player);
    const host = document.getElementById('prFilesList');
    if (!host) return;
    if (!files.length) {
      host.innerHTML = '<div class="pr-empty">Chưa có tài liệu tải lên. Chọn môn học rồi tải PDF hoặc ảnh chụp bài trên lớp lên kho cá nhân!</div>';
      return;
    }
    host.innerHTML = '<div class="pr-list">' + files.map(function (f) {
      const kb = Math.max(1, Math.round((f.size || 0) / 1024));
      return '<div class="pr-row">'
        + '<div class="pr-row__main"><b>' + esc(f.name) + '</b><span>' + esc(f.fach || 'Chung') + ' · ' + kb + ' KB</span></div>'
        + '<div class="pr-row__actions">'
        + '<button type="button" class="pr-btn pr-btn--sm" data-open-file="' + esc(f.id) + '">Xem / Tải</button>'
        + '<button type="button" class="pr-btn pr-btn--sm pr-btn--danger" data-del-file="' + esc(f.id) + '">Xóa</button>'
        + '</div></div>';
    }).join('') + '</div>';

    host.querySelectorAll('[data-open-file]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const f = files.find(function (x) { return x.id === btn.getAttribute('data-open-file'); });
        if (!f || !f.dataUrl) return;
        const a = document.createElement('a');
        a.href = f.dataUrl;
        a.download = f.name || 'document';
        a.target = '_blank';
        a.click();
      });
    });

    host.querySelectorAll('[data-del-file]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        if (!confirm('Xóa tài liệu này khỏi kho cá nhân?')) return;
        await deleteUploadedFile(btn.getAttribute('data-del-file'));
        renderFilesPanel();
        toast('Đã xóa tài liệu');
      });
    });
  }

  /* ===== Bind Events ===== */
  function bindEvents() {
    // Tabs
    document.querySelectorAll('[data-pr-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const t = btn.getAttribute('data-pr-tab');
        document.querySelectorAll('[data-pr-tab]').forEach(function (b) { b.classList.toggle('is-active', b.getAttribute('data-pr-tab') === t); });
        document.querySelectorAll('.pr-panel').forEach(function (p) { p.classList.toggle('is-active', p.id === 'panel-' + t); });
      });
    });

    // Theme toggle
    const themeBtn = document.getElementById('prThemeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', function (e) {
        if (w.CirrelShell && w.CirrelShell.toggleTheme) w.CirrelShell.toggleTheme(e);
      });
    }

    // Logout
    document.getElementById('prLogoutBtn').addEventListener('click', function () {
      if (!confirm('Đăng xuất khỏi tài khoản hiện tại?')) return;
      if (w.LearnDB && w.LearnDB.authLogout) w.LearnDB.authLogout();
      else if (w.LearnDB && w.LearnDB.clearPlayer) w.LearnDB.clearPlayer();
      location.href = './index.html';
    });

    // Change Password modal
    const pwModal = document.getElementById('prPwModal');
    document.getElementById('prChangePwBtn').addEventListener('click', function () {
      document.getElementById('prNewPass').value = '';
      pwModal.classList.add('is-open');
    });
    document.getElementById('prPwCancel').addEventListener('click', function () { pwModal.classList.remove('is-open'); });
    pwModal.addEventListener('click', function (e) { if (e.target === pwModal) pwModal.classList.remove('is-open'); });
    document.getElementById('prPwSave').addEventListener('click', async function () {
      const u = currentUser();
      const np = document.getElementById('prNewPass').value;
      if (!u.player) { toast('Bạn chưa đăng nhập'); return; }
      if (!np) { toast('Vui lòng nhập mật khẩu mới'); return; }
      try {
        await w.LearnDB.authChangePassword(u.player, np);
        pwModal.classList.remove('is-open');
        toast('Đã cập nhật mật khẩu mới');
      } catch (e) {
        toast('Lỗi: ' + (e.message || e));
      }
    });

    // Add Bookmark
    document.getElementById('prAddBmBtn').addEventListener('click', function () {
      const u = currentUser();
      const title = (document.getElementById('bmTitle').value || '').trim();
      const fach = document.getElementById('bmFach').value || 'Chung';
      const note = (document.getElementById('bmNote').value || '').trim();
      if (!title) { toast('Vui lòng nhập tiêu đề hoặc từ vựng cần lưu'); return; }
      const list = loadBookmarks(u.player);
      list.unshift({ id: 'bm_' + Date.now(), title: title, fach: fach, note: note, createdAt: Date.now() });
      saveBookmarks(u.player, list);
      document.getElementById('bmTitle').value = '';
      document.getElementById('bmNote').value = '';
      renderBookmarksPanel();
      toast('Đã lưu vào mục cá nhân');
    });

    // Upload File (PDF / Image)
    const fileInp = document.getElementById('prFileInput');
    document.getElementById('prUploadBtn').addEventListener('click', function () {
      fileInp.value = '';
      fileInp.click();
    });
    fileInp.addEventListener('change', function () {
      const file = fileInp.files[0];
      if (!file) return;
      if (file.size > 15 * 1024 * 1024) { toast('File tối đa 15 MB để đảm bảo tốc độ'); return; }
      const u = currentUser();
      const fach = document.getElementById('prFileFach').value || 'Chung';
      const reader = new FileReader();
      reader.onload = async function () {
        await saveUploadedFile({
          id: 'file_' + Date.now(),
          owner: u.player || 'guest',
          name: file.name,
          type: file.type || '',
          size: file.size || 0,
          fach: fach,
          dataUrl: reader.result,
          createdAt: Date.now()
        });
        renderFilesPanel();
        toast('Đã tải lên: ' + file.name);
      };
      reader.readAsDataURL(file);
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents();
    renderHeader();
    renderWorkspacePanel();
    renderBookmarksPanel();
    renderFilesPanel();
  });

})(window);
