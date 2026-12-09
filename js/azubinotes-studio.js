/* ==========================================================================
   AzubiNotes Studio Companion:
   - AzubiNotes "+ Neu" Popover
   - Text Document Editor (Aa, Table, Image, Audio, Print/PDF)
   - Flashcards Study Set (3D Flip, DE Audio, CSV/TSV Import + Preview + Export)
   - Floating Quick Audio Recorder Pill (MediaRecorder + Live Transcript)
   - Floating Timer Pill (+1 Min) + AzubiHub 6 Lo-Fi Café MP3 Player
   ========================================================================== */
(function (w) {
  'use strict';

  function isVi() { return !!(w.AzubiLang && w.AzubiLang.isVi && w.AzubiLang.isVi()); }
  function t(de, vi) { return isVi() ? vi : de; }
  function B() { return w.AzubiNotesBridge || null; }

  function svg(paths, size) {
    const s = size ? ' style="width:' + size + 'px;height:' + size + 'px"' : '';
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + s + '>' + paths + '</svg>';
  }

  const I = {
    book: svg('<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'),
    board: svg('<rect x="3" y="4" width="18" height="14" rx="2"/><circle cx="8" cy="9" r="1"/><circle cx="12" cy="9" r="1"/><circle cx="16" cy="9" r="1"/><circle cx="8" cy="13" r="1"/><circle cx="12" cy="13" r="1"/><circle cx="16" cy="13" r="1"/>'),
    doc: svg('<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="13" y2="17"/>'),
    imp: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
    mic: svg('<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="22"/>'),
    quick: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>'),
    cards: svg('<rect x="2" y="7" width="15" height="12" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-3"/>'),
    img: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>'),
    cam: svg('<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>'),
    folder: svg('<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'),
    back: svg('<path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/>'),
    table: svg('<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/>'),
    share: svg('<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><polyline points="16 6 12 2 8 6"/><line x1="12" y1="2" x2="12" y2="15"/>'),
    play: svg('<polygon points="6 4 20 12 6 20 6 4"/>'),
    pause: svg('<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>'),
    stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
    x: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>'),
    music: svg('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
    clock: svg('<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>'),
    vol: svg('<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>'),
    prev: svg('<polygon points="19 20 9 12 19 4 19 20"/><line x1="5" y1="19" x2="5" y2="5"/>'),
    next: svg('<polygon points="5 4 15 12 5 20 5 4"/><line x1="19" y1="5" x2="19" y2="19"/>'),
    shuffle: svg('<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/><line x1="4" y1="4" x2="9" y2="9"/>'),
    trash: svg('<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    plus: svg('<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>'),
    download: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>'),
    upload: svg('<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>'),
    transcript: svg('<rect x="3" y="4" width="13" height="16" rx="2"/><line x1="7" y1="9" x2="12" y2="9"/><line x1="7" y1="13" x2="11" y2="13"/><path d="M19 9v3a3 3 0 0 1-3 3"/><circle cx="19" cy="8" r="2"/>')
  };

  function ensureTargetFachId() {
    const b = B();
    if (!b) return null;
    const fid = b.getActiveFachId();
    if (fid) return fid;
    const st = b.getState();
    return st && st.years && st.years[0] && st.years[0].faecher && st.years[0].faecher[0]
      ? st.years[0].faecher[0].id
      : null;
  }

  /* ========================================================================
     1. AzubiNotes "+ NEU" POPOVER MENU (Screenshot 1)
     ======================================================================== */
  let newMenuEl = null;

  function ensureNewMenu() {
    if (newMenuEl) return newMenuEl;
    const el = document.createElement('div');
    el.id = 'anNewMenuPop';
    el.className = 'an-new-menu';
    document.body.appendChild(el);
    newMenuEl = el;
    document.addEventListener('click', function (e) {
      if (newMenuEl && newMenuEl.classList.contains('is-open')) {
        if (!newMenuEl.contains(e.target) && !e.target.closest('#anNewBookBtn') && !e.target.closest('#anEmptyNewBook')) {
          newMenuEl.classList.remove('is-open');
        }
      }
    });
    return el;
  }

  function closeNewMenu() {
    if (newMenuEl) newMenuEl.classList.remove('is-open');
  }

  function openNewMenu(anchorBtn) {
    const el = ensureNewMenu();
    const badge = '<span class="an-new-badge">' + t('NEU', 'MỚI') + '</span>';
    el.innerHTML = ''
      + '<div class="an-new-grid3">'
      + '  <button type="button" class="an-new-tile" data-nm="notebook">' + I.book + '<span>' + t('Notizbuch', 'Sổ ghi chép') + '</span></button>'
      + '  <button type="button" class="an-new-tile" data-nm="whiteboard">' + badge + I.board + '<span>' + t('Whiteboard', 'Bảng trắng') + '</span></button>'
      + '  <button type="button" class="an-new-tile" data-nm="textdoc">' + badge + I.doc + '<span>' + t('Text-Doc', 'TL vbản') + '</span></button>'
      + '</div>'
      + '<div class="an-new-grid2">'
      + '  <button type="button" class="an-new-tile an-new-tile--wide" data-nm="import">' + I.imp + '<span>' + t('Datei importieren', 'Nhập tệp') + '</span></button>'
      + '  <button type="button" class="an-new-tile an-new-tile--wide" data-nm="audio">' + I.mic + '<span>' + t('Schnellaufnahme', 'Ghi âm nhanh') + '</span></button>'
      + '</div>'
      + '<div class="an-new-list">'
      + '  <button type="button" class="an-new-row" data-nm="quick">' + I.quick + '<span>' + t('Schnellnotiz', 'Ghi chú nhanh') + '</span></button>'
      + '  <button type="button" class="an-new-row" data-nm="deck">' + I.cards + '<span>' + t('Lernkarten-Set (CSV)', 'Bộ thẻ học (CSV)') + '</span></button>'
      + '  <button type="button" class="an-new-row" data-nm="image">' + I.img + '<span>' + t('Bild', 'Hình ảnh') + '</span></button>'
      + '  <button type="button" class="an-new-row" data-nm="camera">' + I.cam + '<span>' + t('Foto / Scan', 'Chụp ảnh') + '</span></button>'
      + '</div>'
      + '<div class="an-new-list" style="margin-top:8px">'
      + '  <button type="button" class="an-new-row" data-nm="folder">' + I.folder + '<span>' + t('Ordner / Fach', 'Thư mục / Môn học') + '</span></button>'
      + '</div>';

    if (anchorBtn) {
      const r = anchorBtn.getBoundingClientRect();
      const popW = 320;
      const left = Math.max(12, Math.min(w.innerWidth - popW - 12, r.right - popW));
      const top = Math.min(w.innerHeight - 460, r.bottom + 8);
      el.style.left = left + 'px';
      el.style.top = Math.max(56, top) + 'px';
    }
    el.classList.add('is-open');

    el.querySelectorAll('[data-nm]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const act = btn.getAttribute('data-nm');
        closeNewMenu();
        const b = B();
        if (!b) return;
        if (act === 'notebook') { b.openNewBookModal(); }
        else if (act === 'whiteboard') { b.openNewWhiteboardModal(); }
        else if (act === 'textdoc') { createAndOpenTextDoc(); }
        else if (act === 'deck') { createAndOpenDeck(); }
        else if (act === 'quick') { b.createQuickNote(); }
        else if (act === 'audio') {
          createAndOpenLecture();
        }
        else if (act === 'import' || act === 'image') {
          const inp = document.getElementById('anFileInputBook');
          if (inp) { inp.value = ''; inp.click(); }
        }
        else if (act === 'camera') {
          const inp = document.getElementById('anFileInputCamera');
          if (inp) { inp.value = ''; inp.click(); }
        }
        else if (act === 'folder') { b.openAddFachModal(); }
      });
    });
  }

  /* ========================================================================
     2. TEXT DOCUMENT EDITOR OVERLAY (Screenshot 4)
     ======================================================================== */
  let activeDocId = null;
  let docOverlayEl = null;

  function ensureDocOverlay() {
    if (docOverlayEl) return docOverlayEl;
    const el = document.createElement('div');
    el.id = 'anDocOverlay';
    el.className = 'an-studio-overlay';
    el.innerHTML = ''
      + '<div class="an-doc-bar">'
      + '  <div class="an-doc-bar__left">'
      + '    <button type="button" class="an-doc-btn" id="anDocBack" title="Zurück">' + I.back + '</button>'
      + '    <span class="an-doc-crumb" id="anDocCrumb">Text-Dokument</span>'
      + '  </div>'
      + '  <div class="an-doc-bar__tools">'
      + '    <button type="button" class="an-doc-btn" data-dcmd="h1" title="Überschrift 1">H1</button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="h2" title="Überschrift 2">H2</button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="bold" title="Fett"><strong>B</strong></button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="italic" title="Kursiv"><em>I</em></button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="underline" title="Unterstrichen"><u>U</u></button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="list" title="Aufzählung">• Liste</button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="check" title="Checkliste">' + svg('<polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>') + '</button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="table" title="Tabelle einfügen">' + I.table + '</button>'
      + '    <button type="button" class="an-doc-btn" data-dcmd="img" title="Bild einfügen">' + I.img + '</button>'
      + '    <button type="button" class="an-doc-btn" id="anDocRecBtn" title="Sprachaufnahme">' + I.mic + '</button>'
      + '    <button type="button" class="an-doc-btn" id="anDocFocusBtn" title="Timer &amp; Lo-Fi Musik">' + I.clock + '</button>'
      + '  </div>'
      + '  <div class="an-doc-bar__right">'
      + '    <button type="button" class="an-doc-btn" id="anDocPrintBtn" title="Drucken / PDF">' + I.share + '</button>'
      + '  </div>'
      + '</div>'
      + '<div class="an-doc-stage">'
      + '  <div class="an-doc-sheet">'
      + '    <input type="text" id="anDocTitle" class="an-doc-title" placeholder="Unbenanntes Dokument...">'
      + '    <div id="anDocBody" class="an-doc-body" contenteditable="true" data-placeholder="Hier tippen, Tabellen oder Bilder einfügen..."></div>'
      + '  </div>'
      + '</div>'
      + '<input type="file" id="anDocImgFile" accept="image/*" style="display:none">';

    document.body.appendChild(el);
    docOverlayEl = el;

    document.getElementById('anDocBack').addEventListener('click', closeTextDoc);
    document.getElementById('anDocRecBtn').addEventListener('click', toggleAudioRecording);
    document.getElementById('anDocFocusBtn').addEventListener('click', toggleFocusPill);
    document.getElementById('anDocPrintBtn').addEventListener('click', printTextDoc);

    const titleEl = document.getElementById('anDocTitle');
    const bodyEl = document.getElementById('anDocBody');
    const crumbEl = document.getElementById('anDocCrumb');

    function persistDoc() {
      const b = B();
      if (!b || !activeDocId) return;
      const doc = b.getBook(activeDocId);
      if (!doc) return;
      doc.title = (titleEl.value || '').trim() || t('Unbenanntes Dokument', 'Tài liệu chưa đặt tên');
      doc.docHtml = bodyEl.innerHTML;
      doc.updatedAt = Date.now();
      if (crumbEl) crumbEl.textContent = doc.title;
      b.save(false);
    }

    titleEl.addEventListener('input', persistDoc);
    bodyEl.addEventListener('input', persistDoc);

    const imgInput = document.getElementById('anDocImgFile');
    imgInput.addEventListener('change', function () {
      const f = imgInput.files && imgInput.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = function () {
        bodyEl.focus();
        document.execCommand('insertHTML', false, '<p><img src="' + reader.result + '" style="max-width:100%;border-radius:10px;margin:8px 0"></p>');
        persistDoc();
      };
      reader.readAsDataURL(f);
    });

    el.querySelectorAll('[data-dcmd]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const cmd = btn.getAttribute('data-dcmd');
        bodyEl.focus();
        if (cmd === 'h1') document.execCommand('formatBlock', false, 'h2');
        else if (cmd === 'h2') document.execCommand('formatBlock', false, 'h3');
        else if (cmd === 'bold') document.execCommand('bold');
        else if (cmd === 'italic') document.execCommand('italic');
        else if (cmd === 'underline') document.execCommand('underline');
        else if (cmd === 'list') document.execCommand('insertUnorderedList');
        else if (cmd === 'check') document.execCommand('insertHTML', false, '<div class="an-doc-check"><input type="checkbox"> <span>Aufgabe...</span></div>');
        else if (cmd === 'table') {
          document.execCommand('insertHTML', false,
            '<table class="an-doc-tbl"><thead><tr><th>Begriff</th><th>Erklärung</th><th>Beispiel</th></tr></thead>'
            + '<tbody><tr><td>...</td><td>...</td><td>...</td></tr><tr><td>...</td><td>...</td><td>...</td></tr></tbody></table><p><br></p>');
        } else if (cmd === 'img') {
          imgInput.value = '';
          imgInput.click();
        }
        persistDoc();
      });
    });

    return el;
  }

  function createAndOpenTextDoc() {
    const b = B();
    const fid = ensureTargetFachId();
    if (!b || !fid) return;
    const now = Date.now();
    const doc = {
      id: b.uid('doc'),
      fachId: fid,
      kind: 'textdoc',
      title: t('Text-Dokument · ', 'Tài liệu · ') + b.fmtDate(now),
      docHtml: '<p></p>',
      audioClips: [],
      createdAt: now,
      updatedAt: now,
      pages: []
    };
    b.getState().notebooks.unshift(doc);
    b.save(true);
    openTextDoc(doc.id);
  }

  function openTextDoc(docId) {
    const b = B();
    if (!b) return;
    const doc = b.getBook(docId);
    if (!doc) return;
    activeDocId = docId;
    const el = ensureDocOverlay();
    document.getElementById('anDocTitle').value = doc.title || '';
    document.getElementById('anDocCrumb').textContent = doc.title || t('Text-Dokument', 'Tài liệu văn bản');
    document.getElementById('anDocBody').innerHTML = doc.docHtml || '<p></p>';
    el.classList.add('is-open');
    setTimeout(function () { document.getElementById('anDocBody').focus(); }, 60);
  }

  function closeTextDoc() {
    if (docOverlayEl) docOverlayEl.classList.remove('is-open');
    activeDocId = null;
    const b = B();
    if (b) { b.save(true); b.renderShelf(); }
  }

  function printTextDoc() {
    const b = B();
    const doc = b && activeDocId ? b.getBook(activeDocId) : null;
    if (!doc) return;
    const win = w.open('', '_blank', 'width=840,height=960');
    if (!win) { if (b) b.toast('Pop-up blockiert'); return; }
    win.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + b.esc(doc.title) + '</title>'
      + '<style>body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;max-width:740px;margin:36px auto;line-height:1.6;color:#0f172a;padding:0 20px}'
      + 'h1{font-size:1.8rem;margin-bottom:18px;border-bottom:2px solid #e2e8f0;padding-bottom:8px}'
      + 'table{width:100%;border-collapse:collapse;margin:12px 0}th,td{border:1px solid #cbd5e1;padding:8px 10px;text-align:left}'
      + 'img{max-width:100%;border-radius:8px}</style></head><body>'
      + '<h1>' + b.esc(doc.title) + '</h1>' + (doc.docHtml || '') + '</body></html>');
    win.document.close();
    setTimeout(function () { win.print(); }, 250);
  }

  /* ========================================================================
     3. FLASHCARDS STUDY SET OVERLAY WITH CSV / TSV IMPORT & EXPORT
     ======================================================================== */
  let activeDeckId = null;
  let deckOverlayEl = null;
  let deckTab = 'study'; // 'study' | 'manage'
  let studyIdx = 0;
  let isFlipped = false;
  let studyQueue = [];
  let pendingCsvRows = [];

  // RFC-4180 aware CSV / TSV parser supporting ',', ';', '\t'
  function parseCsvText(raw) {
    const text = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!text) return [];
    const firstLine = text.split('\n')[0] || '';
    const semi = (firstLine.match(/;/g) || []).length;
    const comma = (firstLine.match(/,/g) || []).length;
    const tab = (firstLine.match(/\t/g) || []).length;
    const delim = tab > 0 && tab >= semi && tab >= comma ? '\t' : (semi > comma ? ';' : ',');

    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (ch === '"') { inQuotes = false; }
        else { field += ch; }
      } else {
        if (ch === '"') { inQuotes = true; }
        else if (ch === delim) { row.push(field.trim()); field = ''; }
        else if (ch === '\n') { row.push(field.trim()); rows.push(row); row = []; field = ''; }
        else { field += ch; }
      }
    }
    if (field.length || row.length) { row.push(field.trim()); rows.push(row); }

    const parsed = [];
    rows.forEach(function (cols, idx) {
      if (!cols || cols.length < 2) return;
      const f = (cols[0] || '').trim();
      const bk = (cols[1] || '').trim();
      const nt = (cols[2] || '').trim();
      if (!f && !bk) return;
      // Auto-skip obvious header row
      if (idx === 0 && /^(front|vorderseite|frage|deutsch|de|term|begriff|mặt trước)$/i.test(f)
        && /^(back|rückseite|antwort|vietnamesisch|vi|definition|bedeutung|mặt sau)$/i.test(bk)) {
        return;
      }
      parsed.push({ front: f, back: bk, note: nt });
    });
    return parsed;
  }

  function ensureDeckOverlay() {
    if (deckOverlayEl) return deckOverlayEl;
    const el = document.createElement('div');
    el.id = 'anDeckOverlay';
    el.className = 'an-studio-overlay';
    el.innerHTML = ''
      + '<div class="an-doc-bar">'
      + '  <div class="an-doc-bar__left">'
      + '    <button type="button" class="an-doc-btn" id="anDeckBack" title="Zurück">' + I.back + '</button>'
      + '    <input type="text" id="anDeckTitleInp" class="an-deck-title-inp" placeholder="Lernkarten-Set...">'
      + '  </div>'
      + '  <div class="an-deck-tabs">'
      + '    <button type="button" class="an-deck-tab is-active" data-dtab="study">' + t('Lernen', 'Học lật thẻ') + '</button>'
      + '    <button type="button" class="an-deck-tab" data-dtab="manage">' + t('Karten & CSV', 'Thẻ & Nhập CSV') + '</button>'
      + '  </div>'
      + '  <div class="an-doc-bar__right">'
      + '    <button type="button" class="an-doc-btn" id="anDeckFocusBtn" title="Timer &amp; Lo-Fi Musik">' + I.clock + '</button>'
      + '  </div>'
      + '</div>'
      + '<div class="an-deck-body" id="anDeckBody"></div>'
      + '<input type="file" id="anCsvFileInput" accept=".csv,.tsv,.txt,text/csv,text/plain" style="display:none">';

    document.body.appendChild(el);
    deckOverlayEl = el;

    document.getElementById('anDeckBack').addEventListener('click', closeDeck);
    document.getElementById('anDeckFocusBtn').addEventListener('click', toggleFocusPill);
    document.getElementById('anDeckTitleInp').addEventListener('input', function (e) {
      const b = B();
      const dk = b && activeDeckId ? b.getBook(activeDeckId) : null;
      if (!dk) return;
      dk.title = e.target.value.trim() || t('Lernkarten-Set', 'Bộ thẻ học');
      dk.updatedAt = Date.now();
      b.save(false);
    });

    el.querySelectorAll('[data-dtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        deckTab = btn.getAttribute('data-dtab') || 'study';
        el.querySelectorAll('[data-dtab]').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
        renderDeckBody();
      });
    });

    document.getElementById('anCsvFileInput').addEventListener('change', function (e) {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      const reader = new FileReader();
      reader.onload = function () {
        pendingCsvRows = parseCsvText(reader.result || '');
        if (!pendingCsvRows.length) {
          const b = B();
          if (b) b.toast(t('Keine gültigen CSV-Zeilen gefunden (Format: Frage;Antwort)', 'Không đọc được dòng CSV hợp lệ (định dạng: Mặt trước,Mặt sau)'));
        }
        renderDeckBody();
      };
      reader.readAsText(f, 'UTF-8');
    });

    return el;
  }

  function createAndOpenDeck() {
    const b = B();
    const fid = ensureTargetFachId();
    if (!b || !fid) return;
    const now = Date.now();
    const deck = {
      id: b.uid('dk'),
      fachId: fid,
      kind: 'deck',
      title: t('Lernkarten · ', 'Bộ thẻ học · ') + b.fmtDate(now),
      cards: [
        { id: b.uid('c'), front: 'das Mise en Place', back: 'Chuẩn bị đầy đủ dụng cụ & nguyên liệu trước giờ phục vụ', note: 'LF 1 · Küche & Service', box: 0 },
        { id: b.uid('c'), front: 'das FIFO-Prinzip', back: 'First In – First Out (Hàng nhập trước xuất trước)', note: 'LF 2 · Lagerhaltung', box: 0 }
      ],
      createdAt: now,
      updatedAt: now,
      pages: []
    };
    b.getState().notebooks.unshift(deck);
    b.save(true);
    openDeck(deck.id, 'manage');
  }

  function openDeck(deckId, initialTab) {
    const b = B();
    if (!b) return;
    const dk = b.getBook(deckId);
    if (!dk) return;
    activeDeckId = deckId;
    deckTab = initialTab || ((dk.cards && dk.cards.length) ? 'study' : 'manage');
    pendingCsvRows = [];
    studyQueue = (dk.cards || []).slice();
    studyIdx = 0;
    isFlipped = false;

    const el = ensureDeckOverlay();
    document.getElementById('anDeckTitleInp').value = dk.title || '';
    el.querySelectorAll('[data-dtab]').forEach(function (btn) {
      btn.classList.toggle('is-active', btn.getAttribute('data-dtab') === deckTab);
    });
    el.classList.add('is-open');
    renderDeckBody();
  }

  function closeDeck() {
    if (deckOverlayEl) deckOverlayEl.classList.remove('is-open');
    activeDeckId = null;
    const b = B();
    if (b) { b.save(true); b.renderShelf(); }
  }

  function speakGerman(text) {
    if (!w.speechSynthesis || !text) return;
    try {
      w.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE';
      u.rate = 0.92;
      w.speechSynthesis.speak(u);
    } catch (_) {}
  }

  function downloadCsvFile(filename, content) {
    const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 300);
  }

  function renderDeckBody() {
    const b = B();
    const host = document.getElementById('anDeckBody');
    const dk = b && activeDeckId ? b.getBook(activeDeckId) : null;
    if (!host || !dk || !b) return;
    dk.cards = dk.cards || [];

    if (deckTab === 'study') {
      if (!dk.cards.length) {
        host.innerHTML = '<div class="an-deck-empty">'
          + I.cards
          + '<strong>' + t('Noch keine Lernkarten', 'Chưa có thẻ học nào') + '</strong>'
          + '<p>' + t('Wechsle zu „Karten & CSV“, um Karten manuell hinzuzufügen oder eine CSV-Datei zu importieren.', 'Chuyển sang tab „Thẻ & Nhập CSV“ để thêm thẻ hoặc nhập nhanh từ file CSV.') + '</p>'
          + '<button type="button" class="an-btn an-btn--primary" id="anGoManageBtn">' + I.upload + '<span>' + t('CSV importieren / Karten hinzufügen', 'Nhập CSV / Thêm thẻ') + '</span></button>'
          + '</div>';
        const gBtn = document.getElementById('anGoManageBtn');
        if (gBtn) gBtn.addEventListener('click', function () {
          deckTab = 'manage';
          deckOverlayEl.querySelectorAll('[data-dtab]').forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-dtab') === 'manage'); });
          renderDeckBody();
        });
        return;
      }

      if (!studyQueue.length) studyQueue = dk.cards.slice();
      if (studyIdx >= studyQueue.length) studyIdx = 0;
      const card = studyQueue[studyIdx];
      const mastered = dk.cards.filter(function (c) { return (c.box || 0) >= 2; }).length;
      const pct = Math.round((mastered / dk.cards.length) * 100);

      host.innerHTML = '<div class="an-study-wrap">'
        + '<div class="an-study-top">'
        + '  <span>' + (studyIdx + 1) + ' / ' + studyQueue.length + ' · ' + mastered + '/' + dk.cards.length + ' ' + t('gewusst', 'đã thuộc') + ' (' + pct + '%)</span>'
        + '  <div class="an-study-top-btns">'
        + '    <button type="button" class="an-btn" id="anDeckSpeakBtn">' + I.vol + '<span>' + t('Vorlesen (DE)', 'Đọc (DE)') + '</span></button>'
        + '    <button type="button" class="an-btn" id="anDeckShuffleBtn">' + I.shuffle + '<span>' + t('Mischen', 'Xáo trộn') + '</span></button>'
        + '  </div>'
        + '</div>'
        + '<div class="an-study-progress"><div style="width:' + pct + '%"></div></div>'
        + '<div class="an-flip-scene" id="anFlipScene">'
        + '  <div class="an-flip-card' + (isFlipped ? ' is-flipped' : '') + '">'
        + '    <div class="an-flip-face an-flip-face--front">'
        + '      <span class="an-flip-lbl">' + t('VORDERSEITE · KLICKEN ZUM UMDREHEN', 'MẶT TRƯỚC · BẤM ĐỂ LẬT THẺ') + '</span>'
        + '      <div class="an-flip-text">' + b.esc(card.front) + '</div>'
        + (card.note ? '<div class="an-flip-note">' + b.esc(card.note) + '</div>' : '')
        + '    </div>'
        + '    <div class="an-flip-face an-flip-face--back">'
        + '      <span class="an-flip-lbl">' + t('RÜCKSEITE / ANTWORT', 'MẶT SAU / ĐÁP ÁN') + '</span>'
        + '      <div class="an-flip-text">' + b.esc(card.back) + '</div>'
        + (card.note ? '<div class="an-flip-note">' + b.esc(card.note) + '</div>' : '')
        + '    </div>'
        + '  </div>'
        + '</div>'
        + '<div class="an-study-actions">'
        + '  <button type="button" class="an-rate-btn an-rate-btn--again" data-rate="0">' + t('Nochmal', 'Quên · Học lại') + '</button>'
        + '  <button type="button" class="an-rate-btn an-rate-btn--hard" data-rate="1">' + t('Schwer', 'Hơi khó') + '</button>'
        + '  <button type="button" class="an-rate-btn an-rate-btn--good" data-rate="2">' + t('Gewusst', 'Đã thuộc') + '</button>'
        + '</div>'
        + '</div>';

      document.getElementById('anFlipScene').addEventListener('click', function () {
        isFlipped = !isFlipped;
        const fc = host.querySelector('.an-flip-card');
        if (fc) fc.classList.toggle('is-flipped', isFlipped);
      });
      document.getElementById('anDeckSpeakBtn').addEventListener('click', function () { speakGerman(card.front); });
      document.getElementById('anDeckShuffleBtn').addEventListener('click', function () {
        studyQueue = dk.cards.slice().sort(function () { return Math.random() - 0.5; });
        studyIdx = 0;
        isFlipped = false;
        renderDeckBody();
      });
      host.querySelectorAll('[data-rate]').forEach(function (rb) {
        rb.addEventListener('click', function () {
          const box = Number(rb.getAttribute('data-rate'));
          card.box = box;
          if (box === 0 && studyQueue.length > 1) {
            studyQueue.push(card);
          }
          studyIdx = (studyIdx + 1) % studyQueue.length;
          isFlipped = false;
          dk.updatedAt = Date.now();
          b.save(false);
          renderDeckBody();
        });
      });
      return;
    }

    // TAB 2: MANAGE CARDS & CSV IMPORT / EXPORT
    let previewHtml = '';
    if (pendingCsvRows.length) {
      previewHtml = '<div class="an-csv-preview">'
        + '<div class="an-csv-preview__head">'
        + '  <strong>' + t('CSV-Vorschau: ', 'Xem trước CSV: ') + pendingCsvRows.length + ' ' + t('Karten erkannt', 'thẻ nhận diện được') + '</strong>'
        + '  <div style="display:flex;gap:8px">'
        + '    <button type="button" class="an-btn" id="anCsvCancelBtn">' + t('Abbrechen', 'Huỷ') + '</button>'
        + '    <button type="button" class="an-btn an-btn--primary" id="anCsvCommitBtn">' + t('Alle importieren', 'Nhập tất cả') + ' (' + pendingCsvRows.length + ')</button>'
        + '  </div>'
        + '</div>'
        + '<table class="an-csv-tbl"><thead><tr><th>' + t('Vorderseite', 'Mặt trước') + '</th><th>' + t('Rückseite', 'Mặt sau') + '</th><th>' + t('Notiz', 'Ghi chú') + '</th></tr></thead><tbody>'
        + pendingCsvRows.slice(0, 8).map(function (r) {
          return '<tr><td>' + b.esc(r.front) + '</td><td>' + b.esc(r.back) + '</td><td>' + b.esc(r.note || '') + '</td></tr>';
        }).join('')
        + (pendingCsvRows.length > 8 ? '<tr><td colspan="3" style="text-align:center;opacity:.65">... +' + (pendingCsvRows.length - 8) + ' weitere Zeilen</td></tr>' : '')
        + '</tbody></table></div>';
    }

    const listHtml = dk.cards.map(function (c, idx) {
      return '<div class="an-card-row">'
        + '<span class="an-card-num">' + (idx + 1) + '</span>'
        + '<div class="an-card-cols"><strong>' + b.esc(c.front) + '</strong><span>' + b.esc(c.back) + '</span>' + (c.note ? '<em>' + b.esc(c.note) + '</em>' : '') + '</div>'
        + '<button type="button" class="an-book__del" data-del-card="' + b.esc(c.id) + '" title="Löschen">' + I.trash + '</button>'
        + '</div>';
    }).join('');

    host.innerHTML = '<div class="an-manage-wrap">'
      + '<div class="an-csv-box">'
      + '  <div class="an-csv-box__head">'
      + '    <div><strong>' + t('CSV / TSV Import & Export', 'Nhập & Xuất file CSV / TSV') + '</strong>'
      + '    <p>' + t('Unterstützt Komma (,), Semikolon (Excel DE ;) und Tab (Quizlet/Anki): Vorderseite;Rückseite;Notiz', 'Hỗ trợ dấu phẩy (,), chấm phẩy (Excel Đức ;) và Tab (Quizlet/Anki): Mặt trước,Mặt sau,Ghi chú') + '</p></div>'
      + '    <div class="an-csv-actions">'
      + '      <button type="button" class="an-btn an-btn--primary" id="anCsvPickFileBtn">' + I.upload + '<span>' + t('CSV-Datei wählen', 'Chọn file CSV') + '</span></button>'
      + '      <button type="button" class="an-btn" id="anCsvSampleBtn">' + I.download + '<span>' + t('Beispiel-CSV', 'File CSV mẫu') + '</span></button>'
      + '      <button type="button" class="an-btn" id="anCsvExportBtn">' + I.share + '<span>' + t('CSV exportieren', 'Xuất CSV') + '</span></button>'
      + '    </div>'
      + '  </div>'
      + '  <div class="an-csv-paste">'
      + '    <textarea id="anCsvPasteArea" rows="3" placeholder="' + t('Oder direkt einfügen (eine Karte pro Zeile, getrennt mit ; oder , oder Tab):&#10;der Gast;Khách hàng;LF 1&#10;die Rechnung;Hóa đơn;Service', 'Hoặc dán trực tiếp (mỗi dòng 1 thẻ, cách bằng dấu ; hoặc , hoặc Tab):&#10;der Gast;Khách hàng;LF 1&#10;die Rechnung;Hóa đơn;Service') + '"></textarea>'
      + '    <button type="button" class="an-btn" id="anCsvParsePasteBtn">' + t('Vorschau prüfen', 'Xem trước CSV') + '</button>'
      + '  </div>'
      + previewHtml
      + '</div>'
      + '<div class="an-add-card-form">'
      + '  <input type="text" id="anNewCardFront" placeholder="' + t('Vorderseite (Deutsch / Frage)', 'Mặt trước (Tiếng Đức / Câu hỏi)') + '">'
      + '  <input type="text" id="anNewCardBack" placeholder="' + t('Rückseite (Vietnamesisch / Antwort)', 'Mặt sau (Tiếng Việt / Đáp án)') + '">'
      + '  <input type="text" id="anNewCardNote" placeholder="' + t('Notiz (optional)', 'Ghi chú (tuỳ chọn)') + '">'
      + '  <button type="button" class="an-btn an-btn--primary" id="anAddCardBtn">' + I.plus + '<span>' + t('Karte', 'Thêm thẻ') + '</span></button>'
      + '</div>'
      + '<div class="an-card-list">' + (listHtml || '<div style="padding:18px;text-align:center;opacity:.6;font-size:.84rem">' + t('Noch keine Karten vorhanden.', 'Chưa có thẻ nào.') + '</div>') + '</div>'
      + '</div>';

    document.getElementById('anCsvPickFileBtn').addEventListener('click', function () {
      const inp = document.getElementById('anCsvFileInput');
      if (inp) { inp.value = ''; inp.click(); }
    });
    document.getElementById('anCsvSampleBtn').addEventListener('click', function () {
      downloadCsvFile('azubihub-lernkarten-beispiel.csv',
        'Vorderseite;Rückseite;Notiz\ndas Mise en Place;Chuẩn bị dụng cụ & nguyên liệu;LF 1\ndas FIFO-Prinzip;Nhập trước xuất trước;LF 2\ndie HACCP-Regel;Kiểm soát vệ sinh an toàn thực phẩm;Hygiene\n');
    });
    document.getElementById('anCsvExportBtn').addEventListener('click', function () {
      const lines = ['Vorderseite;Rückseite;Notiz'].concat(dk.cards.map(function (c) {
        function q(s) { return '"' + String(s || '').replace(/"/g, '""') + '"'; }
        return q(c.front) + ';' + q(c.back) + ';' + q(c.note || '');
      }));
      downloadCsvFile((dk.title || 'lernkarten').replace(/[^\w\-äöüÄÖÜß]+/g, '_') + '.csv', lines.join('\n'));
      b.toast(t('CSV exportiert', 'Đã xuất file CSV'));
    });
    document.getElementById('anCsvParsePasteBtn').addEventListener('click', function () {
      const ta = document.getElementById('anCsvPasteArea');
      pendingCsvRows = parseCsvText(ta ? ta.value : '');
      if (!pendingCsvRows.length) b.toast(t('Bitte mindestens 1 Zeile im Format Frage;Antwort eingeben', 'Nhập ít nhất 1 dòng dạng Mặt trước;Mặt sau'));
      renderDeckBody();
    });
    const cCancel = document.getElementById('anCsvCancelBtn');
    if (cCancel) cCancel.addEventListener('click', function () { pendingCsvRows = []; renderDeckBody(); });
    const cCommit = document.getElementById('anCsvCommitBtn');
    if (cCommit) cCommit.addEventListener('click', function () {
      pendingCsvRows.forEach(function (r) {
        dk.cards.push({ id: b.uid('c'), front: r.front, back: r.back, note: r.note || '', box: 0 });
      });
      const cnt = pendingCsvRows.length;
      pendingCsvRows = [];
      studyQueue = dk.cards.slice();
      dk.updatedAt = Date.now();
      b.save(true);
      b.toast(cnt + (isVi() ? ' thẻ đã được nhập từ CSV' : ' Karten aus CSV importiert'));
      renderDeckBody();
    });

    document.getElementById('anAddCardBtn').addEventListener('click', function () {
      const f = (document.getElementById('anNewCardFront').value || '').trim();
      const bk = (document.getElementById('anNewCardBack').value || '').trim();
      const nt = (document.getElementById('anNewCardNote').value || '').trim();
      if (!f || !bk) { b.toast(t('Vorder- und Rückseite ausfüllen', 'Nhập đủ Mặt trước và Mặt sau')); return; }
      dk.cards.push({ id: b.uid('c'), front: f, back: bk, note: nt, box: 0 });
      studyQueue = dk.cards.slice();
      dk.updatedAt = Date.now();
      b.save(true);
      renderDeckBody();
    });

    host.querySelectorAll('[data-del-card]').forEach(function (db) {
      db.addEventListener('click', function () {
        const cid = db.getAttribute('data-del-card');
        dk.cards = dk.cards.filter(function (x) { return x.id !== cid; });
        studyQueue = dk.cards.slice();
        dk.updatedAt = Date.now();
        b.save(true);
        renderDeckBody();
      });
    });
  }

  /* ========================================================================
     4. FLOATING QUICK AUDIO RECORDER PILL + TRANSCRIPT (Screenshot 5)
     ======================================================================== */
  let mediaRec = null;
  let recChunks = [];
  let recStart = 0;
  let recTimerId = null;
  let speechRec = null;
  let liveTranscript = '';
  let audioPillEl = null;
  let audioDrawerEl = null;
  let savedClips = [];

  function fmtSec(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  function ensureAudioUI() {
    if (!audioPillEl) {
      const pill = document.createElement('div');
      pill.id = 'anAudioPill';
      pill.className = 'an-audio-pill';
      pill.innerHTML = ''
        + '<button type="button" class="an-audio-pill__tr" id="anAudioDrawerBtn" title="Aufnahmen &amp; Transkript">' + I.transcript + '</button>'
        + '<span class="an-audio-pill__sep"></span>'
        + '<button type="button" class="an-audio-pill__stop" id="anAudioStopBtn" title="Aufnahme stoppen">' + I.stop + '</button>'
        + '<span class="an-audio-pill__time" id="anAudioTime">00:00</span>';
      document.body.appendChild(pill);
      audioPillEl = pill;
      document.getElementById('anAudioStopBtn').addEventListener('click', stopAudioRecording);
      document.getElementById('anAudioDrawerBtn').addEventListener('click', function () {
        if (audioDrawerEl) {
          audioDrawerEl.classList.toggle('is-open');
          renderAudioDrawer();
        }
      });
    }
    if (!audioDrawerEl) {
      const dr = document.createElement('div');
      dr.id = 'anAudioDrawer';
      dr.className = 'an-audio-drawer';
      document.body.appendChild(dr);
      audioDrawerEl = dr;
    }
  }

  function renderAudioDrawer() {
    if (!audioDrawerEl) return;
    const b = B();
    const esc = b ? b.esc : function (s) { return String(s || ''); };
    let clipsHtml = savedClips.map(function (c, i) {
      return '<div class="an-clip-item">'
        + '<div class="an-clip-head"><strong>' + esc(c.name) + '</strong><span>' + esc(c.dur) + '</span></div>'
        + (c.url ? '<audio controls src="' + c.url + '" style="width:100%;height:32px;margin-top:4px"></audio>' : '')
        + (c.transcript ? '<div class="an-clip-tr">' + esc(c.transcript) + '</div>' : '')
        + '</div>';
    }).join('');
    audioDrawerEl.innerHTML = ''
      + '<div class="an-audio-drawer__head">'
      + '  <strong>' + t('Sprachaufnahmen & Transkript', 'Bản ghi âm & Văn bản') + '</strong>'
      + '  <button type="button" class="an-audio-drawer__x" id="anAudioDrawerClose">' + I.x + '</button>'
      + '</div>'
      + (liveTranscript ? '<div class="an-clip-live"><small>Live:</small> ' + esc(liveTranscript)
        + ' <button type="button" class="an-btn" id="anInsertTrBtn" style="padding:3px 8px;font-size:.7rem;margin-top:6px">' + t('In Notiz einfügen', 'Chèn vào ghi chú') + '</button></div>' : '')
      + '<div class="an-clip-list">' + (clipsHtml || '<div style="opacity:.6;font-size:.78rem;padding:12px 0">' + t('Noch keine Aufnahmen gespeichert.', 'Chưa có bản ghi âm nào.') + '</div>') + '</div>';

    const closeBtn = document.getElementById('anAudioDrawerClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { audioDrawerEl.classList.remove('is-open'); });
    const insBtn = document.getElementById('anInsertTrBtn');
    if (insBtn) insBtn.addEventListener('click', function () {
      if (activeDocId) {
        const body = document.getElementById('anDocBody');
        if (body) body.innerHTML += '<p>' + esc(liveTranscript) + '</p>';
      } else if (b && b.insertTextIntoCurrentNote) {
        b.insertTextIntoCurrentNote(liveTranscript);
      }
      if (b) b.toast(t('Transkript eingefügt', 'Đã chèn nội dung ghi âm'));
    });
  }

  async function startAudioRecording() {
    ensureAudioUI();
    if (mediaRec && mediaRec.state === 'recording') return;
    liveTranscript = '';
    recChunks = [];
    recStart = Date.now();

    const b = B();
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && w.MediaRecorder) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        mediaRec = new MediaRecorder(stream);
        mediaRec.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
        mediaRec.onstop = function () {
          stream.getTracks().forEach(function (tr) { tr.stop(); });
          const blob = new Blob(recChunks, { type: mediaRec.mimeType || 'audio/webm' });
          const url = URL.createObjectURL(blob);
          const dur = fmtSec((Date.now() - recStart) / 1000);
          savedClips.unshift({ name: t('Aufnahme ', 'Ghi âm ') + (savedClips.length + 1), dur: dur, url: url, transcript: liveTranscript.trim() });
          renderAudioDrawer();
          if (audioDrawerEl) audioDrawerEl.classList.add('is-open');
        };
        mediaRec.start();
      } catch (err) {
        if (b) b.toast(t('Mikrofon nicht verfügbar – Demo-Timer gestartet', 'Không truy cập được micro – chạy chế độ đếm thử'));
      }
    }

    // Optional live SpeechRecognition transcript
    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SR) {
      try {
        speechRec = new SR();
        speechRec.lang = isVi() ? 'vi-VN' : 'de-DE';
        speechRec.continuous = true;
        speechRec.interimResults = true;
        speechRec.onresult = function (ev) {
          let txt = '';
          for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + ' ';
          liveTranscript = txt.trim();
          renderAudioDrawer();
        };
        speechRec.start();
      } catch (_) {}
    }

    audioPillEl.classList.add('is-open');
    const timeEl = document.getElementById('anAudioTime');
    clearInterval(recTimerId);
    recTimerId = setInterval(function () {
      if (timeEl) timeEl.textContent = fmtSec((Date.now() - recStart) / 1000);
    }, 500);
  }

  function stopAudioRecording() {
    clearInterval(recTimerId);
    if (mediaRec && mediaRec.state === 'recording') {
      try { mediaRec.stop(); } catch (_) {}
    } else {
      const dur = fmtSec((Date.now() - recStart) / 1000);
      savedClips.unshift({ name: t('Aufnahme ', 'Ghi âm ') + (savedClips.length + 1), dur: dur, url: '', transcript: liveTranscript.trim() });
      renderAudioDrawer();
      if (audioDrawerEl) audioDrawerEl.classList.add('is-open');
    }
    if (speechRec) { try { speechRec.stop(); } catch (_) {} speechRec = null; }
    if (audioPillEl) audioPillEl.classList.remove('is-open');
  }

  function toggleAudioRecording() {
    if (audioPillEl && audioPillEl.classList.contains('is-open')) stopAudioRecording();
    else startAudioRecording();
  }

  /* ========================================================================
     5. FLOATING TIMER PILL (+1 PHÚT) + AZUBIHUB 6 LO-FI CAFÉ MP3s (Screenshot 6)
     ======================================================================== */
  const LOFI_TRACKS = [
    { title: 'Stuttgart Morning Café', sub: 'Warme Rhodes-Akkorde · 76 BPM', src: './audio/focus/01-stuttgart-cafe.mp3' },
    { title: 'Rainy Window Lo-Fi', sub: 'Sanfter Café-Regen & Piano · 72 BPM', src: './audio/focus/02-rainy-lofi.mp3' },
    { title: 'Midnight Library Jazz', sub: 'Ruhiger Lo-Fi Jazz · 80 BPM', src: './audio/focus/03-midnight-jazz.mp3' },
    { title: 'Warm Espresso Beats', sub: 'Akustik-Gitarre & Chill Beat · 84 BPM', src: './audio/focus/04-espresso-beats.mp3' },
    { title: 'Soft Piano Focus', sub: 'Solo Felt-Piano ohne Drums · 68 BPM', src: './audio/focus/05-soft-piano.mp3' },
    { title: 'Evening Study Groove', sub: 'Warme Abend-Beats · 78 BPM', src: './audio/focus/06-evening-groove.mp3' }
  ];

  let focusPillEl = null;
  let focusPanelEl = null;
  let timerSec = 300; // default 05:00 like screenshot
  let timerRunning = false;
  let timerIv = null;
  let lofiAudio = null;
  let lofiIdx = 0;
  let lofiPlaying = false;
  let lofiVol = 0.72;
  let linkMusic = true;

  function playDoneChime() {
    try {
      const AC = w.AudioContext || w.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
      g.gain.setValueAtTime(0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.68);
    } catch (_) {}
  }

  function ensureLofiAudio() {
    if (!lofiAudio) {
      lofiAudio = new Audio(LOFI_TRACKS[lofiIdx].src);
      lofiAudio.loop = true;
      lofiAudio.volume = lofiVol;
    }
    return lofiAudio;
  }

  function toggleLofi(forcePlay) {
    const a = ensureLofiAudio();
    const shouldPlay = typeof forcePlay === 'boolean' ? forcePlay : !lofiPlaying;
    if (shouldPlay) {
      a.play().then(function () { lofiPlaying = true; syncFocusUI(); }).catch(function () {});
    } else {
      a.pause();
      lofiPlaying = false;
      syncFocusUI();
    }
  }

  function selectLofiTrack(idx) {
    lofiIdx = (idx + LOFI_TRACKS.length) % LOFI_TRACKS.length;
    const a = ensureLofiAudio();
    a.src = LOFI_TRACKS[lofiIdx].src;
    if (lofiPlaying) a.play().catch(function () {});
    syncFocusUI();
  }

  function ensureFocusUI() {
    if (!focusPillEl) {
      const pill = document.createElement('div');
      pill.id = 'anFocusPill';
      pill.className = 'an-focus-pill';
      pill.innerHTML = ''
        + '<button type="button" class="an-fp-play" id="anFpPlay" title="Start / Pause">' + I.play + '</button>'
        + '<button type="button" class="an-fp-plus" id="anFpPlus">+1 ' + t('Min', 'Phút') + '</button>'
        + '<button type="button" class="an-fp-time" id="anFpTimeBtn">'
        + '  <span class="an-fp-lbl">' + t('Timer', 'Hẹn giờ') + '</span>'
        + '  <strong id="anFpClock">05:00</strong>'
        + '</button>'
        + '<button type="button" class="an-fp-music" id="anFpMusicBtn" title="Lo-Fi Café Musik">' + I.music + '</button>'
        + '<button type="button" class="an-fp-close" id="anFpClose" title="Schließen">' + I.x + '</button>';
      document.body.appendChild(pill);
      focusPillEl = pill;

      document.getElementById('anFpPlay').addEventListener('click', toggleTimer);
      document.getElementById('anFpPlus').addEventListener('click', function () {
        timerSec += 60;
        syncFocusUI();
      });
      document.getElementById('anFpTimeBtn').addEventListener('click', function () {
        if (focusPanelEl) focusPanelEl.classList.toggle('is-open');
        renderFocusPanel();
      });
      document.getElementById('anFpMusicBtn').addEventListener('click', function () {
        if (focusPanelEl) focusPanelEl.classList.toggle('is-open');
        renderFocusPanel();
      });
      document.getElementById('anFpClose').addEventListener('click', function () {
        if (timerRunning) toggleTimer();
        if (lofiPlaying) toggleLofi(false);
        focusPillEl.classList.remove('is-open');
        if (focusPanelEl) focusPanelEl.classList.remove('is-open');
      });
    }
    if (!focusPanelEl) {
      const p = document.createElement('div');
      p.id = 'anFocusPanel';
      p.className = 'an-focus-panel';
      document.body.appendChild(p);
      focusPanelEl = p;
    }
  }

  function toggleTimer() {
    timerRunning = !timerRunning;
    if (timerRunning) {
      if (timerSec <= 0) timerSec = 300;
      if (linkMusic && !lofiPlaying) toggleLofi(true);
      clearInterval(timerIv);
      timerIv = setInterval(function () {
        if (timerSec > 0) {
          timerSec--;
          syncFocusUI();
        } else {
          timerRunning = false;
          clearInterval(timerIv);
          playDoneChime();
          const b = B();
          if (b) b.toast(t('Timer abgelaufen! Kurze Pause machen.', 'Hết giờ rồi! Nghỉ giải lao nhé.'));
          syncFocusUI();
        }
      }, 1000);
    } else {
      clearInterval(timerIv);
    }
    syncFocusUI();
  }

  function syncFocusUI() {
    if (!focusPillEl) return;
    const playBtn = document.getElementById('anFpPlay');
    const clock = document.getElementById('anFpClock');
    const musBtn = document.getElementById('anFpMusicBtn');
    if (playBtn) {
      playBtn.innerHTML = timerRunning ? I.pause : I.play;
      playBtn.classList.toggle('is-running', timerRunning);
    }
    if (clock) clock.textContent = fmtSec(timerSec);
    if (musBtn) musBtn.classList.toggle('is-playing', lofiPlaying);
    if (focusPanelEl && focusPanelEl.classList.contains('is-open')) renderFocusPanel();
  }

  function renderFocusPanel() {
    if (!focusPanelEl) return;
    const tr = LOFI_TRACKS[lofiIdx];
    focusPanelEl.innerHTML = ''
      + '<div class="an-fp-sec-lbl">' + t('Timer-Vorlagen', 'Mốc thời gian nhanh') + '</div>'
      + '<div class="an-fp-presets">'
      + [5, 15, 25, 50].map(function (m) {
        return '<button type="button" class="an-fp-pre" data-fmin="' + m + '">' + m + ' min</button>';
      }).join('')
      + '</div>'
      + '<div class="an-fp-sec-lbl" style="margin-top:12px">' + t('AzubiHub Lo-Fi Café Musik', 'Nhạc tập trung Lo-Fi Café') + '</div>'
      + '<div class="an-fp-now">'
      + '  <div class="an-fp-now-meta"><strong>' + tr.title + '</strong><span>' + tr.sub + '</span></div>'
      + '  <div class="an-fp-now-ctrl">'
      + '    <button type="button" id="anLofiPrev">' + I.prev + '</button>'
      + '    <button type="button" class="is-main" id="anLofiPlay">' + (lofiPlaying ? I.pause : I.play) + '</button>'
      + '    <button type="button" id="anLofiNext">' + I.next + '</button>'
      + '  </div>'
      + '</div>'
      + '<div class="an-fp-vol">' + I.vol + '<input type="range" id="anLofiVol" min="0" max="1" step="0.05" value="' + lofiVol + '"></div>'
      + '<label class="an-fp-link"><input type="checkbox" id="anLofiLink"' + (linkMusic ? ' checked' : '') + '><span>' + t('Musik automatisch mit Timer starten', 'Tự bật nhạc khi chạy hẹn giờ') + '</span></label>'
      + '<div class="an-fp-tracks">'
      + LOFI_TRACKS.map(function (x, i) {
        return '<button type="button" class="an-fp-track' + (i === lofiIdx ? ' is-active' : '') + '" data-lofi-i="' + i + '">'
          + '<span>' + (i + 1) + '. ' + x.title + '</span></button>';
      }).join('')
      + '</div>';

    focusPanelEl.querySelectorAll('[data-fmin]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        timerSec = Number(btn.getAttribute('data-fmin')) * 60;
        syncFocusUI();
      });
    });
    document.getElementById('anLofiPrev').addEventListener('click', function () { selectLofiTrack(lofiIdx - 1); });
    document.getElementById('anLofiNext').addEventListener('click', function () { selectLofiTrack(lofiIdx + 1); });
    document.getElementById('anLofiPlay').addEventListener('click', function () { toggleLofi(); });
    document.getElementById('anLofiVol').addEventListener('input', function (e) {
      lofiVol = Number(e.target.value);
      if (lofiAudio) lofiAudio.volume = lofiVol;
    });
    document.getElementById('anLofiLink').addEventListener('change', function (e) { linkMusic = e.target.checked; });
    focusPanelEl.querySelectorAll('[data-lofi-i]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        lofiPlaying = true;
        selectLofiTrack(Number(btn.getAttribute('data-lofi-i')));
      });
    });
  }

  function toggleFocusPill() {
    ensureFocusUI();
    const open = focusPillEl.classList.toggle('is-open');
    if (!open && focusPanelEl) focusPanelEl.classList.remove('is-open');
    syncFocusUI();
  }

  /* ========================================================================
     6. ON-DEVICE LECTURE RECORDER & SMART NOTE STUDIO (Notizen | Transkript)
     ======================================================================== */
  let activeLectureId = null;
  let meetOverlayEl = null;
  let meetTab = 'notes'; // 'notes' | 'transcript'
  let meetLang = 'de-DE';
  let meetRecording = false;
  let meetMediaRec = null;
  let meetChunks = [];
  let meetStream = null;
  let meetAudioCtx = null;
  let meetAnalyser = null;
  let meetRafId = null;
  let meetSpeech = null;
  let meetStartTs = 0;
  let meetTickId = null;
  let meetInterim = '';

  function autoExtractBullets(segments) {
    const allText = (segments || []).map(function (s) { return s.text || ''; }).join(' ').trim();
    if (!allText) return '';
    const sents = allText.split(/(?<=[.!?])\s+|\n+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length > 8; });
    const keyNums = [];
    const bullets = [];
    sents.forEach(function (s) {
      if (/\d+\s*(°C|%|Min|Stunden|Euro|€|g|kg|ml|l|Tag|Woche)/i.test(s) || /(wichtig|prüfung|merke|pflicht|gesetz|haccp|fifo|regel|temperatur)/i.test(s)) {
        keyNums.push('• ' + s);
      } else if (bullets.length < 8) {
        bullets.push('• ' + s);
      }
    });
    const out = [];
    if (keyNums.length) {
      out.push(t('Wichtige Fakten & Zahlen:', 'Ý trọng tâm & Số liệu:'));
      keyNums.slice(0, 8).forEach(function (k) { out.push(k); });
      out.push('');
    }
    if (bullets.length) {
      out.push(t('Kernpunkte aus dem Unterricht:', 'Nội dung chính bài giảng:'));
      bullets.forEach(function (x) { out.push(x); });
    }
    return out.join('\n').trim();
  }

  function ensureMeetOverlay() {
    if (meetOverlayEl) return meetOverlayEl;
    const el = document.createElement('div');
    el.id = 'anMeetOverlay';
    el.className = 'an-studio-overlay an-meet-overlay';
    el.innerHTML = ''
      + '<div class="an-meet-shell">'
      + '  <div class="an-meet-top">'
      + '    <button type="button" class="an-meet-icon" id="anMeetBack" title="Zurück">' + I.back + '</button>'
      + '    <div class="an-meet-top-acts">'
      + '      <select id="anMeetLang" class="an-meet-lang" title="Transkript-Sprache">'
      + '        <option value="de-DE">Deutsch (DE)</option>'
      + '        <option value="vi-VN">Tiếng Việt (VI)</option>'
      + '        <option value="en-US">English (EN)</option>'
      + '      </select>'
      + '      <button type="button" class="an-meet-chip" id="anMeetAutoBtn">' + t('Auto-Gliedern', 'Tự tách ý chính') + '</button>'
      + '      <button type="button" class="an-meet-chip" id="anMeetCopyBhBtn">' + t('→ Berichtsheft', '→ Berichtsheft') + '</button>'
      + '    </div>'
      + '  </div>'
      + '  <div class="an-meet-card">'
      + '    <input type="text" id="anMeetTitle" class="an-meet-title" placeholder="' + t('Titel der Unterrichtsstunde / Besprechung...', 'Tiêu đề buổi học / cuộc họp...') + '">'
      + '    <div class="an-meet-tabs" role="tablist">'
      + '      <button type="button" class="an-meet-tab is-active" data-mtab="notes">' + I.doc + '<span>' + t('Notizen', 'Ghi chú') + '</span></button>'
      + '      <button type="button" class="an-meet-tab" data-mtab="transcript">' + I.transcript + '<span>' + t('Transkript', 'Bản chép lời') + '</span></button>'
      + '    </div>'
      + '    <div id="anMeetPaneNotes" class="an-meet-pane">'
      + '      <textarea id="anMeetNotesArea" class="an-meet-textarea" placeholder="' + t('Eigene Stichpunkte während der Aufnahme notieren...\n• Thema\n• Wichtige Regeln / Zahlen\n• Aufgaben', 'Gõ nhanh các ý chính trong lúc ghi âm...\n• Chủ đề\n• Quy tắc / số liệu quan trọng\n• Bài tập cần làm') + '"></textarea>'
      + '    </div>'
      + '    <div id="anMeetPaneTranscript" class="an-meet-pane" style="display:none">'
      + '      <div id="anMeetAudioWrap" style="display:none;margin-bottom:10px"><audio id="anMeetAudioPlayer" controls style="width:100%;height:36px"></audio></div>'
      + '      <div id="anMeetInterim" class="an-meet-interim" style="display:none"></div>'
      + '      <div id="anMeetSegList" class="an-meet-segs"></div>'
      + '    </div>'
      + '    <div class="an-meet-dock">'
      + '      <button type="button" class="an-meet-pill" id="anMeetRecBtn">'
      + '        <span class="an-meet-dots" id="anMeetDots"><i></i><i></i><i></i><i></i></span>'
      + '        <span class="an-meet-pill-ico" id="anMeetPillIco">' + I.mic + '</span>'
      + '        <span class="an-meet-pill-time" id="anMeetTime">00:00</span>'
      + '      </button>'
      + '      <div class="an-meet-privacy">'
      + '        <span class="an-meet-priv-dot"></span>'
      + '        <span>' + t('Lokal auf dem Gerät transkribiert · Audio wird niemals hochgeladen', 'Chép lời ngay trên máy · âm thanh không bao giờ được tải lên') + '</span>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '</div>';
    document.body.appendChild(el);
    meetOverlayEl = el;

    document.getElementById('anMeetBack').addEventListener('click', closeLecture);
    document.getElementById('anMeetRecBtn').addEventListener('click', toggleMeetRecording);
    document.getElementById('anMeetLang').addEventListener('change', function (e) { meetLang = e.target.value || 'de-DE'; });

    el.querySelectorAll('[data-mtab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        meetTab = btn.getAttribute('data-mtab') || 'notes';
        el.querySelectorAll('[data-mtab]').forEach(function (x) { x.classList.toggle('is-active', x === btn); });
        document.getElementById('anMeetPaneNotes').style.display = meetTab === 'notes' ? '' : 'none';
        document.getElementById('anMeetPaneTranscript').style.display = meetTab === 'transcript' ? '' : 'none';
        if (meetTab === 'transcript') renderMeetTranscript();
      });
    });

    function persistLecture() {
      const b = B();
      const lec = b && activeLectureId ? b.getBook(activeLectureId) : null;
      if (!lec) return;
      lec.title = (document.getElementById('anMeetTitle').value || '').trim() || t('Audio-Notiz', 'Ghi chú ghi âm');
      lec.notesText = document.getElementById('anMeetNotesArea').value || '';
      lec.updatedAt = Date.now();
      b.save(false);
    }
    document.getElementById('anMeetTitle').addEventListener('input', persistLecture);
    document.getElementById('anMeetNotesArea').addEventListener('input', persistLecture);

    document.getElementById('anMeetAutoBtn').addEventListener('click', function () {
      const b = B();
      const lec = b && activeLectureId ? b.getBook(activeLectureId) : null;
      if (!lec) return;
      const summary = autoExtractBullets(lec.transcript || []);
      if (!summary) {
        if (b) b.toast(t('Noch kein Transkript zum Gliedern vorhanden', 'Chưa có lời chép để tự tách ý'));
        return;
      }
      const ta = document.getElementById('anMeetNotesArea');
      ta.value = (ta.value ? (ta.value.trim() + '\n\n') : '') + summary;
      persistLecture();
      meetTab = 'notes';
      el.querySelectorAll('[data-mtab]').forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-mtab') === 'notes'); });
      document.getElementById('anMeetPaneNotes').style.display = '';
      document.getElementById('anMeetPaneTranscript').style.display = 'none';
      if (b) b.toast(t('Kernpunkte aus Transkript eingefügt', 'Đã tách ý chính vào mục Ghi chú'));
    });

    document.getElementById('anMeetCopyBhBtn').addEventListener('click', function () {
      const b = B();
      const ta = document.getElementById('anMeetNotesArea');
      const txt = (ta && ta.value.trim()) || '';
      if (!txt) { if (b) b.toast(t('Notizen sind noch leer', 'Chưa có nội dung ghi chú')); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).catch(function () {});
      }
      if (b) b.toast(t('In Zwischenablage kopiert · Berichtsheft öffnen...', 'Đã sao chép · Đang mở Berichtsheft...'));
      setTimeout(function () { w.open('berichtsheft.html', '_blank'); }, 350);
    });

    return el;
  }

  function renderMeetTranscript() {
    const b = B();
    const lec = b && activeLectureId ? b.getBook(activeLectureId) : null;
    const host = document.getElementById('anMeetSegList');
    const interimEl = document.getElementById('anMeetInterim');
    const audioWrap = document.getElementById('anMeetAudioWrap');
    const audioPlayer = document.getElementById('anMeetAudioPlayer');
    if (!host || !lec || !b) return;

    if (audioWrap && audioPlayer) {
      if (lec.audioUrl) {
        audioPlayer.src = lec.audioUrl;
        audioWrap.style.display = '';
      } else {
        audioWrap.style.display = 'none';
      }
    }
    if (interimEl) {
      if (meetInterim) {
        interimEl.style.display = '';
        interimEl.textContent = meetInterim;
      } else {
        interimEl.style.display = 'none';
      }
    }

    const segs = lec.transcript || [];
    if (!segs.length) {
      host.innerHTML = '<div class="an-meet-empty">' + t('Drücke unten auf Aufnahme, um die Stunde live auf dem Gerät zu transkribieren.', 'Bấm nút cam phía dưới để bắt đầu ghi âm & chép lời trực tiếp ngay trên máy.') + '</div>';
      return;
    }
    host.innerHTML = segs.map(function (s) {
      return '<div class="an-meet-seg"><span class="an-meet-ts">' + b.esc(s.ts || '00:00') + '</span><p>' + b.esc(s.text || '') + '</p></div>';
    }).join('');
  }

  function syncMeetRecUI() {
    const pill = document.getElementById('anMeetRecBtn');
    const ico = document.getElementById('anMeetPillIco');
    const timeEl = document.getElementById('anMeetTime');
    if (pill) pill.classList.toggle('is-recording', meetRecording);
    if (ico) ico.innerHTML = meetRecording ? I.stop : I.mic;
    if (timeEl && !meetRecording) timeEl.textContent = '00:00';
  }

  function animateMeetDots() {
    const dots = document.querySelectorAll('#anMeetDots i');
    if (!meetRecording) {
      dots.forEach(function (d) { d.style.transform = 'scaleY(1)'; });
      return;
    }
    let level = 0.35;
    if (meetAnalyser) {
      const data = new Uint8Array(meetAnalyser.frequencyBinCount);
      meetAnalyser.getByteFrequencyData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i];
      level = Math.min(1, (sum / data.length) / 70);
    }
    const now = Date.now() / 160;
    dots.forEach(function (d, idx) {
      const wave = 0.6 + Math.abs(Math.sin(now + idx * 0.9)) * (0.6 + level * 1.4);
      d.style.transform = 'scaleY(' + wave.toFixed(2) + ')';
    });
    meetRafId = requestAnimationFrame(animateMeetDots);
  }

  async function startMeetRecording() {
    if (meetRecording) return;
    const b = B();
    const lec = b && activeLectureId ? b.getBook(activeLectureId) : null;
    if (!lec) return;
    meetRecording = true;
    meetChunks = [];
    meetInterim = '';
    meetStartTs = Date.now();
    syncMeetRecUI();

    const timeEl = document.getElementById('anMeetTime');
    clearInterval(meetTickId);
    meetTickId = setInterval(function () {
      if (timeEl) timeEl.textContent = fmtSec((Date.now() - meetStartTs) / 1000);
    }, 400);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && w.MediaRecorder) {
      try {
        meetStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        meetMediaRec = new MediaRecorder(meetStream);
        meetMediaRec.ondataavailable = function (ev) { if (ev.data && ev.data.size) meetChunks.push(ev.data); };
        meetMediaRec.onstop = function () {
          if (meetChunks.length) {
            const blob = new Blob(meetChunks, { type: meetMediaRec.mimeType || 'audio/webm' });
            lec.audioUrl = URL.createObjectURL(blob);
            renderMeetTranscript();
          }
          if (meetStream) { meetStream.getTracks().forEach(function (tr) { tr.stop(); }); meetStream = null; }
          if (meetAudioCtx) { try { meetAudioCtx.close(); } catch (_) {} meetAudioCtx = null; meetAnalyser = null; }
        };
        meetMediaRec.start();

        const AC = w.AudioContext || w.webkitAudioContext;
        if (AC) {
          meetAudioCtx = new AC();
          const src = meetAudioCtx.createMediaStreamSource(meetStream);
          meetAnalyser = meetAudioCtx.createAnalyser();
          meetAnalyser.fftSize = 64;
          src.connect(meetAnalyser);
        }
      } catch (_) {
        if (b) b.toast(t('Mikrofon nicht verfügbar – Aufnahme-Timer läuft lokal', 'Không truy cập được micro – chạy chế độ ghi nhận cục bộ'));
      }
    }

    const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (SR) {
      try {
        meetSpeech = new SR();
        meetSpeech.lang = meetLang;
        meetSpeech.continuous = true;
        meetSpeech.interimResults = true;
        meetSpeech.onresult = function (ev) {
          let interimTxt = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const res = ev.results[i];
            const piece = (res[0] && res[0].transcript || '').trim();
            if (!piece) continue;
            if (res.isFinal) {
              lec.transcript = lec.transcript || [];
              lec.transcript.push({ ts: fmtSec((Date.now() - meetStartTs) / 1000), text: piece });
              lec.updatedAt = Date.now();
              if (b) b.save(false);
            } else {
              interimTxt += piece + ' ';
            }
          }
          meetInterim = interimTxt.trim();
          renderMeetTranscript();
        };
        meetSpeech.start();
      } catch (_) {}
    }

    animateMeetDots();
  }

  function stopMeetRecording() {
    if (!meetRecording) return;
    meetRecording = false;
    clearInterval(meetTickId);
    cancelAnimationFrame(meetRafId);
    if (meetMediaRec && meetMediaRec.state === 'recording') {
      try { meetMediaRec.stop(); } catch (_) {}
    }
    if (meetSpeech) { try { meetSpeech.stop(); } catch (_) {} meetSpeech = null; }
    meetInterim = '';
    syncMeetRecUI();
    renderMeetTranscript();
    const b = B();
    if (b) b.save(true);
  }

  function toggleMeetRecording() {
    if (meetRecording) stopMeetRecording();
    else startMeetRecording();
  }

  function createAndOpenLecture() {
    const b = B();
    const fid = ensureTargetFachId();
    if (!b || !fid) return;
    const now = Date.now();
    const lec = {
      id: b.uid('lec'),
      fachId: fid,
      kind: 'lecture',
      title: t('Unterrichtsnotiz · ', 'Ghi âm bài giảng · ') + b.fmtDate(now),
      notesText: '',
      transcript: [],
      audioUrl: '',
      createdAt: now,
      updatedAt: now,
      pages: []
    };
    b.getState().notebooks.unshift(lec);
    b.save(true);
    openLecture(lec.id);
  }

  function openLecture(lecId) {
    const b = B();
    const lec = b ? b.getBook(lecId) : null;
    if (!lec) return;
    activeLectureId = lecId;
    meetTab = 'notes';
    const el = ensureMeetOverlay();
    document.getElementById('anMeetTitle').value = lec.title || '';
    document.getElementById('anMeetNotesArea').value = lec.notesText || '';
    el.querySelectorAll('[data-mtab]').forEach(function (x) { x.classList.toggle('is-active', x.getAttribute('data-mtab') === 'notes'); });
    document.getElementById('anMeetPaneNotes').style.display = '';
    document.getElementById('anMeetPaneTranscript').style.display = 'none';
    syncMeetRecUI();
    renderMeetTranscript();
    el.classList.add('is-open');
  }

  function closeLecture() {
    if (meetRecording) stopMeetRecording();
    if (meetOverlayEl) meetOverlayEl.classList.remove('is-open');
    activeLectureId = null;
    const b = B();
    if (b) { b.save(true); b.renderShelf(); }
  }

  /* ========================================================================
     7. LIVE COLLABORATIVE SHARED NOTEBOOKS (Supabase learn:room:<CODE>)
     ======================================================================== */
  let collabPollId = null;
  let collabPushTimer = null;
  let collabModalEl = null;
  let collabPresenceMap = {};
  let collabMode = 'edit'; // 'edit' | 'view'
  let lastPushedRev = 0;

  function myCollabName() {
    try {
      const p = (w.LearnDB && w.LearnDB.getPlayer && w.LearnDB.getPlayer()) || localStorage.getItem('learn_player_name') || '';
      if (p && p.trim()) return p.trim();
    } catch (_) {}
    return 'Azubi-' + String(Math.floor(100 + Math.random() * 899));
  }

  function genRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let out = '';
    for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
    return out;
  }

  function roomKey(code) { return 'learn:room:' + String(code || '').trim().toUpperCase(); }

  function roomShareUrl(code) {
    const base = location.origin && location.origin !== 'null'
      ? (location.origin + location.pathname)
      : (location.href.split('?')[0].split('#')[0]);
    return base + '?room=' + encodeURIComponent(String(code || '').toUpperCase());
  }

  function unwrapConfigRow(row) {
    return (row && row.value && typeof row.value === 'object') ? row.value : row;
  }

  function mergeById(localArr, remoteArr) {
    const map = new Map();
    (localArr || []).forEach(function (it, idx) {
      const k = (it && it.id) ? it.id : ('loc_' + idx);
      map.set(k, it);
    });
    (remoteArr || []).forEach(function (it, idx) {
      const k = (it && it.id) ? it.id : ('rem_' + idx);
      map.set(k, it);
    });
    return Array.from(map.values());
  }

  function mergeBookFromRemote(localBook, remoteBook) {
    if (!localBook || !remoteBook) return false;
    let changed = false;
    if (remoteBook.title && remoteBook.title !== localBook.title) {
      localBook.title = remoteBook.title;
      changed = true;
    }
    const localPages = localBook.pages || [];
    const remotePages = remoteBook.pages || [];
    const byId = new Map();
    localPages.forEach(function (p) { if (p && p.id) byId.set(p.id, p); });

    const nextPages = [];
    remotePages.forEach(function (rp) {
      if (!rp || !rp.id) return;
      const lp = byId.get(rp.id);
      if (!lp) {
        nextPages.push(JSON.parse(JSON.stringify(rp)));
        changed = true;
      } else {
        const merged = Object.assign({}, lp, {
          paper: rp.paper || lp.paper,
          paperTheme: rp.paperTheme || lp.paperTheme,
          bgImage: rp.bgImage || lp.bgImage || null,
          strokes: mergeById(lp.strokes, rp.strokes),
          textBoxes: mergeById(lp.textBoxes, rp.textBoxes),
          stickies: mergeById(lp.stickies, rp.stickies),
          images: mergeById(lp.images, rp.images)
        });
        if (JSON.stringify(merged) !== JSON.stringify(lp)) changed = true;
        nextPages.push(merged);
        byId.delete(rp.id);
      }
    });
    // Keep any brand-new local pages not yet on remote
    byId.forEach(function (lp) { nextPages.push(lp); });
    if (nextPages.length) localBook.pages = nextPages;
    localBook.updatedAt = Math.max(localBook.updatedAt || 0, remoteBook.updatedAt || 0);
    return changed;
  }

  function activeOnlineNames(pres) {
    const now = Date.now();
    return Object.keys(pres || {}).filter(function (k) {
      return now - (Number(pres[k]) || 0) < 40000;
    });
  }

  function syncLiveBadgeUI() {
    const b = B();
    const badge = document.getElementById('anLiveBadge');
    const txt = document.getElementById('anLiveBadgeTxt');
    if (!badge || !txt || !b) return;
    const book = b.getActiveBook();
    if (book && book.roomId) {
      const names = activeOnlineNames(collabPresenceMap);
      const cnt = Math.max(1, names.length);
      txt.textContent = 'Live · ' + book.roomId + ' · ' + cnt + ' online';
      badge.style.display = '';
    } else {
      badge.style.display = 'none';
    }
  }

  async function pushRoomState(book, force) {
    if (!book || !book.roomId || !w.LearnDB || !w.LearnDB.setConfig) return;
    if (collabMode === 'view' && book.roomOwner && book.roomOwner !== myCollabName() && !force) return;
    try {
      const me = myCollabName();
      collabPresenceMap[me] = Date.now();
      const rev = Date.now();
      lastPushedRev = rev;
      const payload = {
        roomId: book.roomId,
        mode: book.roomMode || collabMode || 'edit',
        owner: book.roomOwner || me,
        rev: rev,
        presence: collabPresenceMap,
        book: {
          id: book.id,
          kind: book.kind || 'notebook',
          title: book.title,
          cover: book.cover || 'bright',
          coverColor: book.coverColor || '#38BDF8',
          showCover: book.showCover !== false,
          orientation: book.orientation || 'portrait',
          updatedAt: rev,
          pages: book.pages || []
        }
      };
      await w.LearnDB.setConfig(roomKey(book.roomId), payload);
      syncLiveBadgeUI();
    } catch (_) {}
  }

  async function pullRoomState(book) {
    if (!book || !book.roomId || !w.LearnDB || !w.LearnDB.getConfig) return;
    const b = B();
    if (!b || (b.isDrawingNow && b.isDrawingNow())) return;
    try {
      const raw = await w.LearnDB.getConfig(roomKey(book.roomId));
      const data = unwrapConfigRow(raw);
      if (!data || !data.book) return;
      collabMode = data.mode || 'edit';
      book.roomMode = collabMode;
      collabPresenceMap = Object.assign({}, data.presence || {});
      collabPresenceMap[myCollabName()] = Date.now();
      syncLiveBadgeUI();
      if ((data.rev || 0) > lastPushedRev) {
        const changed = mergeBookFromRemote(book, data.book);
        if (changed) {
          b.save(false);
          if (b.getActiveBookId && b.getActiveBookId() === book.id && b.renderEditorPage) {
            b.renderEditorPage();
          }
        }
      }
    } catch (_) {}
  }

  function startCollabPolling() {
    clearInterval(collabPollId);
    collabPollId = setInterval(function () {
      const b = B();
      if (!b) return;
      const ed = document.getElementById('anEditor');
      const book = b.getActiveBook();
      if (ed && ed.classList.contains('is-open') && book && book.roomId) {
        pullRoomState(book);
      } else {
        syncLiveBadgeUI();
      }
    }, 2400);
  }

  function ensureCollabModal() {
    if (collabModalEl) return collabModalEl;
    const el = document.createElement('div');
    el.id = 'anCollabModal';
    el.className = 'an-collab-modal';
    el.innerHTML = '<div class="an-collab-card" id="anCollabCard"></div>';
    document.body.appendChild(el);
    collabModalEl = el;
    el.addEventListener('click', function (e) {
      if (e.target === el) el.classList.remove('is-open');
    });
    return el;
  }

  async function openCollabModal() {
    const b = B();
    if (!b) return;
    const book = b.getActiveBook();
    if (!book) { b.toast(t('Bitte zuerst ein Notizbuch öffnen', 'Hãy mở một quyển sổ trước')); return; }

    // Close share popover if open
    const sp = document.getElementById('anSharePop');
    if (sp) sp.classList.remove('is-open');

    if (!book.roomId) {
      book.roomId = genRoomCode();
      book.roomOwner = myCollabName();
      book.roomMode = 'edit';
      b.save(true);
      await pushRoomState(book, true);
      b.toast(t('Live-Raum erstellt: ', 'Đã tạo sổ nhóm Live: ') + book.roomId);
    } else {
      await pullRoomState(book);
    }

    const modal = ensureCollabModal();
    const card = document.getElementById('anCollabCard');
    const url = roomShareUrl(book.roomId);
    const names = activeOnlineNames(collabPresenceMap);
    const mode = book.roomMode || 'edit';

    card.innerHTML = ''
      + '<div class="an-collab-head">'
      + '  <h3>' + t('Gemeinsames Live-Notizbuch', 'Sổ nhóm đồng bộ trực tiếp') + '</h3>'
      + '  <button type="button" class="an-meet-icon" id="anCollabClose">' + I.x + '</button>'
      + '</div>'
      + '<div class="an-collab-code">'
      + '  <div><small style="display:block;font-size:.68rem;color:#166534;font-weight:700">' + t('RAUM-CODE', 'MÃ PHÒNG NHÓM') + '</small><strong>' + b.esc(book.roomId) + '</strong></div>'
      + '  <button type="button" class="an-btn an-btn--primary" id="anCollabCopyCode">' + t('Code kopieren', 'Chép mã') + '</button>'
      + '</div>'
      + '<div class="an-collab-link-row">'
      + '  <input type="text" id="anCollabUrlInp" readonly value="' + b.esc(url) + '">'
      + '  <button type="button" class="an-btn" id="anCollabCopyUrl">' + t('Link kopieren', 'Chép Link') + '</button>'
      + '</div>'
      + '<div style="margin-bottom:10px">'
      + '  <label style="display:block;font-size:.76rem;font-weight:700;margin-bottom:4px">' + t('Berechtigung für Gruppe', 'Quyền của nhóm') + '</label>'
      + '  <select id="anCollabModeSel" class="an-select-sm" style="width:100%">'
      + '    <option value="edit"' + (mode === 'edit' ? ' selected' : '') + '>' + t('Alle dürfen gleichzeitig bearbeiten', 'Cả nhóm cùng viết / vẽ trực tiếp') + '</option>'
      + '    <option value="view"' + (mode === 'view' ? ' selected' : '') + '>' + t('Nur ansehen (Schreibschutz für Gäste)', 'Chỉ xem (khóa sửa với khách)') + '</option>'
      + '  </select>'
      + '</div>'
      + '<div style="font-size:.76rem;font-weight:700;color:#475569">' + t('Gerade online', 'Đang mở sổ cùng bạn') + ' (' + Math.max(1, names.length) + ')</div>'
      + '<div class="an-collab-members">'
      + (names.length ? names : [myCollabName()]).map(function (n) {
        return '<span class="an-collab-pill"><span class="an-live-dot" style="width:6px;height:6px;box-shadow:none"></span>' + b.esc(n) + '</span>';
      }).join('')
      + '</div>'
      + '<div class="an-collab-foot">'
      + '  <button type="button" class="an-btn" id="anCollabLeave" style="color:#dc2626">' + t('Live-Sync trennen', 'Ngắt đồng bộ nhóm') + '</button>'
      + '  <button type="button" class="an-btn an-btn--primary" id="anCollabDone">' + t('Fertig', 'Xong') + '</button>'
      + '</div>';

    modal.classList.add('is-open');
    syncLiveBadgeUI();

    document.getElementById('anCollabClose').addEventListener('click', function () { modal.classList.remove('is-open'); });
    document.getElementById('anCollabDone').addEventListener('click', function () { modal.classList.remove('is-open'); });
    document.getElementById('anCollabCopyCode').addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(book.roomId).catch(function () {});
      b.toast(t('Raum-Code kopiert: ', 'Đã chép mã phòng: ') + book.roomId);
    });
    document.getElementById('anCollabCopyUrl').addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(url).catch(function () {});
      b.toast(t('Live-Link kopiert! Jetzt in WhatsApp/Zalo teilen.', 'Đã chép link nhóm! Gửi vào WhatsApp/Zalo để học chung.'));
    });
    document.getElementById('anCollabModeSel').addEventListener('change', async function (e) {
      book.roomMode = e.target.value || 'edit';
      collabMode = book.roomMode;
      b.save(true);
      await pushRoomState(book, true);
      b.toast(t('Berechtigung aktualisiert', 'Đã cập nhật quyền nhóm'));
    });
    document.getElementById('anCollabLeave').addEventListener('click', function () {
      delete book.roomId;
      delete book.roomMode;
      b.save(true);
      syncLiveBadgeUI();
      modal.classList.remove('is-open');
      b.toast(t('Live-Sync getrennt (lokale Kopie bleibt erhalten)', 'Đã ngắt đồng bộ nhóm (bản sổ vẫn được giữ trên máy)'));
    });
  }

  async function joinRoomByCode(rawInput) {
    const b = B();
    if (!b) return false;
    let code = String(rawInput || '').trim();
    const m = code.match(/[?&]room=([A-Za-z0-9_-]+)/i);
    if (m) code = m[1];
    code = code.replace(/[^A-Za-z0-9_-]/g, '').toUpperCase();
    if (!code) { b.toast(t('Bitte gültigen Raum-Code eingeben', 'Nhập mã phòng hợp lệ')); return false; }

    if (!w.LearnDB || !w.LearnDB.getConfig) {
      b.toast(t('Cloud-Verbindung nicht verfügbar', 'Không kết nối được Cloud'));
      return false;
    }
    try {
      const raw = await w.LearnDB.getConfig(roomKey(code));
      const data = unwrapConfigRow(raw);
      if (!data || !data.book) {
        b.toast(t('Raum nicht gefunden: ', 'Không tìm thấy phòng: ') + code);
        return false;
      }
      const st = b.getState();
      let existing = (st.notebooks || []).find(function (nb) { return nb.roomId === code; });
      if (existing) {
        mergeBookFromRemote(existing, data.book);
        existing.roomMode = data.mode || 'edit';
      } else {
        const fid = ensureTargetFachId() || 'bfk1';
        existing = JSON.parse(JSON.stringify(data.book));
        existing.id = b.uid('nb');
        existing.fachId = fid;
        existing.roomId = code;
        existing.roomOwner = data.owner || '';
        existing.roomMode = data.mode || 'edit';
        st.notebooks.unshift(existing);
      }
      collabPresenceMap = Object.assign({}, data.presence || {});
      collabPresenceMap[myCollabName()] = Date.now();
      collabMode = data.mode || 'edit';
      b.save(true);
      b.openEditor(existing.id);
      syncLiveBadgeUI();
      pushRoomState(existing, false);
      b.toast(t('Live-Notizbuch beigetreten: ', 'Đã vào sổ nhóm Live: ') + code);
      return true;
    } catch (err) {
      b.toast(t('Fehler beim Beitreten', 'Lỗi khi vào phòng nhóm'));
      return false;
    }
  }

  function openJoinRoomModal() {
    const modal = ensureCollabModal();
    const card = document.getElementById('anCollabCard');
    card.innerHTML = ''
      + '<div class="an-collab-head">'
      + '  <h3>' + t('Gemeinsamem Notizbuch beitreten', 'Vào sổ nhóm Live') + '</h3>'
      + '  <button type="button" class="an-meet-icon" id="anJoinClose">' + I.x + '</button>'
      + '</div>'
      + '<p style="font-size:.82rem;color:#475569;margin-bottom:12px">' + t('Gib den 6-stelligen Raum-Code oder den geteilten Link deiner Lerngruppe ein.', 'Nhập mã phòng 6 ký tự hoặc dán link sổ nhóm bạn bè vừa gửi.') + '</p>'
      + '<div class="an-collab-link-row">'
      + '  <input type="text" id="anJoinCodeInp" placeholder="z. B. K7M4P2 oder Link..." autocomplete="off">'
      + '</div>'
      + '<div class="an-collab-foot">'
      + '  <button type="button" class="an-btn" id="anJoinCancel">' + t('Abbrechen', 'Hủy') + '</button>'
      + '  <button type="button" class="an-btn an-btn--primary" id="anJoinGo">' + t('Beitreten', 'Vào sổ ngay') + '</button>'
      + '</div>';
    modal.classList.add('is-open');
    const inp = document.getElementById('anJoinCodeInp');
    setTimeout(function () { if (inp) inp.focus(); }, 40);
    document.getElementById('anJoinClose').addEventListener('click', function () { modal.classList.remove('is-open'); });
    document.getElementById('anJoinCancel').addEventListener('click', function () { modal.classList.remove('is-open'); });
    document.getElementById('anJoinGo').addEventListener('click', async function () {
      const ok = await joinRoomByCode(inp ? inp.value : '');
      if (ok) modal.classList.remove('is-open');
    });
  }

  /* Wire toolbar buttons on DOMContentLoaded */
  document.addEventListener('DOMContentLoaded', function () {
    const recBtn = document.getElementById('anToggleRecAudio');
    if (recBtn) recBtn.addEventListener('click', toggleAudioRecording);
    const fpBtn = document.getElementById('anToggleFocusPill');
    if (fpBtn) fpBtn.addEventListener('click', toggleFocusPill);
    const shelfFpBtn = document.getElementById('anShelfFocusBtn');
    if (shelfFpBtn) shelfFpBtn.addEventListener('click', toggleFocusPill);

    const livePopBtn = document.getElementById('anPopLiveCollab');
    if (livePopBtn) livePopBtn.addEventListener('click', openCollabModal);
    const liveBadge = document.getElementById('anLiveBadge');
    if (liveBadge) liveBadge.addEventListener('click', openCollabModal);
    const joinBtn = document.getElementById('anJoinRoomBtn');
    if (joinBtn) joinBtn.addEventListener('click', openJoinRoomModal);

    // Push local edits to Supabase room ~700ms after save
    w.addEventListener('azubinotes:saved', function () {
      const b = B();
      const book = b ? b.getActiveBook() : null;
      syncLiveBadgeUI();
      if (!book || !book.roomId) return;
      clearTimeout(collabPushTimer);
      collabPushTimer = setTimeout(function () { pushRoomState(book, false); }, 700);
    });

    startCollabPolling();

    // Auto-join if URL contains ?room=CODE
    try {
      const roomParam = new URLSearchParams(location.search).get('room');
      if (roomParam) {
        setTimeout(function () { joinRoomByCode(roomParam); }, 650);
      }
    } catch (_) {}
  });

  w.AzubiNotesStudio = {
    openNewMenu: openNewMenu,
    closeNewMenu: closeNewMenu,
    openTextDoc: openTextDoc,
    createAndOpenTextDoc: createAndOpenTextDoc,
    openDeck: openDeck,
    createAndOpenDeck: createAndOpenDeck,
    openLecture: openLecture,
    createAndOpenLecture: createAndOpenLecture,
    openCollabModal: openCollabModal,
    openJoinRoomModal: openJoinRoomModal,
    joinRoomByCode: joinRoomByCode,
    parseCsvText: parseCsvText,
    toggleAudioRecording: toggleAudioRecording,
    startAudioRecording: startAudioRecording,
    stopAudioRecording: stopAudioRecording,
    toggleFocusPill: toggleFocusPill
  };
})(window);
