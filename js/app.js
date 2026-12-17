/* Margin for the web: everything but capture, laid out like the Mac app
   (Sources/Margin/Views: RepoView, TimeZoom, ClusterCanvas, FocusView,
   HandoverView, HomeView, Sidebar). */
(() => {
  'use strict';

  /* ---------- the model, as in Entry.swift ---------- */

  const KINDS = {
    capture: 'Capture', decision: 'Decision', inspiration: 'Inspiration', note: 'Note',
    snapshot: 'Snapshot', figma: 'Figma frame', text: 'Text', recording: 'Recording',
    iteration: 'Iteration', link: 'Website',
  };
  const VERDICTS = { keep: 'Keep', notQuite: 'Not quite', deadEnd: 'Dead end' };
  const trim = (s) => (s || '').trim();

  function displayTitle(e) {
    if (trim(e.title)) return trim(e.title);
    if (trim(e.prompt)) {
      const line = trim(e.prompt).split('\n')[0];
      return line.length > 120 ? line.slice(0, 118) + '…' : line;
    }
    if (trim(e.label)) return trim(e.label);
    const named = trim(e.ai && e.ai.title);
    if (e.kind === 'text' && named) return named;
    const first = trim((e.body || '').split('\n')[0]);
    if (first) return first;
    if (named) return named;
    if (trim(e.windowTitle)) return trim(e.windowTitle);
    return KINDS[e.kind] || 'Capture';
  }
  const isAutomatic = (e) => (e.kind === 'snapshot' || e.kind === 'iteration') && !trim(e.title) && !trim(e.rationale);
  function searchText(e) {
    const parts = [e.title, e.body, e.rationale, e.alternatives, e.link, e.sourceApp, e.windowTitle, e.label,
      e.prompt, e.expectation, e.summary, e.tab, ...(e.tags || [])];
    if (e.ai) parts.push(e.ai.seen, e.ai.changed, e.ai.visibleText, ...(e.ai.tags || []));
    return parts.filter(Boolean).join(' ').toLowerCase();
  }
  function newEntry(kind, project) {
    return { id: Store.uuid(), kind, project, createdAt: Store.isoDate(new Date()), title: '', body: '', rationale: '', alternatives: '', link: '', tags: [] };
  }
  const countLabel = (n) => `${n} tab${n === 1 ? '' : 's'}`;

  /* ---------- icons (stroked, 16 pt) ---------- */

  const P = {
    search: '<circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5 14 14"/>',
    hand: '<path d="M4 9V5.5a1 1 0 0 1 2 0V8M6 8V4a1 1 0 0 1 2 0v4M8 8V4.5a1 1 0 0 1 2 0V9M10 9V6.5a1 1 0 0 1 2 0V10a4 4 0 0 1-4 4H7.5A3.5 3.5 0 0 1 4 10.5V9"/><path d="M12.5 1.5v2M11.5 2.5h2"/>',
    dots: '<circle cx="8" cy="3.5" r=".9" fill="currentColor"/><circle cx="8" cy="8" r=".9" fill="currentColor"/><circle cx="8" cy="12.5" r=".9" fill="currentColor"/>',
    list: '<path d="M5.5 4h8M5.5 8h8M5.5 12h8"/><circle cx="2.8" cy="4" r=".8" fill="currentColor"/><circle cx="2.8" cy="8" r=".8" fill="currentColor"/><circle cx="2.8" cy="12" r=".8" fill="currentColor"/>',
    map: '<circle cx="5" cy="5" r="1.6"/><circle cx="11.5" cy="4.5" r="1.1"/><circle cx="10" cy="11" r="2"/><circle cx="4" cy="11.5" r="1"/>',
    spark: '<path d="M8 2.5 9.2 6.8 13.5 8 9.2 9.2 8 13.5 6.8 9.2 2.5 8 6.8 6.8Z"/>',
    grid: '<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1"/><rect x="2.5" y="9" width="4.5" height="4.5" rx="1"/><rect x="9" y="9" width="4.5" height="4.5" rx="1"/>',
    gear: '<circle cx="8" cy="8" r="2"/><path d="M8 1.5v2M8 12.5v2M1.5 8h2M12.5 8h2M3.4 3.4l1.4 1.4M11.2 11.2l1.4 1.4M3.4 12.6l1.4-1.4M11.2 4.8l1.4-1.4"/>',
    left: '<path d="M10 3.5 5.5 8l4.5 4.5"/>',
    right: '<path d="M6 3.5 10.5 8 6 12.5"/>',
    close: '<path d="M4 4l8 8M12 4l-8 8"/>',
    download: '<path d="M8 2.5v8M4.5 7 8 10.5 11.5 7M3 13.5h10"/>',
    trash: '<path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 9h5.8l.6-9"/>',
    pencil: '<path d="M10.5 2.5l3 3-8 8H2.5v-3z"/>',
    star: '<path d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z"/>',
    starOn: '<path fill="currentColor" d="M8 2.2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.4l-3.6 1.9.7-4L2.2 6.5l4-.6z"/>',
    revert: '<path d="M3 6.5h7a3 3 0 0 1 0 6H6"/><path d="M5.5 4 3 6.5 5.5 9"/>',
    link: '<path d="M6.8 9.2a2.6 2.6 0 0 0 3.7 0l2.2-2.2a2.6 2.6 0 0 0-3.7-3.7l-.9.9"/><path d="M9.2 6.8a2.6 2.6 0 0 0-3.7 0L3.3 9a2.6 2.6 0 0 0 3.7 3.7l.9-.9"/>',
    radar: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2.5"/><path d="M8 8l3.9-3.9"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;
  function paintIcons(root = document) { for (const el of root.querySelectorAll('[data-icon]')) if (!el.firstElementChild) el.innerHTML = icon(el.dataset.icon); }

  /* ---------- state ---------- */

  const S = {
    source: null, entries: [], summaries: {}, mapEdits: {}, about: {},
    screen: 'home', project: null, mode: 'timeline',
    scale: 0, mapStep: 2, q: '', showAuto: false, onlyFav: false,
    selection: new Set(), focusList: [], chat: [],
  };
  const TASTE = { module: null, records: new Map(), loading: new Map(), jobs: new Map(), errors: new Map() };
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const containsChinese = (value) => /[\u3400-\u4dbf\u4e00-\u9fff]/u.test(String(value || ''));
  const isChineseEntry = (e) => containsChinese([e.title, e.windowTitle, e.rationale, e.body, e.ai && e.ai.visibleText].filter(Boolean).join(' '));
  const byId = (id) => S.entries.find((e) => e.id === id);
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('margin-web:' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('margin-web:' + k, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const settings = {
    get provider() { return ls.get('ai-provider', 'agent'); }, set provider(v) { ls.set('ai-provider', v); },
    get key() { return ls.get('gemini-key', ''); }, set key(v) { ls.set('gemini-key', v); },
    get model() { return ls.get('gemini-model', 'gemini-3.8-flash'); }, set model(v) { ls.set('gemini-model', v); },
    get projectArt() { return ls.get('project-art', true); }, set projectArt(v) { ls.set('project-art', Boolean(v)); },
    get exaKey() { return ls.get('exa-key', ''); }, set exaKey(v) { ls.set('exa-key', v); },
    get thinkingStates() { return ls.get('thinking-states', true); }, set thinkingStates(v) { ls.set('thinking-states', Boolean(v)); },
  };

  function toast(msg, action = null) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    t.style.cursor = action ? 'pointer' : '';
    t.onclick = action ? () => { t.onclick = null; action(); t.hidden = true; } : null;
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => { t.hidden = true; t.onclick = null; }, action ? 6000 : 2600);
  }

  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(async () => {
      try { await S.source.saveEntries(S.entries); } catch (err) { toast('Could not save: ' + err.message); }
    }, 400);
  }
  async function saveAbout() {
    const stored = {};
    for (const [p, a] of Object.entries(S.about)) if (trim(a)) stored[p] = { about: a };
    if (S.source.writable) await S.source.writeJSON('projects.json', stored).catch(() => {});
    else await Store.kvSet(S.source.key + ':projects', stored);
  }

  /* ---------- opening an archive ---------- */

  async function open(source) {
    S.source = source;
    source.tasteId = await Store.archiveIdentity(source);
    const edits = await source.loadEdits();
    const entries = edits || (await source.readJSON('entries.json')) || [];
    S.entries = Array.isArray(entries) ? entries : [];
    if (edits) {
      const base = (await source.readJSON('entries.json')) || [];
      const have = new Set(S.entries.map((e) => e.id));
      for (const e of base) if (e.seed && !have.has(e.id)) S.entries.push(e);
    }
    const exaImageGroups = { P: 'p', M: 'm', D: 'd', F: 'f', B: 'b' };
    for (const e of S.entries) {
      const match = String(e.id || '').match(/^EXA-([PMDFB])-(\d{2})$/);
      if (!e.imageFile && match) e.imageFile = `exa-${exaImageGroups[match[1]]}-${match[2]}.jpg`;
    }
    S.extraProjects = ls.get('extra-lists', []);
    // Monitors made for these lists outside the app (data/monitors.json holds only their ids): attach them.
    try {
      const r = await fetch('data/monitors.json', { cache: 'no-store' });
      if (r.ok) for (const [p, id] of Object.entries(await r.json())) if (id && !ls.get('list-monitor:' + p, null)) ls.set('list-monitor:' + p, id);
    } catch { /* none */ }
    S.summaries = (await source.readJSON('summaries.json')) || {};
    S.mapEdits = (await source.readJSON('map-edits.json')) || {};
    const projects = (!source.writable && (await Store.kvGet(source.key + ':projects'))) || (await source.readJSON('projects.json')) || {};
    S.about = Object.fromEntries(Object.entries(projects).map(([p, v]) => [p, (v && v.about) || '']));
    S.selection.clear();
    S.scale = ls.get('scale', 0); S.zoomT = S.scale;
    $('#welcome').hidden = true;
    $('#app').hidden = false;
    const last = ls.get('project', null);
    if (last && projectNames().includes(last)) go('project', last); else if (projectNames().includes('Media coverage')) go('project', 'Media coverage'); else go('home');
  }

  function projectNames() {
    const set = new Set(S.entries.map((e) => e.project));
    for (const p of Object.keys(S.about)) set.add(p);
    for (const p of S.extraProjects || []) set.add(p);
    const last = {};
    for (const e of S.entries) if (!last[e.project] || e.createdAt > last[e.project]) last[e.project] = e.createdAt;
    if (S.source && S.source.key === 'demo') for (const p of HIDDEN_DEMO) set.delete(p);
    const pinned = Object.keys(LIST_DEFS).filter((p) => set.has(p));
    return [...pinned, ...[...set].filter((p) => !LIST_DEFS[p]).sort((a, b) => (last[b] || '').localeCompare(last[a] || ''))];
  }
  const projectEntries = (p = S.project) => S.entries.filter((e) => e.project === p);
  const shown = (p = S.project) => projectEntries(p).filter((e) => !e.dismissed && !isAutomatic(e) && !isChineseEntry(e));

  async function showWelcome() {
    $('#app').hidden = true;
    $('#welcome').hidden = false;
    $('#open-folder').hidden = !Store.canOpenFolder;
    $('#readonly-note').hidden = Store.canOpenFolder;
    const last = Store.canOpenFolder && (await Store.lastFolder());
    $('#reopen-folder').hidden = !last;
    if (last) $('#reopen-folder').textContent = `Reopen “${last.name}”`;
  }

  $('#open-demo').onclick = () => open(new Store.DemoSource());
  $('#open-folder').onclick = async () => {
    try {
      const handle = await window.showDirectoryPicker({ id: 'margin-archive', mode: 'readwrite' });
      await checkArchive(handle);
      await Store.rememberFolder(handle);
      open(new Store.FolderSource(handle));
    } catch (err) { if (err.name !== 'AbortError') toast(err.name === 'SecurityError' ? 'This window can’t open folders. Use “Open read-only…”, or open Living List in its own browser tab.' : err.message); }
  };
  $('#reopen-folder').onclick = async () => {
    const handle = await Store.lastFolder();
    if (!handle) return;
    if ((await handle.requestPermission({ mode: 'readwrite' })) !== 'granted') return toast('Living List needs permission to open that folder.');
    open(new Store.FolderSource(handle));
  };
  $('#pick-files').onchange = (ev) => {
    const files = [...ev.target.files];
    if (!files.length) return;
    if (!files.some((f) => f.webkitRelativePath.split('/').slice(1).join('/') === 'entries.json')) return toast('That folder has no entries.json. Pick Margin’s Archive folder.');
    open(new Store.FilesSource(files));
  };
  async function checkArchive(handle) {
    try { await handle.getFileHandle('entries.json'); } catch {
      let inner = false;
      try { await (await handle.getDirectoryHandle('Archive')).getFileHandle('entries.json'); inner = true; } catch { /* not there either */ }
      throw new Error(inner ? 'Pick the Archive folder inside it.' : 'That folder has no entries.json. Pick Margin’s Archive folder.');
    }
  }

  /* ---------- pictures ---------- */

  const io = new IntersectionObserver((items) => {
    for (const it of items) if (it.isIntersecting) { io.unobserve(it.target); loadImg(it.target); }
  }, { rootMargin: '600px' });
  async function loadImg(img) {
    const url = await S.source.url(img.dataset.file);
    if (url) img.src = url;
  }
  function hydrate(root) { for (const img of $$('img[data-file]', root)) io.observe(img); }
  const imgTag = (file, alt = '') => (file ? `<img data-file="${esc(file)}" alt="${esc(alt)}" draggable="false">` : '');
  const coverFile = (p) => { const e = shown(p).filter((x) => x.imageFile).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]; return e && e.imageFile; };
  function lampArtHTML(project, className = 'lamp-art') {
    if (!settings.projectArt) return '';
    const n = ProjectUI.projectArtIndex(project, 9);
    return `<canvas class="${className}" data-lamp-index="${n}" width="90" height="60" aria-hidden="true"></canvas>`;
  }
  let lampSheetPromise = null;
  function lampSheet() {
    if (lampSheetPromise) return lampSheetPromise;
    lampSheetPromise = new Promise((resolve) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.src = 'assets/project-lamps.png';
    });
    return lampSheetPromise;
  }
  async function paintLampArt(root) {
    const canvases = $$('canvas[data-lamp-index]', root);
    if (!canvases.length) return;
    const image = await lampSheet();
    for (const canvas of canvases) {
      if (!canvas.isConnected) continue;
      const index = Number(canvas.dataset.lampIndex);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const sw = image.naturalWidth / 3, sh = image.naturalHeight / 3;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(image, (index % 3) * sw, Math.floor(index / 3) * sh, sw, sh, 0, 0, canvas.width, canvas.height);
      const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const pixels = frame.data, width = canvas.width, height = canvas.height;
      const seen = new Uint8Array(width * height), queue = [];
      const add = (x, y) => { const at = y * width + x; if (!seen[at]) { seen[at] = 1; queue.push(at); } };
      for (let x = 0; x < width; x++) { add(x, 0); add(x, height - 1); }
      for (let y = 1; y < height - 1; y++) { add(0, y); add(width - 1, y); }
      while (queue.length) {
        const at = queue.pop(), p = at * 4;
        if (!ProjectUI.isPaperPixel(pixels[p], pixels[p + 1], pixels[p + 2])) continue;
        pixels[p + 3] = 0;
        const x = at % width, y = Math.floor(at / width);
        if (x) add(x - 1, y); if (x < width - 1) add(x + 1, y);
        if (y) add(x, y - 1); if (y < height - 1) add(x, y + 1);
      }
      ctx.putImageData(frame, 0, 0);
    }
  }

  /* ---------- navigation: home, a project, its hand off ---------- */

  function go(screen, project) {
    S.screen = screen;
    if (project !== undefined) S.project = project;
    ls.set('project', screen === 'home' ? null : S.project);
    S.selection.clear();
    closePopovers();
    $('#view').scrollTop = 0;
    renderAll();
    if (screen === 'project') loadTaste(S.project).catch(() => {});
  }

  function renderCrumbs() {
    const c = $('#crumbs');
    const parts = [];
    if (S.screen === 'monitor') {
      const m = monitorById(S.monitorId);
      c.innerHTML = `<span>Monitors</span><span class="sep">/</span><span class="here">${esc(monitorName(m))}</span>`;
      return;
    }
    parts.push(S.screen === 'home' ? '<span class="here">Lists</span>' : '<a data-go="home">Lists</a>');
    if (S.screen !== 'home') {
      parts.push('<span class="sep">/</span>');
      parts.push(S.screen === 'project' ? `<span class="here">${esc(S.project)}</span>` : `<a data-go="project">${esc(S.project)}</a>`);
    }
    if (S.screen === 'newlist') { c.innerHTML = '<a data-go="home">Lists</a><span class="sep">/</span><span class="here">New list</span>'; for (const a of $$('[data-go]', c)) a.onclick = () => go(a.dataset.go); return; }
    if (S.screen === 'handoff') parts.push('<span class="sep">/</span><span class="here">Hand off</span>');
    c.innerHTML = parts.join('');
    for (const a of $$('[data-go]', c)) a.onclick = () => go(a.dataset.go);
  }

  /* ---------- sidebar ---------- */

  function renderSidebar() {
    const counts = {};
    for (const e of S.entries) if (!isAutomatic(e) && !isChineseEntry(e)) counts[e.project] = (counts[e.project] || 0) + 1;
    $('#projects').innerHTML = projectNames().map((p) => `
      <button class="project ${p === S.project && (S.screen === 'project' || S.screen === 'handoff') ? 'on' : ''}" data-project="${esc(p)}">
        <span class="side-ic cover">${imgTag(coverFile(p))}</span><span class="side-name">${esc(p)}</span>${Status.dotHTML(p)}<span class="count">${counts[p] || 0}</span>
      </button>`).join('');
    hydrate($('#projects'));
    renderMonitorsSidebar();
    $('#side-home').classList.toggle('on', S.screen === 'home');
    $('#side-handoff').hidden = S.screen === 'home';
    $('#side-handoff').classList.toggle('on', S.screen === 'handoff');
    for (const el of $$('#projects .project')) {
      el.onclick = () => go('project', el.dataset.project);
      el.ondragover = (ev) => { if (isInternal(ev)) { ev.preventDefault(); el.classList.add('drop'); } };
      el.ondragleave = () => el.classList.remove('drop');
      el.ondrop = (ev) => { el.classList.remove('drop'); if (!isInternal(ev)) return; ev.preventDefault(); ev.stopPropagation(); moveTo(dragIds(ev), el.dataset.project); };
    }
  }
  $('#side-home').onclick = () => go('home');
  $('#side-handoff').onclick = () => go('handoff');
  $('#side-settings').onclick = () => openSettings();
  $('#new-list').onclick = () => openNewListChat();
  function moveTo(ids, project) {
    let n = 0;
    for (const id of ids) { const e = byId(id); if (e && e.project !== project) { e.project = project; n++; } }
    if (!n) return;
    S.selection.clear();
    save();
    renderAll();
    toast(`Moved ${n} to ${project}`);
  }

  /* ---------- header: the slider and tools ---------- */

  const slider = $('#slider');
  const STEPS = 4;
  const stepOf = () => (S.mode === 'themes' ? S.mapStep : S.scale);
  /* A continuous zoom value per mode, 0 (close-up) to 3 (big picture). Steps are where it settles. */
  const zoomOf = () => (S.mode === 'themes' ? (S.mapZ ?? S.mapStep) : (S.zoomT ?? S.scale));
  const clampZ = (z) => Math.max(0, Math.min(STEPS - 1, z));
  const logLerp = (stops, z) => {
    z = clampZ(z);
    const i = Math.min(stops.length - 2, Math.floor(z)), t = z - i;
    return Math.exp(Math.log(stops[i]) + (Math.log(stops[i + 1]) - Math.log(stops[i])) * t);
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const slHandle = $('.sl-handle', slider);
  function placeHandle() {
    const h = slider.clientHeight - 28;
    const y = (h * zoomOf()) / (STEPS - 1);
    slHandle.style.transform = `translate3d(0,${14 + y}px,0)`;
    slider.setAttribute('aria-valuemin', '0');
    slider.setAttribute('aria-valuemax', String(STEPS - 1));
    slider.setAttribute('aria-valuenow', String(Math.round(zoomOf())));
    slider.setAttribute('aria-valuetext', zoomOf() < 1.5 ? 'Zoomed in' : 'Zoomed out');
  }
  $('.sl-stops', slider).innerHTML = Array.from({ length: STEPS }, (_, i) => `<i style="top:${(100 * i) / (STEPS - 1)}%"></i>`).join('');

  /* Keep whatever sits under the middle of the view in place while the zoom changes. */
  function anchored(fn) {
    const view = $('#view');
    if (S.mode === 'themes') {
      const wrap = $('#map-wrap', view);
      if (!wrap) return fn();
      const before = S.mapScaleNow || 1;
      const cx = (wrap.scrollLeft + wrap.clientWidth / 2) / before, cy = (wrap.scrollTop + wrap.clientHeight / 2) / before;
      fn();
      const after = S.mapScaleNow || 1;
      wrap.scrollLeft = cx * after - wrap.clientWidth / 2;
      wrap.scrollTop = cy * after - wrap.clientHeight / 2;
      return;
    }
    const r = view.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + Math.min(r.width / 2, 420), r.top + r.height / 2);
    const capEl = hit && hit.closest('#view [data-id]');
    const secEl = !capEl && hit && hit.closest('#view .section');
    const id = capEl && capEl.dataset.id;
    const secIdx = secEl ? $$('.section', view).indexOf(secEl) : -1;
    const top0 = capEl ? capEl.getBoundingClientRect().top : secEl ? secEl.getBoundingClientRect().top : null;
    fn();
    if (top0 == null) return;
    const el = id ? view.querySelector(`[data-id="${CSS.escape(id)}"]`) : $$('.section', view)[secIdx];
    if (el) view.scrollTop += el.getBoundingClientRect().top - top0;
  }

  /* Apply a zoom value: CSS variables every frame, a regroup only when the step changes. */
  function applyZoom(z) {
    z = clampZ(z);
    const step = Math.round(z);
    if (S.mode === 'themes') {
      S.mapZ = z;
      if (S.screen === 'project') anchored(() => { S.mapStep = step; zoomMap(); });
      else S.mapStep = step;
    } else {
      S.zoomT = z;
      if (S.screen === 'project') anchored(() => {
        if (step !== S.scale) { S.scale = step; ls.set('scale', step); renderView(); } else liveTimeline();
      });
      else if (step !== S.scale) { S.scale = step; ls.set('scale', step); }
    }
    placeHandle();
  }
  function liveTimeline() {
    const tl = $('#view .timeline');
    if (!tl) return;
    const z = S.zoomT ?? S.scale;
    tl.style.setProperty('--h', `${logLerp(BOX, z).toFixed(2)}px`);
    tl.style.setProperty('--note-o', Math.max(0, 1 - z * 2).toFixed(3));
  }

  /* One animation at a time; it eases the value, so the handle and the page move together. */
  let anim = 0;
  function animateTo(target, ms = 260) {
    target = clampZ(target);
    cancelAnimationFrame(anim);
    const from = zoomOf();
    if (reduceMotion.matches || Math.abs(target - from) < 0.001) { applyZoom(target); return; }
    const t0 = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);
    const tick = (now) => {
      const t = Math.min(1, (now - t0) / ms);
      applyZoom(from + (target - from) * ease(t));
      anim = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    anim = requestAnimationFrame(tick);
  }
  function setStep(v) { animateTo(Math.round(clampZ(v))); }

  /* Drag: the handle follows the pointer continuously, at most once a frame, then settles on a step. */
  let pending = null, frame = 0;
  const flush = () => { frame = 0; if (pending != null) { applyZoom(pending); pending = null; } };
  const queue = (z) => { pending = z; if (!frame) frame = requestAnimationFrame(flush); };
  slider.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    slider.setPointerCapture(ev.pointerId);
    slider.classList.add('dragging');
    cancelAnimationFrame(anim);
    const at = (e) => { const r = slider.getBoundingClientRect(); return clampZ(((e.clientY - r.top - 14) / (r.height - 28)) * (STEPS - 1)); };
    const startY = ev.clientY;
    let moved = false;
    slider.onpointermove = (e) => { if (Math.abs(e.clientY - startY) > 2) moved = true; if (moved) queue(at(e)); };
    slider.onpointerup = slider.onpointercancel = (e) => {
      slider.classList.remove('dragging');
      slider.onpointermove = slider.onpointerup = slider.onpointercancel = null;
      cancelAnimationFrame(frame); frame = 0;
      if (pending != null) { applyZoom(pending); pending = null; }
      animateTo(Math.round(moved ? zoomOf() : at(e)));
    };
  });
  slider.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') { ev.preventDefault(); setStep(Math.round(zoomOf()) + 1); }
    if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') { ev.preventDefault(); setStep(Math.round(zoomOf()) - 1); }
  });
  new ResizeObserver(placeHandle).observe(slider);
  /* Pinch or ⌘-scroll zooms continuously, then settles on the nearest step. */
  let wheelSettle = 0;
  $('#view').addEventListener('wheel', (ev) => {
    if ((!ev.ctrlKey && !ev.metaKey) || S.screen !== 'project') return;
    ev.preventDefault();
    cancelAnimationFrame(anim);
    const d = ev.deltaMode === 1 ? ev.deltaY * 16 : ev.deltaY;
    queue(clampZ((pending ?? zoomOf()) + d * (ev.ctrlKey && !ev.metaKey ? 0.02 : 0.006)));
    clearTimeout(wheelSettle);
    wheelSettle = setTimeout(() => animateTo(Math.round(zoomOf())), 160);
  }, { passive: false });

  const searchWrap = $('#search-wrap');
  $('#search-btn').onclick = () => {
    searchWrap.classList.toggle('open');
    if (searchWrap.classList.contains('open')) $('#search').focus();
    else { $('#search').value = ''; S.q = ''; renderView(); }
  };
  $('#search').oninput = (ev) => { S.q = ev.target.value; renderView(); };
  $('#search').onkeydown = (ev) => { if (ev.key === 'Escape') { $('#search').value = ''; S.q = ''; searchWrap.classList.remove('open'); renderView(); } };
  $('#handoff-btn').onclick = () => go(S.screen === 'handoff' ? 'project' : 'handoff');

  const moreMenu = $('#more-menu');
  $('#more-btn').onclick = (ev) => {
    ev.stopPropagation();
    if (!moreMenu.hidden) return closePopovers();
    closePopovers();
    moreMenu.innerHTML = `
      ${S.screen !== 'home' ? `<button data-m="auto">Show automatic captures <span class="check">${S.showAuto ? '✓' : ''}</span></button>
      <button data-m="fav">Starred only <span class="check">${S.onlyFav ? '✓' : ''}</span></button><hr>` : ''}
      <button data-m="demo-states">Show demo states <span class="check">${Status.demo ? '✓' : ''}</span></button>
      <button data-m="settings">Settings</button>
      ${!S.source.writable ? '<button data-m="download">Download entries.json</button>' : ''}
      <button data-m="switch">Switch archive</button>`;
    moreMenu.hidden = false;
    $('#more-btn').classList.add('on');
    moreMenu.onclick = (e) => {
      const m = e.target.closest('[data-m]')?.dataset.m;
      if (!m) return;
      closePopovers();
      if (m === 'auto') { S.showAuto = !S.showAuto; renderView(); }
      if (m === 'fav') { S.onlyFav = !S.onlyFav; renderView(); }
      if (m === 'settings') openSettings();
      if (m === 'demo-states') Status.toggleDemo();
      if (m === 'download') download(new Blob([Store.pretty(S.entries)], { type: 'application/json' }), 'entries.json');
      if (m === 'switch') showWelcome();
    };
  };
  function closePopovers() {
    moreMenu.hidden = true;
    $('#more-btn').classList.remove('on');
    $('#ask-panel').hidden = true;
    $('#ask-btn').classList.remove('on');
  }
  document.addEventListener('mousedown', (ev) => {
    if (!moreMenu.hidden && !ev.target.closest('#more-menu, #more-btn')) { moreMenu.hidden = true; $('#more-btn').classList.remove('on'); }
  });

  /* ---------- timeline ---------- */

  const BOX = [243, 100, 65, 38];
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  const FULL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const startOf = (d, unit) => {
    const x = new Date(d); x.setHours(0, 0, 0, 0);
    if (unit === 'week') x.setDate(x.getDate() - x.getDay());
    if (unit === 'month') x.setDate(1);
    return x;
  };
  const yr = (d) => (d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '');
  function dayLabel(d) {
    const today = startOf(new Date(), 'day'), x = startOf(d, 'day');
    const diff = Math.round((today - x) / 864e5);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${MONTHS[x.getMonth()]} ${x.getDate()}${yr(x)}`;
  }
  function weekLabel(s) {
    const e = new Date(s); e.setDate(e.getDate() + 6);
    const to = e.getMonth() === s.getMonth() ? `${e.getDate()}` : `${MONTHS[e.getMonth()]} ${e.getDate()}`;
    return `${MONTHS[s.getMonth()]} ${s.getDate()} - ${to}${yr(e)}`;
  }
  const timeOf = (iso) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });

  function visible() {
    const q = S.q.toLowerCase().split(/\s+/).filter(Boolean);
    return projectEntries()
      .filter((e) => !e.dismissed)
      .filter((e) => S.showAuto || !isAutomatic(e))
      .filter((e) => !S.onlyFav || e.favorite)
      .filter((e) => { if (!q.length) return true; const t = searchText(e); return q.every((w) => t.includes(w)); })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  /* A period's headline: the one you wrote, else Margin's story line whose
     captures it holds most of, else the map's headline. */
  function headlineFor(key, entries) {
    const mine = ls.get(`headline:${S.source.key}:${S.project}:${S.scale}:${key}`, null);
    if (mine !== null) return mine;
    const ids = new Set(entries.map((e) => e.id.slice(0, 8)));
    const full = new Set(entries.map((e) => e.id));
    let best = null, score = 0;
    for (const s of Object.values(S.summaries)) {
      if (s.hidden) continue;
      const n = (s.sources || []).filter((x) => ids.has(x)).length;
      if (n > score) { best = s.title; score = n; }
    }
    if (best) return best;
    for (const h of ((S.mapEdits[S.project] || {}).headlines || [])) {
      const n = (h.anchors || []).filter((x) => full.has(x)).length;
      if (n > score) { best = h.title; score = n; }
    }
    return best || '';
  }

  /* Items found on the web open their page directly; captures without a URL open the focus panel. */
  const linkOf = (e) => (typeof e.link === 'string' && /^https?:\/\//i.test(e.link) ? e.link : '');
  function capHTML(e, h, notes) {
    const pic = e.imageFile
      ? `<span class="pic">${imgTag(e.imageFile, displayTitle(e))}</span>`
      : `<span class="pic txt"><b>${esc(displayTitle(e))}</b>${esc(trim(e.rationale) || trim(e.body).slice(0, 200))}</span>`;
    const badge = e.kind === 'recording' && h > 60 ? `<span class="play">▶ ${e.duration ? Math.round(e.duration) + 's' : ''}</span>` : '';
    const frames = e.frames && e.frames.length > 1 && h > 60 ? `<span class="frames">${e.frames.length}</span>` : '';
    const star = e.favorite && h > 60 ? '<span class="star">★</span>' : '';
    const note = notes ? `<div class="note"><div class="t">${esc(displayTitle(e))}</div>${trim(e.rationale) ? `<div class="w">${esc(e.rationale)}</div>` : ''}</div>` : '';
    const url = linkOf(e);
    const go = url && h > 60 ? `<span class="go" aria-hidden="true">↗</span><button class="info" data-info="${e.id}" title="Details (⌥-click)" aria-label="Details">i</button>` : '';
    return `<div class="cap ${url ? 'linked' : ''} ${isAutomatic(e) ? 'auto' : ''} ${S.selection.has(e.id) ? 'sel' : ''}" data-id="${e.id}" draggable="true" title="${notes ? '' : esc(displayTitle(e)) + (url ? ' — opens ' + esc(hostOf(url)) : '')}">${pic}${badge}${frames}${star}${go}${note}</div>`;
  }

  /* The two Exa lists open on what the monitors cover (Dec 1 onward); older items stay one click away. */
  const LIVE_SINCE = new Date(2026, 11, 1).toISOString(); // Dec 1, midnight in your own time zone, so day sections start on Dec 1
  const sinceOf = (p) => ls.get('since:' + p, null) || (LIST_DEFS[p] ? LIVE_SINCE : null);
  const liveCut = (p) => (sinceOf(p) && !(S.earlier && S.earlier[p]) ? sinceOf(p) : null);
  /* GitHub projects can crowd a day: show two, fold the rest into one "+N on GitHub" tile. */
  const GH_SHOW = 2;
  const ghShowOf = (p) => +ls.get('gh-show:' + p, GH_SHOW);
  function rowItems(es, key) {
    const gh = es.filter((e) => e.sourceApp === 'GitHub');
    const show = ghShowOf(S.project);
    if (gh.length <= show + 1 || (S.ghOpen && S.ghOpen[S.project + key])) return es;
    const hide = new Set(gh.slice(show).map((e) => e.id));
    const out = es.filter((e) => !hide.has(e.id));
    out.push({ ghMore: true, key, n: hide.size, names: gh.slice(show, show + 3).map((e) => displayTitle(e)) });
    return out;
  }
  const ghMoreHTML = (x, h) => `<button class="gh-more" data-gh="${esc(x.key)}" style="height:${h}px" title="Show ${x.n} more GitHub projects">
    <span class="gh-n">+${x.n}</span><span class="gh-l">more on GitHub</span><span class="gh-names">${x.names.map(esc).join('<br>')}${x.n > 3 ? '<br>…' : ''}</span></button>`;
  function renderTimeline(view) {
    const all = visible(), cut = liveCut(S.project);
    const list = cut ? all.filter((e) => new Date(e.createdAt) >= new Date(cut)) : all;
    const older = all.length - list.length;
    const earlierBtn = LIST_DEFS[S.project] && (older || (S.earlier && S.earlier[S.project]))
      ? `<div class="show-earlier"><button class="plain" id="show-earlier">${cut ? `Show earlier (${older})` : `Show only since Dec 1`}</button></div>` : '';
    S.focusList = list.map((e) => e.id);
    if (!list.length) {
      view.innerHTML = monitorStripHTML() + `<div class="empty">${projectEntries().length ? 'Nothing matches.' : 'Nothing here yet. Drop pictures, videos, notes or links to bring them in.'}</div>`;
      wireMonitorStrip(view);
      return;
    }
    const unit = ['day', 'day', 'week', 'month'][S.scale];
    const groups = new Map();
    for (const e of list) {
      const k = startOf(e.createdAt, unit).getTime();
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(e);
    }
    const spansYears = new Set(list.map((e) => new Date(e.createdAt).getFullYear())).size > 1;
    const h = BOX[S.scale];
    const zl = S.zoomT ?? S.scale;
    view.innerHTML = listTabsHTML() + monitorStripHTML() + `<div class="timeline" style="--h:${logLerp(BOX, zl).toFixed(2)}px;--note-o:${Math.max(0, 1 - zl * 2).toFixed(3)}">${[...groups].map(([k, es]) => {
      const d = new Date(k);
      const label = unit === 'day' ? dayLabel(d) : unit === 'week' ? weekLabel(d) : FULL[d.getMonth()] + (spansYears ? ` ${d.getFullYear()}` : '');
      const head = headlineFor(k, es);
      let sp = '';
      if (unit === 'day' && !head) { const a = timeOf(es[es.length - 1].createdAt), b = timeOf(es[0].createdAt); sp = a === b ? a : `${a} – ${b}`; }
      return `<section class="section s${S.scale}">
        <div class="date"><div class="d">${esc(label)}</div><div class="c">${countLabel(es.length)}</div>${sp ? `<div class="sp">${esc(sp)}</div>` : ''}</div>
        <div class="work">
          <div class="headline ${head ? '' : 'none'}" contenteditable="true" spellcheck="false" data-key="${k}">${esc(head)}</div>
          <div class="row">${rowItems(rankForTaste(es), k).map((e) => (e.ghMore ? ghMoreHTML(e, h) : capHTML(e, h, S.scale === 0))).join('')}</div>
        </div></section>`;
    }).join('')}</div>${earlierBtn}`;
    for (const b of $$('[data-gh]', view)) b.onclick = (ev) => { ev.stopPropagation(); S.ghOpen = { ...(S.ghOpen || {}), [S.project + b.dataset.gh]: true }; renderView(); };
    $('#show-earlier', view)?.addEventListener('click', () => { S.earlier = { ...(S.earlier || {}), [S.project]: !cut ? false : true }; renderView(); });
    wireItems(view);
    wireMonitorStrip(view);
    for (const hl of $$('.headline', view)) {
      hl.onkeydown = (ev) => { if (ev.key === 'Enter' || ev.key === 'Escape') { ev.preventDefault(); hl.blur(); } };
      hl.onblur = () => { ls.set(`headline:${S.source.key}:${S.project}:${S.scale}:${hl.dataset.key}`, trim(hl.textContent)); hl.classList.toggle('none', !trim(hl.textContent)); };
    }
  }

  /* Click opens the item's page (or the focus panel if it has none); ⌥-click or the i button opens details;
     ⌘ or ⇧ click selects; drag carries the selection to a project or a theme. */
  function wireItems(root) {
    for (const el of $$('[data-id]', root)) {
      el.addEventListener('click', (ev) => {
        const id = el.dataset.id;
        if (ev.metaKey || ev.ctrlKey || ev.shiftKey) {
          S.selection.has(id) ? S.selection.delete(id) : S.selection.add(id);
          el.classList.toggle('sel');
          renderSelection();
          return;
        }
        const info = ev.target.closest && ev.target.closest('[data-info]');
        const e = byId(id), url = e && linkOf(e);
        if (info || ev.altKey || !url) { ev.preventDefault(); openFocus(id); return; }
        window.open(url, '_blank', 'noopener');
      });
      el.addEventListener('auxclick', (ev) => { const e = byId(el.dataset.id), url = e && linkOf(e); if (ev.button === 1 && url) { ev.preventDefault(); window.open(url, '_blank', 'noopener'); } });
      el.addEventListener('dragstart', (ev) => {
        const ids = S.selection.has(el.dataset.id) ? [...S.selection] : [el.dataset.id];
        ev.dataTransfer.setData('application/x-margin-ids', JSON.stringify(ids));
        ev.dataTransfer.effectAllowed = 'move';
      });
    }
    hydrate(root);
  }
  const isInternal = (ev) => ev.dataTransfer.types.includes('application/x-margin-ids');
  const dragIds = (ev) => { try { return JSON.parse(ev.dataTransfer.getData('application/x-margin-ids')); } catch { return []; } };
  function renderSelection() {
    $('#selection-bar').hidden = !S.selection.size;
    $('#selection-count').textContent = `${S.selection.size} selected`;
  }
  $('#clear-selection').onclick = () => { S.selection.clear(); renderView(); };

  /* ---------- themes: the map ---------- */

  const MAP_ZOOM = [1.5, 1.15, 0.85, 0.6];
  function rand(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  function renderThemes(view) {
    const es = visible().reverse();
    S.focusList = es.map((e) => e.id);
    const groups = new Map();
    for (const e of es) {
      const key = e.tab ? 'tab:' + e.tab : e.ai && e.ai.topic ? 'sug:' + e.ai.topic : 'none:';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    for (const t of S.extraThemes?.[S.project] || []) if (!groups.has('tab:' + t)) groups.set('tab:' + t, []);
    const rankKind = (k) => (k.startsWith('none') ? 2 : k.startsWith('sug') ? 1 : 0);
    const order = [...groups].sort((a, b) => rankKind(a[0]) - rankKind(b[0]) || b[1].length - a[1].length);
    const W = 1500;
    let x = 60, y = 60, rowH = 0;
    const placed = order.map(([key, list]) => {
      const r = Math.round(110 + Math.sqrt(list.length) * 34);
      if (x + r * 2 > W) { x = 60; y += rowH + 40; rowH = 0; }
      const g = { key, list, r, x, y };
      x += r * 2 + 40;
      rowH = Math.max(rowH, r * 2);
      return g;
    });
    if (x + 220 > W) { x = 60; y += rowH + 40; rowH = 220; }
    const H = y + Math.max(rowH, 220) + 120;
    view.innerHTML = `<div class="map-wrap" id="map-wrap"><div class="map" id="map" style="width:${W}px;height:${H}px">${placed.map((g) => {
      const kind = g.key.split(':')[0], name = g.key.slice(g.key.indexOf(':') + 1);
      const rnd = rand(hash(g.key));
      const thumbs = g.list.map((e, i) => {
        const a = i * 2.39996 + rnd() * 0.5;
        const rr = 64 + Math.sqrt(i + 1) * 26 + rnd() * 10;
        const w = 58, h = 42;
        const cx = g.r + Math.cos(a) * Math.min(rr, g.r - 30) - w / 2;
        const cy = g.r + Math.sin(a) * Math.min(rr, g.r - 26) - h / 2;
        return `<div class="dot-cap ${e.imageFile ? '' : 'txt'} ${S.selection.has(e.id) ? 'sel' : ''}" data-id="${e.id}" draggable="true" title="${esc(displayTitle(e))}" style="left:${cx.toFixed(0)}px;top:${cy.toFixed(0)}px;width:${w}px;height:${h}px">${e.imageFile ? imgTag(e.imageFile) : esc(displayTitle(e))}</div>`;
      }).join('');
      const label = kind === 'tab'
        ? `<span class="nm" spellcheck="false" data-rename="${esc(name)}">${esc(name)}</span>`
        : `<span class="nm">${kind === 'sug' ? esc(name) : 'Not filed'}</span>`;
      return `<div class="cluster ${kind === 'tab' ? '' : 'suggested'}" data-theme="${kind === 'tab' ? esc(name) : ''}" data-kind="${kind}" style="left:${g.x}px;top:${g.y}px;width:${g.r * 2}px;height:${g.r * 2}px">
        ${thumbs}
        <div class="lbl" style="top:${g.r - 22}px">${label}<div class="ct">${kind === 'sug' ? 'Suggested · ' : ''}${countLabel(g.list.length)}</div>${kind === 'sug' ? `<button class="btn accept" data-accept="${esc(name)}">Make it a theme</button>` : ''}</div>
      </div>`;
    }).join('')}
      <div class="cluster suggested" style="left:${x}px;top:${y}px;width:220px;height:220px">
        <div class="lbl" style="top:90px"><input class="input" id="new-theme" placeholder="New theme" style="width:160px;text-align:center;margin:0 auto"></div></div>
    </div><div class="map-hint">Drag captures between themes. Double-click a name to rename it.</div></div>`;
    zoomMap();
    wireItems(view);
    for (const col of $$('.cluster[data-kind]', view)) {
      col.ondragover = (ev) => { if (isInternal(ev)) { ev.preventDefault(); col.classList.add('drop'); } };
      col.ondragleave = (ev) => { if (!col.contains(ev.relatedTarget)) col.classList.remove('drop'); };
      col.ondrop = (ev) => {
        ev.preventDefault(); ev.stopPropagation();
        col.classList.remove('drop');
        const theme = col.dataset.kind === 'tab' ? col.dataset.theme : null;
        for (const id of dragIds(ev)) { const e = byId(id); if (!e) continue; if (theme) e.tab = theme; else delete e.tab; }
        S.selection.clear(); save(); renderView();
      };
    }
    for (const b of $$('[data-accept]', view)) b.onclick = () => {
      for (const e of projectEntries()) if (!e.tab && e.ai && e.ai.topic === b.dataset.accept) e.tab = e.ai.topic;
      save(); renderView();
    };
    for (const n of $$('[data-rename]', view)) {
      n.ondblclick = () => { n.contentEditable = 'true'; n.focus(); document.getSelection().selectAllChildren(n); };
      n.onkeydown = (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); n.blur(); } };
      n.onblur = () => {
        n.contentEditable = 'false';
        const from = n.dataset.rename, to = trim(n.textContent);
        if (!to || to === from) { n.textContent = from; return; }
        for (const e of projectEntries()) if (e.tab === from) e.tab = to;
        save(); renderView();
      };
    }
    const nt = $('#new-theme', view);
    nt.onkeydown = (ev) => {
      if (ev.key !== 'Enter' || !trim(nt.value)) return;
      S.extraThemes = S.extraThemes || {};
      S.extraThemes[S.project] = [...(S.extraThemes[S.project] || []), trim(nt.value)];
      renderView();
    };
  }
  function zoomMap() {
    const map = $('#map');
    if (!map) return;
    const z = logLerp(MAP_ZOOM, S.mapZ ?? S.mapStep);
    S.mapScaleNow = z;
    map.style.transform = `scale(${z})`;
    map.style.marginBottom = `${parseFloat(map.style.height) * (z - 1)}px`;
    map.style.marginRight = `${parseFloat(map.style.width) * (z - 1)}px`;
  }

  /* ---------- Ask: a panel at the bottom right ---------- */

  const cap = (n) => { try { return window.claude && window.claude.use ? window.claude.use(n) : Promise.resolve(null); } catch { return Promise.resolve(null); } };

  function rank(question, entries) {
    const stop = new Set('the a an and or of to in on for with what why how did we i my is are was were it this that about when which who our me show find'.split(' '));
    const words = question.toLowerCase().match(/[a-z0-9']+/g)?.filter((w) => !stop.has(w) && w.length > 1) || [];
    if (!words.length) return [];
    return entries.map((e) => {
      const t = searchText(e);
      let score = 0;
      for (const w of words) {
        const stem = w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w;
        const hits = t.split(stem).length - 1;
        if (hits) score += 1 + Math.log(hits);
        if (trim(e.rationale).toLowerCase().includes(stem)) score += 1;
      }
      if (e.kind === 'decision') score *= 1.2;
      return { e, score };
    }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score).map((x) => x.e);
  }

  const askPanel = $('#ask-panel');
  let thinkingTimer = null;
  const THINKING_STATES = ['Reading the timeline…', 'Following the decisions…', 'Connecting the captures…'];
  function stopThinkingStates() { clearTimeout(thinkingTimer); thinkingTimer = null; }
  function thinkingHTML() {
    if (!settings.thinkingStates) return '<span class="dim">Thinking…</span>';
    return `<span class="t-think" role="status"><span class="t-think-sizer" aria-hidden="true">Connecting the captures…</span><span class="t-think-text" data-text="${THINKING_STATES[0]}">${THINKING_STATES[0]}</span></span>`;
  }
  function startThinkingStates(root) {
    stopThinkingStates();
    const box = $('.t-think', root);
    if (!box) return;
    let index = 0;
    const cycle = () => {
      thinkingTimer = setTimeout(() => {
        const leaving = $('.t-think-text', box);
        if (!leaving || !document.contains(box)) return stopThinkingStates();
        index = (index + 1) % THINKING_STATES.length;
        leaving.classList.add('is-exit');
        const next = document.createElement('span');
        next.className = 't-think-text is-enter-start';
        next.textContent = THINKING_STATES[index];
        next.dataset.text = THINKING_STATES[index];
        box.appendChild(next);
        setTimeout(() => { void next.offsetWidth; next.classList.remove('is-enter-start'); }, 50);
        setTimeout(() => { leaving.remove(); cycle(); }, 200);
      }, 1800);
    };
    cycle();
  }
  $('#ask-btn').onclick = () => {
    if (!askPanel.hidden) return closePopovers();
    closePopovers();
    askPanel.hidden = false;
    $('#ask-btn').classList.add('on');
    renderAsk();
    $('#ask-q')?.focus();
  };
  function resultHTML(e) {
    return `<div class="result" data-open="${e.id}"><div class="th">${e.imageFile ? imgTag(e.imageFile) : ''}</div>
      <div style="min-width:0"><div class="t">${esc(displayTitle(e))}</div><div class="s">${KINDS[e.kind]} · ${dayLabel(new Date(e.createdAt))}</div></div></div>`;
  }
  function renderAsk() {
    stopThinkingStates();
    const chat = S.chat.filter((m) => m.project === S.project);
    askPanel.innerHTML = `
      <div class="ask-body" id="ask-body">
        ${chat.length ? chat.map((m) => (m.me ? `<div class="bubble me">${esc(m.text)}</div>` : `${m.html ? `<div class="bubble">${m.html}</div>` : ''}${m.ids.slice(0, 6).map(byId).filter(Boolean).map(resultHTML).join('')}`)).join('')
          : `<div class="dim" style="font-size:12px">Ask about ${esc(S.project)} in your own words. Living List finds the captures on the timeline.</div>
             <div class="chips">${['Why did we pick this direction?', 'What did we try and drop?', 'What inspired the look?'].map((s) => `<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>`}
      </div>
      <form id="ask-form"><input class="input" id="ask-q" placeholder="Ask about this list" autocomplete="off"><button class="btn ink">Ask</button></form>`;
    hydrate(askPanel);
    const body = $('#ask-body', askPanel);
    body.scrollTop = body.scrollHeight;
    for (const c of $$('[data-q]', askPanel)) c.onclick = () => ask(c.dataset.q);
    for (const r of $$('[data-open]', askPanel)) r.onclick = () => { S.focusList = [...new Set($$('[data-open]', askPanel).map((x) => x.dataset.open))]; openFocus(r.dataset.open); };
    for (const c of $$('[data-cite]', askPanel)) c.onclick = () => openFocus(c.dataset.cite);
    $('#ask-form', askPanel).onsubmit = (ev) => { ev.preventDefault(); ask($('#ask-q').value); };
    startThinkingStates(askPanel);
  }
  async function ask(question) {
    const p = S.project;
    Status.set(p, 'thinking', { tip: 'Answering your question' });
    try { return await askInner(question); } finally { Status.settle(p); }
  }
  async function askInner(question) {
    question = trim(question);
    if (!question) return;
    const project = S.project;
    const pool = shown();
    const found = rank(question, pool);
    S.chat.push({ project, me: true, text: question });
    const reply = { project, ids: found.map((e) => e.id), html: '' };
    S.chat.push(reply);
    const sample = settings.provider === 'agent' ? await cap('sample') : null;
    if (!sample && (settings.provider === 'agent' || !settings.key)) {
      if (!found.length) reply.html = 'No captures mention that. Try other words.';
      renderAsk();
      return;
    }
    reply.html = thinkingHTML();
    renderAsk();
    const refs = (found.length ? found : pool).slice(0, 40);
    const context = refs.map((e, i) => {
      const bits = [`[${i + 1}] ${e.createdAt.slice(0, 10)} ${KINDS[e.kind]}: ${displayTitle(e)}`];
      if (trim(e.rationale)) bits.push(`why: ${e.rationale}`);
      if (trim(e.alternatives)) bits.push(`also considered: ${e.alternatives}`);
      if (trim(e.body)) bits.push(`text: ${trim(e.body).slice(0, 300)}`);
      if (e.prompt) bits.push(`asked agent: ${e.prompt.slice(0, 200)}`);
      if (e.verdict) bits.push(`verdict: ${VERDICTS[e.verdict]}`);
      if (e.ai?.seen) bits.push(`picture shows: ${e.ai.seen}`);
      return bits.join('\n  ');
    });
    const prompt = `You answer questions about a designer's process log for the project "${project}". Use only the captures below. The "why" lines are the designer's own words; everything else is context. Answer in 2 to 4 plain sentences and cite captures by number in square brackets, like [3]. If the log doesn't say, say so.\n\nQuestion: ${question}\n\nCaptures:\n${context.join('\n')}`;
    const cite = (text) => esc(text).replace(/\[(\d+)\]/g, (m, n) => (refs[n - 1] ? `<span class="cite" data-cite="${refs[n - 1].id}">${n}</span>` : m));
    try {
      let text;
      if (sample) text = (await sample(prompt, { modelTier: 'quick' })).text;
      else {
        const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.model)}:generateContent`, {
          method: 'POST', headers: { 'content-type': 'application/json', 'x-goog-api-key': settings.key },
          body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }] }),
        });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error?.message || res.statusText);
        text = json.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || 'No answer.';
      }
      stopThinkingStates();
      reply.html = cite(text);
      const cited = [...text.matchAll(/\[(\d+)\]/g)].map((m) => refs[m[1] - 1]?.id).filter(Boolean);
      if (cited.length) reply.ids = [...new Set(cited)];
    } catch (err) {
      stopThinkingStates();
      reply.html = `<span class="dim">The selected provider didn’t answer: ${esc(err.message || err.code)}</span>`;
    }
    if (!askPanel.hidden) renderAsk();
  }

  /* ---------- projects page ---------- */

  function renderHome(view) {
    view.innerHTML = `<div class="page"><h2>Lists</h2>
      <div class="covers">${projectNames().map((p) => `
        <div class="cover" data-p="${esc(p)}"><div class="img">${imgTag(coverFile(p))}</div>
        <div class="meta"><span class="nm">${esc(p)}</span><span class="ct">${countLabel(shown(p).length)}</span></div>${listDef(p) ? `<div class="cover-sub">${esc(listDef(p).sub || '')}</div>` : ''}</div>`).join('')}
      </div></div>`;
    hydrate(view);
    for (const c of $$('.cover', view)) c.onclick = () => go('project', c.dataset.p);
  }

  /* ---------- hand off ---------- */

  function markdown(project, entries, media = 'captures') {
    const chron = [...entries].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const oneLine = (s) => (s || '').split(/\n+/).join(' ');
    let out = `# ${project}: design log\n\n_Exported ${new Date().toLocaleString(undefined, { dateStyle: 'long', timeStyle: 'short' })} · ${entries.length} entries_\n\n`;
    if (trim(S.about[project])) out += `> ${trim(S.about[project])}\n\n`;
    const decisions = chron.filter((e) => e.kind === 'decision');
    if (decisions.length) {
      out += '## Decisions at a glance\n\n';
      for (const d of decisions) out += `- **${displayTitle(d)}**${trim(d.rationale) ? ': ' + oneLine(d.rationale) : ''} _(${new Date(d.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })})_\n`;
      out += '\n';
    }
    const ids = new Set(entries.map((e) => e.id.slice(0, 8)));
    const story = Object.values(S.summaries).filter((s) => !s.hidden && (s.sources || []).some((x) => ids.has(x)));
    if (story.length) { out += '## The story\n\n'; for (const s of story) out += `- **${s.title}**: ${oneLine(s.summary)}\n`; out += '\n'; }
    out += '## Timeline\n\n';
    const days = new Map();
    for (const e of chron) { const k = startOf(e.createdAt, 'day').getTime(); if (!days.has(k)) days.set(k, []); days.get(k).push(e); }
    for (const [k, es] of days) {
      out += `### ${new Date(k).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}\n\n`;
      for (const e of es) {
        out += `#### ${timeOf(e.createdAt)} · ${KINDS[e.kind] || e.kind}: ${displayTitle(e)}\n\n`;
        const meta = [];
        if (e.sourceApp) meta.push('in ' + e.sourceApp);
        if (e.windowTitle && e.windowTitle !== displayTitle(e)) meta.push(e.windowTitle);
        if (e.tab) meta.push('theme: ' + e.tab);
        meta.push(...(e.tags || []).map((t) => '#' + t));
        if (meta.length) out += `_${meta.join(' · ')}_\n\n`;
        if (e.kind === 'iteration') {
          if (e.prompt) out += `**You asked ${e.agent || 'the agent'}:** ${oneLine(e.prompt)}\n\n`;
          if (trim(e.expectation)) out += `**You expected:** ${e.expectation}\n\n`;
          const r = [VERDICTS[e.verdict], e.diffStat].filter(Boolean);
          if (r.length) out += `**Result:** ${r.join(' · ')}\n\n`;
          if (trim(e.summary)) out += `_${e.agent || 'Agent'}: ${oneLine(e.summary)}_\n\n`;
        }
        if (e.kind === 'text') out += trim(e.body).split('\n').map((l) => '> ' + l).join('\n') + '\n\n';
        else if (trim(e.body) && trim(e.body) !== displayTitle(e)) out += e.body + '\n\n';
        if (trim(e.rationale)) out += `**Why:** ${e.rationale}\n\n`;
        if (e.ai?.seen) out += `_Living List saw: ${oneLine(e.ai.seen)}${e.ai.changed ? ' Changed: ' + oneLine(e.ai.changed) : ''}_\n\n`;
        if (trim(e.alternatives)) out += `**Also considered:** ${e.alternatives}\n\n`;
        if (trim(e.link)) out += `<${e.link}>\n\n`;
        if (e.kind === 'recording' && e.mediaFile) out += `[▶ Recording${e.duration ? ` (${Math.round(e.duration)} s)` : ''}](${media}/${e.mediaFile})\n\n`;
        if (e.frames && e.frames.length > 1) {
          for (const f of e.frames) { if (f.imageFile) out += `![${f.name || 'Frame'}](${media}/${f.imageFile})\n`; if (f.link) out += `<${f.link}>\n`; }
          out += '\n';
        } else if (e.kind !== 'text' && e.imageFile) out += `![${displayTitle(e)}](${media}/${e.imageFile})\n\n`;
      }
    }
    return out;
  }
  function guide(project, files) {
    return `# ${project}\n\nA design project documented in Living List, handed off on ${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}.\n\n${trim(S.about[project]) ? trim(S.about[project]) + '\n\n' : ''}## How to read this folder\n\n- **HANDOFF.md**: the story and the decisions, by day. Start here.\n- **captures/**: ${files} pictures, recordings and texts the story points to.\n- **moments.json**: every moment, raw, as Living List keeps it.\n\nThe designer's own words are the "Why" lines; everything else (what Living List saw, what an agent said it did) is context, not intent. Ask before treating a capture as a decision.\n`;
  }

  const handoffKey = () => `handoff:${S.source.key}:${S.project}`;
  function handoffList(mode) {
    const since = ls.get(handoffKey(), null);
    return shown().filter((e) => mode === 'all' || !since || e.createdAt > since);
  }

  function renderHandoff(view) {
    S.handoffMode = S.handoffMode || 'all';
    const since = ls.get(handoffKey(), null);
    const list = handoffList(S.handoffMode);
    const media = new Set();
    for (const e of list) for (const n of [e.imageFile, e.mediaFile, ...(e.frames || []).map((f) => f.imageFile)]) if (n) media.add(n);
    const pics = list.filter((e) => e.imageFile).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 2);
    const agentPrompt = `Use the Living List MCP tools to open “${S.project}”. Review its timeline, sources, summaries and existing notes. Create or update the Notes view for me: summarize what changed, preserve source links, call out important patterns, and add clear follow-ups. Do not delete timeline items or change monitor settings unless I explicitly ask. When you finish, tell me what you added to Notes.`;
    view.innerHTML = `<div class="page handoff"><div>
      <h2>${esc(S.project)}</h2>
      <div class="summary" contenteditable="true" spellcheck="false" data-placeholder="What is this list, and what are you trying to find out?">${esc(S.about[S.project] || '')}</div>
      <div class="sec-label">Prompt your agent</div>
      <div class="agent-handoff-prompt">${esc(agentPrompt)}</div>
      <button class="btn ink" id="handoff-agent">Copy agent prompt</button>
      <div class="sec-label">Included files</div>
      <div class="files">
        <span class="f">CLAUDE.md</span><span>How to read all of this</span>
        <span class="f">HANDOFF.md</span><span>The story and decisions, by day</span>
        <span class="f">captures/</span><span>${media.size} pictures, recordings and texts</span>
        <span class="f">moments.json</span><span>Every moment, raw</span>
      </div>
      <div class="sec-label">${countLabel(list.length)}</div>
      <div class="strip">${pics.map((e) => `<div class="s">${imgTag(e.imageFile)}</div>`).join('')}${list.length > pics.length ? `<div class="s">${list.length - pics.length}+</div>` : ''}</div>
      <div class="send">
        <div class="seg"><button data-hm="all" class="${S.handoffMode === 'all' ? 'on' : ''}">Everything</button><button data-hm="new" class="${S.handoffMode === 'new' ? 'on' : ''}">What’s new</button></div>
        <button class="btn ink" id="handoff-zip" ${list.length ? '' : 'disabled'}>Download folder</button>
        <button class="btn" id="handoff-copy" ${list.length ? '' : 'disabled'}>Copy story</button>
      </div>
      <p class="hint" style="margin:12px 0 0 16px">${since ? `Last handed off ${new Date(since).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.` : 'Not handed off yet.'} Unzip it next to your code and tell your agent to read CLAUDE.md.</p>
    </div><div class="md">${esc(markdown(S.project, list))}</div></div>`;
    hydrate(view);
    const sum = $('.summary', view);
    sum.oninput = () => { S.about[S.project] = sum.textContent; clearTimeout(saveAbout.t); saveAbout.t = setTimeout(saveAbout, 500); };
    $('#handoff-agent').onclick = async () => { try { await navigator.clipboard.writeText(agentPrompt); toast('Copied the agent prompt'); } catch { toast('Couldn’t copy here.'); } };
    for (const b of $$('[data-hm]', view)) b.onclick = () => { S.handoffMode = b.dataset.hm; renderView(); };
    $('#handoff-copy').onclick = async () => { try { await navigator.clipboard.writeText(markdown(S.project, list)); toast('Copied the story'); } catch { toast('Couldn’t copy here.'); } };
    $('#handoff-zip').onclick = async (ev) => {
      ev.target.disabled = true;
      ev.target.textContent = `Packing 0 of ${media.size}`;
      try {
        const files = [];
        let n = 0;
        for (const name of media) {
          const b = await S.source.blob(name);
          if (b) files.push({ name: `captures/${name}`, data: new Uint8Array(await b.arrayBuffer()) });
          ev.target.textContent = `Packing ${++n} of ${media.size}`;
        }
        files.unshift(
          { name: 'CLAUDE.md', data: guide(S.project, media.size) },
          { name: 'HANDOFF.md', data: markdown(S.project, list) },
          { name: 'moments.json', data: Store.pretty(list) },
        );
        const safe = S.project.replace(/[\/:\\?%*|"<>]/g, '-');
        await download(Zip.build(files.map((f) => ({ ...f, name: `${safe}/${f.name}` }))), `${safe} hand off.zip`);
        ls.set(handoffKey(), Store.isoDate(new Date()));
      } finally { renderView(); }
    };
  }
  async function download(blob, name) {
    const dl = await cap('downloads');
    if (dl) {
      try { await dl.save({ filename: name, data: blob }); } catch (err) { if (err && err.code !== 'declined') toast('Download didn’t go through.'); }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ---------- focus: one capture over the archive ---------- */

  const overlay = $('#overlay');
  function closeOverlay() { overlay.hidden = true; overlay.innerHTML = ''; S.overlayKeys = null; renderView(); renderSidebar(); }
  overlay.addEventListener('mousedown', (ev) => { if (ev.target === overlay) closeOverlay(); });
  const sizeOf = (bytes) => (bytes > 1e6 ? `${(bytes / 1e6).toFixed(1)}MB` : `${Math.round(bytes / 1e3)}KB`);

  function openFocus(id, frameIndex = 0) {
    const e = byId(id);
    if (!e) return;
    const frames = e.frames && e.frames.length > 1 ? e.frames : null;
    const frame = frames ? frames[frameIndex] : null;
    const imgFile = frame ? frame.imageFile : e.imageFile;
    let media;
    if (e.kind === 'recording' && e.mediaFile) media = `<video controls autoplay muted loop playsinline data-media="${esc(e.mediaFile)}"></video>`;
    else if (imgFile) media = imgTag(imgFile, displayTitle(e));
    else media = `<div class="txtcap">${esc(trim(e.body) || displayTitle(e))}</div>`;
    if (frames) media += `<div class="fr">${frames.map((f, i) => `<button class="${i === frameIndex ? 'on' : ''}" data-frame="${i}" title="${esc(f.name || '')}">${imgTag(f.imageFile)}</button>`).join('')}</div>`;
    const themes = [...new Set(S.entries.filter((x) => x.project === e.project && x.tab).map((x) => x.tab))];
    const link = (frame && frame.link) || e.link;
    const src = link && /^https:\/\//.test(link)
      ? `<a href="${esc(link)}" target="_blank" rel="noopener">${esc(e.sourceApp === 'Figma' || /figma\.com/.test(link) ? 'Figma' : link.replace(/^https:\/\/(www\.)?/, '').split('/')[0])}</a>`
      : esc(e.sourceApp || '—');
    const file = e.kind === 'recording' ? e.mediaFile : imgFile;
    const ext = file ? file.split('.').pop().toUpperCase() : KINDS[e.kind];
    const when = new Date(e.createdAt);
    const facts = [
      ['Captured', when.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: when.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })],
      ['Source', src],
      ['Type', `<span id="f-type">${esc(ext)}</span>`],
    ];
    if (imgFile && e.kind !== 'recording') facts.push(['Size', '<span id="f-size">—</span>']);
    if (e.duration) facts.push(['Length', `${Math.round(e.duration)} s`]);
    if (e.kind === 'iteration') {
      if (e.agent) facts.push(['Agent', esc(e.agent)]);
      if (e.prompt) facts.push(['You asked', esc(e.prompt)]);
      if (e.summary) facts.push(['It did', esc(e.summary)]);
      if (e.diffStat) facts.push(['Changes', esc(e.diffStat)]);
      facts.push(['Verdict', `<select data-f="verdict"><option value="">None</option>${Object.entries(VERDICTS).map(([k, v]) => `<option value="${k}" ${e.verdict === k ? 'selected' : ''}>${v}</option>`).join('')}</select>`]);
    }
    if (e.kind === 'decision' || trim(e.alternatives)) facts.push(['Also considered', `<input data-f="alternatives" value="${esc(e.alternatives)}" placeholder="Add">`]);
    facts.push(['Theme', `<input data-f="tab" list="theme-list" value="${esc(e.tab || '')}" placeholder="${esc(e.ai?.topic ? e.ai.topic + ' (suggested)' : 'None')}"><datalist id="theme-list">${themes.map((t) => `<option value="${esc(t)}">`).join('')}</datalist>`]);
    facts.push(['List', `<select data-f="project">${projectNames().map((p) => `<option ${p === e.project ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select>`]);
    overlay.innerHTML = `
      <div class="panel">
        <div class="media">${media}</div>
        <div class="vline"></div>
        <div class="info">
          <div class="nav">
            <span class="tool" data-nav="-1" title="Previous (←)">${icon('left')}</span>
            <span class="tool" data-nav="1" title="Next (→)">${icon('right')}</span>
            <span class="tool" data-close title="Close (Esc)">${icon('close')}</span>
          </div>
          <div class="ttl" contenteditable="true" spellcheck="false" data-edit="title" data-placeholder="${esc(displayTitle(e))}">${esc(e.title)}</div>
          <div class="desc" contenteditable="true" spellcheck="false" data-edit="rationale" data-placeholder="Add a line about why">${esc(e.rationale)}</div>
          ${['note', 'capture', 'inspiration', 'link', 'decision'].includes(e.kind) && trim(e.body) ? `<div class="desc" style="margin-top:12px;color:var(--ink3)" contenteditable="true" data-edit="body">${esc(e.body)}</div>` : ''}
          <dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
          ${e.ai?.seen ? `<div class="saw">Living List saw: ${esc(e.ai.seen)}${e.ai.changed ? ` ${esc(e.ai.changed)}` : ''}</div>` : ''}
          <div class="icons">
            ${file ? `<span class="tool" data-download title="Download">${icon('download')}</span>` : ''}
            ${imgFile && e.kind !== 'recording' ? `<span class="tool" data-studio title="Export studio">${icon('pencil')}</span>` : ''}
            <span class="tool" data-fav title="Star">${icon(e.favorite ? 'starOn' : 'star')}</span>
            <span class="tool" data-dismiss title="Dismiss">${icon('close')}</span>
            ${e.original?.image ? `<span class="tool" data-revert title="Back to the original">${icon('revert')}</span>` : ''}
            <span class="tool" data-delete title="Delete">${icon('trash')}</span>
          </div>
        </div>
      </div>`;
    overlay.hidden = false;
    hydrate(overlay);
    const mainImg = $('.media > img', overlay);
    if (mainImg) mainImg.addEventListener('load', () => { const s = $('#f-size', overlay); if (s) s.textContent = `${mainImg.naturalWidth} × ${mainImg.naturalHeight}`; });
    if (file) S.source.blob(file).then((b) => { const t = $('#f-type', overlay); if (b && t) t.textContent = `${ext} ${sizeOf(b.size)}`; }).catch(() => {});
    const video = $('video[data-media]', overlay);
    if (video) S.source.url(video.dataset.media).then((u) => { video.src = u; });
    for (const f of $$('[data-edit]', overlay)) {
      f.addEventListener('input', () => { e[f.dataset.edit] = f.innerText.replace(/\n$/, ''); save(); });
      if (f.classList.contains('ttl')) f.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); f.blur(); } });
    }
    for (const f of $$('[data-f]', overlay)) {
      f.addEventListener(f.tagName === 'SELECT' ? 'change' : 'input', () => {
        const k = f.dataset.f, v = f.value;
        if (k === 'tab' || k === 'verdict') { if (trim(v)) e[k] = trim(v); else delete e[k]; } else e[k] = v;
        save();
      });
    }
    $('[data-close]', overlay).onclick = closeOverlay;
    $('[data-fav]', overlay).onclick = () => { e.favorite = !e.favorite; if (!e.favorite) delete e.favorite; save(); applyTasteAction('star', e, Boolean(e.favorite)); openFocus(id, frameIndex); };
    $('[data-dismiss]', overlay).onclick = () => {
      const index = S.focusList.indexOf(id);
      e.dismissed = true;
      S.focusList = S.focusList.filter((itemId) => itemId !== id);
      save();
      applyTasteAction('dismiss', e, true);
      const next = S.focusList[index] || S.focusList[index - 1];
      if (next) openFocus(next); else { closeOverlay(); renderAll(); }
      toast('Dismissed · click to undo', () => {
        delete e.dismissed;
        save();
        applyTasteAction('dismiss', e, false);
        renderAll();
      });
    };
    for (const b of $$('[data-nav]', overlay)) b.onclick = () => nav(+b.dataset.nav);
    for (const b of $$('[data-frame]', overlay)) b.onclick = () => openFocus(id, +b.dataset.frame);
    $('[data-studio]', overlay)?.addEventListener('click', () => openStudio(id, imgFile));
    $('[data-download]', overlay)?.addEventListener('click', async () => download(await S.source.blob(file), file));
    $('[data-revert]', overlay)?.addEventListener('click', () => { e.imageFile = e.original.image; if (e.frames?.length) e.frames[0].imageFile = e.original.image; delete e.original; save(); openFocus(id); });
    const del = $('[data-delete]', overlay);
    del.onclick = () => {
      if (!del.classList.contains('armed')) { del.classList.add('armed'); del.title = 'Click again to delete'; toast('Click the bin again to delete'); return; }
      const i = S.focusList.indexOf(id);
      S.entries = S.entries.filter((x) => x.id !== id);
      S.focusList = S.focusList.filter((x) => x !== id);
      save();
      toast('Deleted');
      const next = S.focusList[i] || S.focusList[i - 1];
      if (next) openFocus(next); else closeOverlay();
    };
    function nav(d) {
      const next = S.focusList[S.focusList.indexOf(id) + d];
      if (next) openFocus(next);
    }
    S.overlayKeys = (ev) => {
      const typing = ev.target.matches('input, textarea, select, [contenteditable=true]');
      if (ev.key === 'Escape') { if (typing) ev.target.blur(); else closeOverlay(); }
      else if (!typing && ev.key === 'ArrowRight') nav(1);
      else if (!typing && ev.key === 'ArrowLeft') nav(-1);
    };
  }

  /* ---------- export studio (pictures) ---------- */

  const BACKGROUNDS = [
    { id: 'none', css: 'repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0 / 8px 8px' },
    { id: 'white', fill: '#ffffff' }, { id: 'grey', fill: '#f2f2f2' }, { id: 'ink', fill: '#111111' },
    { id: 'dusk', grad: ['#6e8efb', '#a777e3'] }, { id: 'peach', grad: ['#ffb199', '#ff0844'] },
    { id: 'mint', grad: ['#d4fc79', '#96e6a1'] }, { id: 'sky', grad: ['#a1c4fd', '#c2e9fb'] },
  ];
  async function openStudio(id, file) {
    const e = byId(id);
    const img = new Image();
    img.src = await S.source.url(file);
    await img.decode().catch(() => {});
    const o = { bg: 'grey', pad: 8, radius: 12, shadow: 40, width: 'original', crop: [0, 0, 0, 0] };
    const panel = $('.panel', overlay);
    $('.media', panel).innerHTML = '<canvas id="studio-canvas"></canvas>';
    $('.info', panel).innerHTML = `
      <div class="nav"><span class="tool" data-back title="Back (Esc)">${icon('close')}</span></div>
      <div class="ttl">Export studio</div>
      <div class="studio">
        <div class="field"><span>Background</span><div class="swatches">${BACKGROUNDS.map((b) => `<button class="swatch ${b.id === o.bg ? 'on' : ''}" data-bg="${b.id}" title="${b.id}" style="background:${b.css || b.fill || `linear-gradient(135deg, ${b.grad[0]}, ${b.grad[1]})`}"></button>`).join('')}</div></div>
        <label class="field"><span>Padding</span><input type="range" min="0" max="25" value="${o.pad}" data-o="pad"></label>
        <label class="field"><span>Corners</span><input type="range" min="0" max="48" value="${o.radius}" data-o="radius"></label>
        <label class="field"><span>Shadow</span><input type="range" min="0" max="100" value="${o.shadow}" data-o="shadow"></label>
        <div class="field"><span>Crop: top, right, bottom, left</span>${[0, 1, 2, 3].map((i) => `<input type="range" min="0" max="45" value="0" data-crop="${i}">`).join('')}</div>
        <label class="field"><span>Size</span><select class="input" data-o="width"><option value="original">Original, ${img.naturalWidth} wide</option><option value="2400">2400</option><option value="1600">1600</option><option value="1200">1200</option><option value="800">800</option></select></label>
        <div style="display:flex;gap:8px"><button class="btn ink" data-save-png>Save PNG</button><button class="btn" data-save-archive>Use in archive</button></div>
        <p class="hint" style="margin:0">“Use in archive” replaces the picture and keeps the original to go back to.</p>
      </div>`;
    const canvas = $('#studio-canvas', overlay);
    function draw() {
      const iw = img.naturalWidth, ih = img.naturalHeight;
      const [ct, cr, cb, cl] = o.crop.map((c) => c / 100);
      const sx = iw * cl, sy = ih * ct, sw = iw * (1 - cl - cr), sh = ih * (1 - ct - cb);
      const target = o.width === 'original' ? sw : +o.width;
      const pad = Math.round(Math.max(sw, sh) * o.pad / 100);
      const scale = target / (sw + 2 * pad);
      const p = pad * scale, dw = sw * scale, dh = sh * scale;
      const W = Math.round(dw + 2 * p), H = Math.round(dh + 2 * p);
      canvas.width = W; canvas.height = H;
      const g = canvas.getContext('2d');
      g.clearRect(0, 0, W, H);
      const bg = BACKGROUNDS.find((b) => b.id === o.bg);
      if (bg.fill) { g.fillStyle = bg.fill; g.fillRect(0, 0, W, H); }
      if (bg.grad) { const lg = g.createLinearGradient(0, 0, W, H); lg.addColorStop(0, bg.grad[0]); lg.addColorStop(1, bg.grad[1]); g.fillStyle = lg; g.fillRect(0, 0, W, H); }
      const unit = Math.max(dw, dh) / 1000;
      const r = o.radius * unit;
      g.save();
      if (o.shadow) { g.shadowColor = `rgba(0,0,0,${0.12 + o.shadow / 400})`; g.shadowBlur = o.shadow * unit; g.shadowOffsetY = g.shadowBlur / 3; }
      g.beginPath(); g.roundRect(p, p, dw, dh, r); g.fillStyle = '#fff'; g.fill();
      g.restore();
      g.save(); g.beginPath(); g.roundRect(p, p, dw, dh, r); g.clip();
      g.drawImage(img, sx, sy, sw, sh, p, p, dw, dh);
      g.restore();
    }
    draw();
    for (const s of $$('[data-bg]', overlay)) s.onclick = () => { o.bg = s.dataset.bg; $$('[data-bg]', overlay).forEach((x) => x.classList.toggle('on', x === s)); draw(); };
    for (const r of $$('[data-o]', overlay)) r.oninput = r.onchange = () => { o[r.dataset.o] = r.dataset.o === 'width' ? r.value : +r.value; draw(); };
    for (const r of $$('[data-crop]', overlay)) r.oninput = () => { o.crop[+r.dataset.crop] = +r.value; draw(); };
    const png = () => new Promise((res) => canvas.toBlob(res, 'image/png'));
    $('[data-save-png]', overlay).onclick = async () => download(await png(), `${displayTitle(e).replace(/[\/:\\?%*|"<>]/g, '-').slice(0, 60)}.png`);
    $('[data-save-archive]', overlay).onclick = async () => {
      const name = await S.source.addFile(await png(), 'png');
      if (!e.original) e.original = { image: e.imageFile };
      e.imageFile = name;
      if (e.frames && e.frames.length) e.frames[0].imageFile = name;
      save();
      toast('Saved. The original is kept.');
      openFocus(id);
    };
    $('[data-back]', overlay).onclick = () => openFocus(id);
    S.overlayKeys = (ev) => { if (ev.key === 'Escape') openFocus(id); };
  }

  /* ---------- bring anything in ---------- */

  const main = $('#main');
  let dragDepth = 0;
  main.addEventListener('dragenter', (ev) => { if (isInternal(ev) || S.screen === 'home' || S.screen === 'monitor') return; dragDepth++; $('#drop-project').textContent = S.project; $('#drop-hint').hidden = false; });
  main.addEventListener('dragleave', (ev) => { if (isInternal(ev)) return; if (--dragDepth <= 0) { dragDepth = 0; $('#drop-hint').hidden = true; } });
  main.addEventListener('dragover', (ev) => { if (!isInternal(ev)) ev.preventDefault(); });
  main.addEventListener('drop', (ev) => {
    if (isInternal(ev)) return;
    ev.preventDefault();
    dragDepth = 0;
    $('#drop-hint').hidden = true;
    if (S.screen === 'home' || S.screen === 'monitor') return toast('Open a list, then drop files on it.');
    const files = [...ev.dataTransfer.files];
    const url = ev.dataTransfer.getData('text/uri-list') || ev.dataTransfer.getData('text/plain');
    if (files.length) reviewImport(files);
    else if (/^https?:\/\//.test(trim(url))) {
      const e = newEntry('link', S.project);
      e.link = trim(url.split('\n')[0]);
      e.title = e.link.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
      e.sourceApp = 'Browser';
      S.entries.push(e); save(); applyTasteAction('add-url', e); renderAll(); openFocus(e.id);
    }
  });
  function guessKind(f) {
    const n = f.name.toLowerCase();
    if (f.type.startsWith('image/')) return 'capture';
    if (f.type.startsWith('video/')) return 'recording';
    if (/\.(webloc|url)$/.test(n)) return 'link';
    if (/\.(md|markdown|txt|text)$/.test(n) || f.type.startsWith('text/plain')) return 'note';
    if (/\.html?$/.test(n)) return 'prototype';
    return null;
  }
  const localInput = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  function reviewImport(files) {
    const rows = files.map((f) => ({ f, kind: guessKind(f), date: new Date(f.lastModified || Date.now()), title: f.name.replace(/\.[^.]+$/, '') }));
    overlay.innerHTML = `<div class="sheet" style="width:min(760px,100%)">
      <div class="sheet-head"><span>Bring ${rows.length} ${rows.length === 1 ? 'file' : 'files'} into ${esc(S.project)}</span><span class="tool" data-close>${icon('close')}</span></div>
      <div class="dim" style="font-size:12px">Check the kind and date before they’re added. The date places each one on the timeline.</div>
      <div style="display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto">${rows.map((r, i) => `
        <div class="import-row" data-i="${i}">
          <input type="checkbox" ${r.kind && r.kind !== 'prototype' ? 'checked' : 'disabled'}>
          ${r.kind === 'capture' ? `<img class="th" data-local="${i}">` : '<span class="th"></span>'}
          <input class="input" value="${esc(r.title)}" data-title>
          ${r.kind === 'prototype' ? '<span class="dim" style="font-size:11px">Prototypes open in the Mac app</span>' : r.kind ? `<select class="input" data-kind>${['capture', 'inspiration', 'recording', 'note', 'link'].map((k) => `<option value="${k}" ${k === r.kind ? 'selected' : ''}>${KINDS[k]}</option>`).join('')}</select>` : '<span class="dim" style="font-size:11px">Not supported</span>'}
          <input class="input" type="datetime-local" value="${localInput(r.date)}" data-date>
        </div>`).join('')}</div>
      <div class="actions"><button class="btn" data-close>Cancel</button><button class="btn ink" data-add>Add</button></div></div>`;
    overlay.hidden = false;
    for (const img of $$('img[data-local]', overlay)) img.src = URL.createObjectURL(rows[+img.dataset.local].f);
    for (const b of $$('[data-close]', overlay)) b.onclick = closeOverlay;
    S.overlayKeys = (ev) => { if (ev.key === 'Escape') closeOverlay(); };
    $('[data-add]', overlay).onclick = async (ev) => {
      ev.target.disabled = true;
      ev.target.textContent = 'Adding…';
      let n = 0;
      for (const el of $$('.import-row', overlay)) {
        if (!$('input[type=checkbox]', el).checked) continue;
        const r = rows[+el.dataset.i];
        const e = newEntry($('[data-kind]', el)?.value || r.kind, S.project);
        e.createdAt = Store.isoDate(new Date($('[data-date]', el).value));
        e.title = trim($('[data-title]', el).value);
        e.sourceApp = 'Imported';
        const ext = (r.f.name.split('.').pop() || 'bin').toLowerCase();
        try {
          if (r.f.type.startsWith('image/')) e.imageFile = await S.source.addFile(r.f, ext);
          else if (r.f.type.startsWith('video/')) {
            e.mediaFile = await S.source.addFile(r.f, ext);
            const poster = await videoPoster(r.f);
            if (poster) { e.imageFile = await S.source.addFile(poster.blob, 'jpg'); e.duration = poster.duration; }
          } else if (r.kind === 'link') e.link = ((await r.f.text()).match(/https?:\/\/[^\s<"]+/) || [''])[0];
          else if (r.kind === 'note') e.body = await r.f.text();
          S.entries.push(e);
          if (e.kind === 'link' && e.link) applyTasteAction('add-url', e);
          n++;
        } catch (err) { toast(`Could not add ${r.f.name}: ${err.message}`); }
      }
      save();
      closeOverlay();
      toast(`Added ${n} to ${S.project}`);
    };
  }
  function videoPoster(file) {
    return new Promise((resolve) => {
      const v = document.createElement('video');
      v.muted = true; v.preload = 'auto';
      v.src = URL.createObjectURL(file);
      v.onloadeddata = () => { v.currentTime = Math.min(0.5, (v.duration || 1) / 2); };
      v.onseeked = () => {
        const c = document.createElement('canvas');
        c.width = v.videoWidth; c.height = v.videoHeight;
        c.getContext('2d').drawImage(v, 0, 0);
        c.toBlob((blob) => resolve(blob ? { blob, duration: v.duration } : null), 'image/jpeg', 0.85);
      };
      v.onerror = () => resolve(null);
      setTimeout(() => resolve(null), 8000);
    });
  }

  /* ---------- settings ---------- */

  function openSettings() {
    overlay.innerHTML = `<div class="sheet">
      <div class="sheet-head"><span>Settings</span><span class="tool" data-close>${icon('close')}</span></div>
      <label class="field"><span>Provider</span><select class="input" id="set-provider"><option value="agent" ${settings.provider === 'agent' ? 'selected' : ''}>Connected agent</option><option value="browser" ${settings.provider === 'browser' ? 'selected' : ''}>Browser model</option></select></label>
      <label class="field"><span>API key</span><input class="input" id="set-key" type="password" value="${esc(settings.key)}" placeholder="Optional for connected agents" autocomplete="off"></label>
      <label class="field"><span>Model</span><input class="input" id="set-model" value="${esc(settings.model)}" placeholder="Use the provider default"></label>
      ${S.source && !S.source.writable ? `<div class="field"><span>Edits</span><div style="display:flex;gap:8px"><button class="btn" id="dl-entries">Download entries.json</button><button class="btn" id="reset-edits">Discard my edits</button></div>
        <p class="hint" style="margin:0">This archive is read-only here, so edits live in this browser. Download entries.json to put them back in the Archive folder (quit Margin first).</p></div>` : ''}
      <div class="actions"><button class="btn ink" id="set-save">Done</button></div></div>`;
    overlay.hidden = false;
    $('[data-close]', overlay).onclick = closeOverlay;
    $('#set-save').onclick = () => { settings.provider = $('#set-provider').value; settings.key = trim($('#set-key').value); settings.model = trim($('#set-model').value) || settings.model; closeOverlay(); renderAll(); };
    $('#dl-entries')?.addEventListener('click', () => download(new Blob([Store.pretty(S.entries)], { type: 'application/json' }), 'entries.json'));
    $('#reset-edits')?.addEventListener('click', async () => { await S.source.resetEdits(); closeOverlay(); open(S.source); toast('Back to the archive as it was'); });
    S.overlayKeys = (ev) => { if (ev.key === 'Escape') closeOverlay(); };
  }

  /* ---------- Exa Monitors (read-only, never written to the archive) ---------- */

  const EXA = 'https://api.exa.ai';
  const MON = { list: null, runs: {}, loading: false, error: '', loadingRuns: {} };
  const monitorById = (id) => (MON.list || []).find((m) => m.id === id);
  const monitorName = (m) => (m && (trim(m.name) || trim(m.search && m.search.query))) || 'Monitor';
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  function resetMonitors() { MON.list = null; MON.runs = {}; MON.error = ''; MON.loadingRuns = {}; if (S.screen === 'monitor') S.screen = 'home'; }
  async function exaGet(path) {
    const res = await fetch(EXA + path, { headers: { 'x-api-key': settings.exaKey } });
    if (!res.ok) {
      let msg = '';
      try { const j = await res.json(); msg = j.error || j.message || ''; } catch { /* not json */ }
      throw new Error(res.status === 401 || res.status === 403 ? 'Exa didn’t accept that key.' : `Exa answered ${res.status}${msg ? ': ' + msg : ''}`);
    }
    return res.json();
  }
  async function loadMonitors() {
    if (!settings.exaKey || MON.loading) return;
    MON.loading = true; MON.error = '';
    renderMonitorsSidebar();
    try {
      const all = [];
      let cursor = null;
      for (let page = 0; page < 5; page++) {
        const j = await exaGet('/monitors?limit=100' + (cursor ? '&cursor=' + encodeURIComponent(cursor) : ''));
        all.push(...(j.data || []));
        if (!j.hasMore || !j.nextCursor) break;
        cursor = j.nextCursor;
      }
      MON.list = all;
      await Promise.all(all.map((m) => loadRuns(m.id, true)));
    } catch (err) { MON.error = err.message || 'Couldn’t reach Exa.'; MON.list = MON.list || []; }
    MON.loading = false;
    renderMonitorsSidebar();
    if (S.screen === 'monitor') { renderCrumbs(); renderView(); }
  }
  async function loadRuns(id, quiet) {
    MON.loadingRuns[id] = true;
    try {
      const j = await exaGet(`/monitors/${encodeURIComponent(id)}/runs?limit=50`);
      MON.runs[id] = { data: j.data || [], error: '' };
    } catch (err) { MON.runs[id] = { data: (MON.runs[id] && MON.runs[id].data) || [], error: err.message }; }
    MON.loadingRuns[id] = false;
    if (!quiet) { renderMonitorsSidebar(); if (S.screen === 'monitor' && S.monitorId === id) renderView(); }
  }
  const runResults = (r) => (r && r.output && Array.isArray(r.output.results) ? r.output.results : []);
  const monitorCount = (id) => ((MON.runs[id] && MON.runs[id].data) || []).reduce((n, r) => n + runResults(r).length, 0);

  function renderMonitorsSidebar() {
    const nav = $('#monitors');
    if (!nav) return;
    if (!settings.exaKey) {
      nav.innerHTML = `<button class="project monitor connect" id="exa-connect"><span class="side-ic" data-icon="radar"></span><span class="side-name">Connect Exa</span></button>`;
      paintIcons(nav);
      $('#exa-connect').onclick = () => openSettings();
      return;
    }
    if (MON.list === null) {
      nav.innerHTML = `<div class="project monitor"><span class="side-ic" data-icon="radar"></span><span class="side-name dim">Loading monitors…</span></div>`;
      paintIcons(nav);
      if (!MON.loading) loadMonitors();
      return;
    }
    const rows = MON.list.map((m) => `
      <button class="project monitor ${S.screen === 'monitor' && S.monitorId === m.id ? 'on' : ''}" data-monitor="${esc(m.id)}" title="${esc(monitorName(m))}">
        <span class="side-ic" data-icon="radar"></span><span class="side-name">${esc(monitorName(m))}</span><span class="dot ${m.status === 'active' ? 'active' : ''}" title="${esc(m.status || '')}"></span><span class="count">${MON.runs[m.id] ? monitorCount(m.id) : '·'}</span>
      </button>`).join('');
    const note = MON.error ? `<button class="project monitor connect" id="exa-retry" title="${esc(MON.error)}"><span class="side-ic" data-icon="revert"></span><span class="side-name">${esc(MON.error)} Retry</span></button>`
      : !MON.list.length ? `<div class="project monitor"><span class="side-ic" data-icon="radar"></span><span class="side-name dim">No monitors yet</span></div>` : '';
    nav.innerHTML = rows + note;
    paintIcons(nav);
    for (const el of $$('[data-monitor]', nav)) el.onclick = () => { S.monitorId = el.dataset.monitor; go('monitor'); };
    $('#exa-retry')?.addEventListener('click', () => { MON.list = null; loadMonitors(); });
  }

  const whenOf = (iso) => (iso ? `${dayLabel(new Date(iso))}, ${timeOf(iso)}` : '');
  function contentText(c) {
    if (c == null) return '';
    if (typeof c === 'string') return c;
    if (typeof c === 'object' && !Array.isArray(c)) {
      const s = Object.values(c).filter((v) => typeof v === 'string');
      if (s.length) return s.join('\n');
    }
    try { return JSON.stringify(c, null, 1).slice(0, 600); } catch { return ''; }
  }
  const FAIL = {
    api_key_invalid: 'The API key was not valid', insufficient_credits: 'Out of Exa credits', invalid_params: 'The monitor’s search settings were invalid',
    rate_limited: 'Rate limited', source_not_available: 'Source not available', forbidden: 'Not allowed', search_unavailable: 'Search was unavailable',
    search_failed: 'The search failed', internal_error: 'Exa had an internal error',
  };

  function renderMonitor(view) {
    const m = monitorById(S.monitorId);
    if (!m) { view.innerHTML = `<div class="empty">${MON.loading ? 'Loading…' : 'That monitor isn’t in your Exa account any more.'}</div>`; return; }
    const pack = MON.runs[m.id];
    const runs = ((pack && pack.data) || []).slice().sort((a, b) => (b.completedAt || b.createdAt || '').localeCompare(a.completedAt || a.createdAt || ''));
    const lastDone = runs.find((r) => r.status === 'completed');
    const status = [
      m.status ? m.status[0].toUpperCase() + m.status.slice(1) : '',
      lastDone ? `Last run ${whenOf(lastDone.completedAt || lastDone.createdAt)}` : 'No completed runs yet',
      m.nextRunAt ? `Next run ${whenOf(m.nextRunAt)}` : '',
    ].filter(Boolean).join(' · ');
    const query = m.search && m.search.query && trim(m.name) ? `<div class="q">${esc(m.search.query)}</div>` : '';
    const body = !pack ? '<div class="empty">Loading runs…</div>'
      : pack.error && !runs.length ? `<div class="empty">${esc(pack.error)}</div>`
      : !runs.length ? '<div class="empty">This monitor hasn’t run yet.</div>'
      : runs.map((r) => {
        const when = r.completedAt || r.failedAt || r.startedAt || r.createdAt;
        const res = runResults(r);
        const head = contentText(r.output && r.output.content);
        let inner;
        if (r.status === 'failed') inner = `<div class="fail">Run failed: ${esc(FAIL[r.failReason] || r.failReason || 'no reason given')}</div>`;
        else if (r.status === 'cancelled') inner = '<div class="pending">Run cancelled</div>';
        else if (r.status === 'pending' || r.status === 'running') inner = `<div class="pending">${r.status === 'running' ? 'Running now…' : 'Waiting to run…'}</div>`;
        else inner = `${head ? `<div class="headline">${esc(head)}</div>` : ''}${res.length ? `<div class="mon-links">${res.map((x) => {
          const url = safeUrl(x.url || x.id);
          const title = trim(x.title) || hostOf(url) || 'Untitled';
          const meta = [hostOf(url), x.publishedDate ? dayLabel(new Date(x.publishedDate)) : ''].filter(Boolean).join(' · ');
          return url ? `<a class="mon-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer"><b>${esc(title)}</b><span>${esc(meta)}</span></a>`
            : `<div class="mon-link"><b>${esc(title)}</b><span>${esc(meta)}</span></div>`;
        }).join('')}</div>` : (head ? '' : '<div class="pending">No new results this run</div>')}`;
        return `<section class="mon-run"><div><div class="d">${esc(when ? dayLabel(new Date(when)) : '')}</div><div class="t">${esc(when ? timeOf(when) : '')}</div><div class="c">${res.length} result${res.length === 1 ? '' : 's'}</div></div><div>${inner}</div></section>`;
      }).join('');
    view.innerHTML = `<div class="mon-page">
      <div class="mon-head"><div><h2>${esc(monitorName(m))}</h2>${query}<div class="st">${esc(status)}</div>${pack && pack.error && runs.length ? `<div class="st" style="color:var(--red)">${esc(pack.error)}</div>` : ''}</div>
        <button class="btn" id="mon-refresh">${MON.loadingRuns[m.id] ? 'Refreshing…' : 'Refresh'}</button></div>
      ${body}</div>`;
    $('#mon-refresh').onclick = async () => {
      $('#mon-refresh').textContent = 'Refreshing…';
      await loadRuns(m.id);
      toast('Monitor refreshed');
    };
  }

  /* ---------- Exa lists: monitors that feed a list, and new lists made by chat ---------- */

  const HIDDEN_DEMO = new Set(['Margin', 'Umbrella']);
  const STRUCTURED_RUN_OUTPUT = {
    type: 'object',
    properties: {
      summary: { type: 'string', description: 'Two concise sentences describing the genuinely new signal in this run.' },
      topStory: { type: 'string', description: 'Title of the most consequential result, or an empty string.' },
      topStoryUrl: { type: 'string', description: 'URL supporting topStory, or an empty string.' },
      sentiment: { type: 'string', description: 'Overall tone: positive, neutral, mixed, or negative.' },
      mentionType: { type: 'string', description: 'Dominant type: editorial, comparison, customer implementation, social, or other.' },
      notableQuote: { type: 'string', description: 'A short directly supported quote from the strongest result, or an empty string.' },
    },
  };
  const LIST_DEFS = {
    'Media coverage': {
      sub: 'Substantive independent coverage of the company, products and executives.',
      query: 'English-language independent reporting, editorial analysis, newsletters, podcasts, or interviews that make Exa, the Exa Search API, Websets, Monitors, Decisions, Snapshot, or an Exa executive a central subject. Require substantive reporting, original analysis, a direct interview, or concrete product evidence. Exclude passing mentions, generic search-API comparisons, scraped pricing pages, directories, press-release rewrites, duplicate syndication, and SEO summaries.',
      period: '6h', numResults: 50, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'press-editorial-coverage', listSlug: 'examediacoverage', configVersion: 3 },
    },
    'Customer stories': {
      sub: 'Products and projects with evidence that they actually use Exa.',
      query: 'English-language first-person evidence of a real product, application, open-source project, tutorial, demo, or launch that actually uses Exa or the Exa Search API. Require implementation evidence such as source code, architecture, API calls, workflow details, screenshots, or a working demo. Prioritize the builder’s own post or repository. Exclude generic directories, affiliate pages, pricing summaries, API comparisons, copied tutorials, and articles that only mention Exa.',
      period: '1d', numResults: 25, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'customer-implementation', listSlug: 'examcustomerstories', configVersion: 3 },
    },
    'Portfolios': {
      sub: 'Personal sites with memorable craft, storytelling and interaction design.',
      query: 'Recently published or meaningfully updated English-language personal portfolio websites by product designers, design engineers, creative technologists, and independent makers. Find direct personal sites with original visual systems, detailed case studies, thoughtful interaction design, and real shipped work. Exclude template galleries, portfolio roundups, agency directories, inspiration lists, and sites without substantive project detail.',
      period: '1d', numResults: 20, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'portfolio-inspiration', listSlug: 'portfolios', configVersion: 2 },
    },
    'Models worth trying': {
      sub: 'Emerging models and AI systems with concrete evidence worth testing.',
      query: 'Newly published or materially updated English-language experimental AI models, inference runtimes, multimodal adapters, datasets, or open-source model systems that an engineer can test. Look for primary arXiv papers newly listed or revised, GitHub releases or substantive commits, model weights, training resources, and live demos. Prioritize surprising measured capabilities, small or local models, on-device inference, voice and multimodal systems, novel agent architectures, and credible comparisons. Require a concrete development date, measurable result, accessible artifact, and practical reason to test it. Exclude generic vendor model catalogs, evergreen lineup pages, recycled launch coverage, rumors, SEO pages, and benchmark claims with no code, weights, data, or reproducible artifact.',
      period: '1d', numResults: 30, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'emerging-ai-technology-radar', listSlug: 'models-worth-trying', configVersion: 2 },
    },
    'Devtools': {
      sub: 'Developer tools that materially improve building, debugging or shipping.',
      query: 'Newly released or materially updated English-language developer tools, SDKs, infrastructure, debugging tools, deployment systems, and open-source projects. Require an official changelog, GitHub release, substantive repository update, technical launch post, or hands-on demo showing a concrete new capability. Prioritize primary sources with a dated change, working artifact, and clear developer use case. Exclude evergreen homepages, old announcements, generic directories, sponsored listicles, and thin product summaries.',
      period: '1d', numResults: 25, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'developer-tools', listSlug: 'devtools', configVersion: 2 },
    },
    'People to follow': {
      sub: 'High-signal voices in growth, product and company building.',
      query: 'Recent English-language original writing by experienced product leaders, growth practitioners, and startup founders containing a concrete framework, experiment, metric, postmortem, or operating lesson. Find the author’s own essay, newsletter, or post and favor evidence from real company-building work. Exclude profiles, influencer roundups, thought-leader lists, generic advice, quote collections, and follower-count rankings.',
      period: '7d', numResults: 25, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'people-to-follow', listSlug: 'people-to-follow', configVersion: 2 },
    },
    'Berkeley food reviews': {
      sub: 'Current, specific reviews of restaurants, cafés and dishes around Berkeley.',
      query: 'Recent English-language first-person reviews of a specific restaurant, cafe, bakery, food truck, or dish located in Berkeley, California. Prioritize local critics and credible diners who describe what they ordered, taste, price, atmosphere, and who the place is best for. Exclude broad East Bay guides, directories, SEO listicles, Michelin directory pages, undated lists, and places outside Berkeley.',
      period: '1d', numResults: 25, contents: { highlights: true }, outputSchema: STRUCTURED_RUN_OUTPUT,
      metadata: { intent: 'berkeley-food', listSlug: 'berkeley-food-reviews', configVersion: 2 },
    },
  };
  const listDef = (p) => LIST_DEFS[p] || ls.get('list-def:' + p, null);
  const listMon = (p) => ls.get('list-monitor:' + p, null);
  const setListMon = (p, id) => ls.set('list-monitor:' + p, id);
  const urlKey = (u) => String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/[#?].*$/, '').replace(/\/+$/, '').toLowerCase();
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2)).toUpperCase();

  async function exaPost(path, body) {
    const res = await fetch(EXA + path, { method: 'POST', headers: { 'x-api-key': settings.exaKey, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    let j = null;
    try { j = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      const m = j && (j.error || j.message);
      const msg = m ? (typeof m === 'string' ? m : JSON.stringify(m)) : `Exa answered ${res.status}`;
      const extra = [j && j.tag, j && j.requestId && 'request ' + j.requestId].filter(Boolean).join(', ');
      throw new Error(res.status === 401 || res.status === 403 ? 'Exa didn’t accept the key in Settings.' : `${msg} (${res.status}${extra ? ', ' + extra : ''})`);
    }
    return j;
  }

  /* ---------- local taste from Manual notes ---------- */

  const captureTasteContext = (p) => {
    const source = S.source;
    return {
      source,
      sourceId: source.tasteId || source.key,
      project: p,
      entries: S.entries.filter((entry) => entry.project === p && !isAutomatic(entry) && !isChineseEntry(entry)),
      notesKey: `manual-notes:${source.tasteId || source.key}:${p}`,
    };
  };
  const tasteKey = (p, context = captureTasteContext(p)) => `taste-profile:${context.sourceId}:${p}`;
  const emptyTaste = () => ({ version: 2, examples: {}, entries: {}, model: { weights: Array(384).fill(0), bias: 0 }, trainedAt: null, discovery: null });
  const cloneTaste = (record) => ({
    version: 2,
    examples: Object.fromEntries(Object.entries(record.examples || {}).map(([id, example]) => [id, { ...example, vector: [...example.vector] }])),
    entries: { ...(record.entries || {}) },
    model: { weights: [...(record.model?.weights || [])], bias: record.model?.bias || 0 },
    trainedAt: record.trainedAt || null,
    discovery: record.discovery ? { ...record.discovery } : null,
  });
  async function tasteModule() {
    if (!TASTE.module) {
      const [profile, model, feedback, actions, discovery] = await Promise.all([
        import('./taste-profile.mjs'), import('./taste-model.mjs'), import('./taste-feedback.mjs'), import('./taste-actions.mjs'), import('./taste-discovery.mjs'),
      ]);
      TASTE.module = { ...profile, ...model, ...feedback, ...actions, ...discovery };
    }
    return TASTE.module;
  }
  function queueTasteJob(context, work) {
    const key = tasteKey(context.project, context);
    const previous = TASTE.jobs.get(key) || Promise.resolve();
    const next = previous.catch(() => {}).then(work).finally(() => {
      if (TASTE.jobs.get(key) === next) TASTE.jobs.delete(key);
    });
    TASTE.jobs.set(key, next);
    return next;
  }
  async function loadTaste(p, context = captureTasteContext(p)) {
    const key = tasteKey(p, context);
    if (TASTE.records.has(key)) return TASTE.records.get(key);
    if (TASTE.loading.has(key)) return TASTE.loading.get(key);
    const loading = Store.kvGet(key).then(async (saved) => {
      const taste = await tasteModule();
      const record = taste.migrateTasteRecord(saved, ls.get(context.notesKey, []));
      if (JSON.stringify(saved || null) !== JSON.stringify(record)) await Store.kvSet(key, record);
      TASTE.errors.delete(key);
      TASTE.records.set(key, record);
      if (S.source === context.source && S.project === p && S.screen === 'project') renderView();
      return record;
    }).catch((error) => { TASTE.errors.set(key, error); throw error; }).finally(() => TASTE.loading.delete(key));
    TASTE.loading.set(key, loading);
    return loading;
  }
  function rankForTaste(items, p = S.project) {
    const context = captureTasteContext(p);
    const record = TASTE.records.get(tasteKey(p, context));
    if (!record || !Object.keys(record.examples || {}).length || !TASTE.module) return items;
    return TASTE.module.rankWithTaste(items, record, (item) => record.entries[item.id]);
  }
  function tasteEntryText(entry) {
    return [displayTitle(entry), entry.rationale, entry.body, entry.ai && entry.ai.visibleText, entry.link]
      .filter(Boolean).join('\n').slice(0, 12000);
  }
  async function enrichTasteText(text, urls) {
    if (!urls.length || !settings.exaKey) return text;
    const response = await exaPost('/contents', { urls, text: { maxCharacters: 6000 } });
    const pages = (response.results || []).map((result) => [result.title, result.text, result.url].filter(Boolean).join('\n'));
    return [text, ...pages].filter(Boolean).join('\n\n');
  }
  async function embedTasteEntries(record, entries) {
    const taste = await tasteModule();
    const missing = entries.filter((entry) => !record.entries[entry.id] && tasteEntryText(entry));
    for (let start = 0; start < missing.length; start += 12) {
      const batch = missing.slice(start, start + 12);
      const vectors = await taste.embedTexts(batch.map(tasteEntryText));
      batch.forEach((entry, index) => { record.entries[entry.id] = vectors[index]; });
    }
  }
  async function personalizeNewEntries(p, entries) {
    const context = captureTasteContext(p);
    try {
      await queueTasteJob(context, async () => {
        const record = await loadTaste(p, context);
        if (!Object.keys(record.examples || {}).length) return;
        const draft = cloneTaste(record);
        await embedTasteEntries(draft, entries);
        const key = tasteKey(p, context);
        await Store.kvSet(key, draft);
        TASTE.records.set(key, draft);
      });
      if (S.source === context.source && S.project === p && S.screen === 'project') renderView();
    } catch { /* discovery still works without local ranking */ }
  }
  function updateManualNote(context, noteId, patch) {
    const notes = ls.get(context.notesKey, []);
    const note = notes.find((item) => item.id === noteId);
    if (note) Object.assign(note, patch);
    ls.set(context.notesKey, notes);
  }
  async function learnSignal(p, example) {
    const context = captureTasteContext(p);
    return queueTasteJob(context, async () => {
      const record = await loadTaste(p, context);
      const draft = cloneTaste(record);
      const taste = await tasteModule();
      let vector = example.vector || draft.entries[example.entryId];
      if (!vector && example.text) [vector] = await taste.embedTexts([example.text]);
      if (!vector) return record;
      const updated = taste.retrainFeedback(taste.upsertFeedback(draft, { ...example, vector }));
      await embedTasteEntries(updated, context.entries);
      const key = tasteKey(p, context);
      await Store.kvSet(key, updated);
      TASTE.records.set(key, updated);
      return updated;
    });
  }
  const learnPositive = (p, example) => learnSignal(p, { ...example, label: 1 });
  const learnNegative = (p, example) => learnSignal(p, { ...example, label: 0 });
  async function forgetSignal(p, exampleId) {
    const context = captureTasteContext(p);
    return queueTasteJob(context, async () => {
      const taste = await tasteModule();
      const record = await loadTaste(p, context);
      const updated = taste.retrainFeedback(taste.removeFeedback(record, exampleId));
      const key = tasteKey(p, context);
      await Store.kvSet(key, updated);
      TASTE.records.set(key, updated);
      return updated;
    });
  }
  async function applyTasteAction(action, entry, active = true) {
    const context = captureTasteContext(entry.project);
    const key = tasteKey(entry.project, context);
    try {
      const taste = await tasteModule();
      const feedback = taste.actionFeedback(action, entry, active);
      if (feedback.mode === 'none') return;
      if (feedback.mode === 'remove') await forgetSignal(entry.project, feedback.exampleId);
      else await (feedback.label ? learnPositive : learnNegative)(entry.project, {
        id: feedback.exampleId,
        entryId: entry.id,
        text: tasteEntryText(entry),
        kind: feedback.kind,
        publicText: safeUrl(entry.link) ? [displayTitle(entry), entry.link].filter(Boolean).join(' — ') : '',
        url: safeUrl(entry.link) || '',
      });
      TASTE.errors.delete(key);
      if (S.project === entry.project && S.screen === 'project') renderView();
    } catch (error) {
      TASTE.errors.set(key, error);
      if (S.project === entry.project && S.screen === 'project') renderView();
    }
  }
  async function personalizeNote(p, note) {
    const context = captureTasteContext(p);
    try {
      await queueTasteJob(context, async () => {
        const record = await loadTaste(p, context);
        const draft = cloneTaste(record);
        const taste = await tasteModule();
        let enriched = note.text;
        const urls = taste.urlsIn(note.text);
        try { enriched = await enrichTasteText(note.text, urls); } catch { /* the note text is still useful */ }
        const [referenceVector] = await taste.embedTexts([enriched], (progress) => {
          if (progress?.status === 'progress' && Number.isFinite(progress.progress)) {
            updateManualNote(context, note.id, { status: 'learning', progress: Math.round(progress.progress) });
          }
        });
        const updated = taste.retrainFeedback(taste.upsertFeedback(draft, {
          id: `note:${note.id}`, label: 1, vector: referenceVector, kind: 'manual-note',
        }));
        await embedTasteEntries(updated, context.entries);
        const key = tasteKey(p, context);
        await Store.kvSet(key, updated);
        TASTE.records.set(key, updated);
      });
      updateManualNote(context, note.id, { status: 'ready', progress: 100 });
    } catch (error) {
      updateManualNote(context, note.id, { status: 'error', error: error.message || 'Personalization unavailable' });
    }
    if (S.source === context.source && S.project === p && S.screen === 'project') renderView();
  }

  /* Turn search or monitor results into list entries; skips links the list already has. */
  function addResults(project, results, whenFallback, via) {
    const have = new Set(S.entries.filter((e) => e.project === project).map((e) => urlKey(e.link)));
    let n = 0;
    const added = [];
    for (const x of results || []) {
      const url = safeUrl(x.url);
      if (containsChinese([x.title, x.text, x.summary, ...(Array.isArray(x.highlights) ? x.highlights : [])].filter(Boolean).join(' '))) continue;
      if (!url || have.has(urlKey(url))) continue;
      have.add(urlKey(url));
      const site = hostOf(url);
      const text = trim(typeof x.text === 'string' ? x.text : (Array.isArray(x.highlights) ? x.highlights.join(' ') : (x.summary || '')));
      const first = text.split(/(?<=[.!?])\s/)[0] || '';
      const when = x.publishedDate && !Number.isNaN(Date.parse(x.publishedDate)) ? new Date(x.publishedDate).toISOString() : whenFallback || new Date().toISOString();
      const entry = {
        id: newId(), kind: 'link', project, title: trim(x.title) || site, label: site, windowTitle: trim(x.title) || site,
        rationale: first.length > 220 ? first.slice(0, 217) + '…' : first, body: '', link: url, sourceApp: site, createdAt: when,
        tags: [], alternatives: '', tab: via, ai: { createdAt: when, model: 'exa', title: trim(x.title) || site, topic: via, tags: [], seen: '', visibleText: '' },
      };
      S.entries.push(entry);
      added.push(entry);
      n++;
    }
    if (n) { save(); personalizeNewEntries(project, added); }
    return n;
  }

  async function runTasteDiscovery(project, explicit = false) {
    if (!settings.exaKey) return 0;
    const context = captureTasteContext(project);
    const taste = await tasteModule();
    const record = await loadTaste(project, context);
    const now = new Date();
    if (!taste.shouldRunDiscovery(record.discovery, now, explicit)) return 0;
    const def = { ...(listDef(project) || {}), since: sinceOf(project) || undefined };
    const seen = context.entries.map((entry) => entry.link).filter(Boolean);
    const request = taste.buildDiscoveryRequest(def, Object.values(record.examples || {}), seen, now);
    if (!request) return 0;
    const response = await exaPost('/search', request);
    if (S.source !== context.source) return 0;
    const count = addResults(project, response.results || [], null, 'Personalized discovery');
    await queueTasteJob(context, async () => {
      const latest = await loadTaste(project, context);
      const updated = cloneTaste(latest);
      updated.discovery = { ranAt: now.toISOString() };
      const key = tasteKey(project, context);
      await Store.kvSet(key, updated);
      TASTE.records.set(key, updated);
    });
    return count;
  }

  async function resetTaste(project) {
    const context = captureTasteContext(project);
    await queueTasteJob(context, async () => {
      const taste = await tasteModule();
      const key = tasteKey(project, context);
      const record = TASTE.records.get(key) || emptyTaste();
      const dimension = record.model?.weights?.length || 384;
      const reset = taste.resetTasteRecord(record, dimension);
      await Store.kvSet(key, reset);
      TASTE.errors.delete(key);
      TASTE.records.set(key, reset);
    });
    renderView();
  }

  /* Pull a list's monitor runs into the list. */
  const synced = new Set();
  async function syncList(project, force) {
    const id = listMon(project);
    if (!id || !settings.exaKey || (!force && synced.has(project))) return 0;
    synced.add(project);
    Status.set(project, 'thinking', { tip: 'Checking the Exa monitor for new results' });
    try {
      const checkpointKey = 'monitor-run:' + id;
      const checkpoint = ls.get(checkpointKey, null);
      const runs = [];
      let cursor = null;
      for (let page = 0; page < 20; page++) {
        const j = await exaGet(`/monitors/${encodeURIComponent(id)}/runs?limit=10${cursor ? '&cursor=' + encodeURIComponent(cursor) : ''}`);
        runs.push(...(j.data || []));
        if ((checkpoint && runs.some((r) => r.id === checkpoint)) || !j.hasMore || !j.nextCursor) break;
        cursor = j.nextCursor;
      }
      MON.runs[id] = { data: runs, error: '' };
      const done = [];
      for (const r of runs) { if (r.id === checkpoint) break; if (r.status === 'completed') done.push(r); }
      if (done.length) Status.set(project, 'updating', { tip: 'Merging new results and refreshing the dashboard' });
      let n = 0;
      for (const r of done.slice().reverse()) n += addResults(project, runResults(r), r.completedAt, 'Monitor');
      try { n += await runTasteDiscovery(project, Boolean(force)); } catch { /* monitor sync still succeeds */ }
      if (done.length) { saveDash(project); await Status.hold(); }
      Status.mark(project, done[0] && done[0].id);
      if (done[0]) ls.set(checkpointKey, done[0].id);
      if (n) Status.set(project, 'added', { n });
      else if (runs[0] && /pending|running/.test(runs[0].status)) Status.set(project, 'thinking', { tip: 'The Exa monitor is running' });
      else Status.set(project, 'uptodate', { at: Date.now() });
      if (S.screen === 'project' && S.project === project) renderAll();
      return n;
    } catch (err) { MON.runs[id] = { data: [], error: err.message }; Status.set(project, 'error', { tip: err.message }); if (S.project === project) renderAll(); return 0; }
  }

  /* The strip above a list's timeline. */
  function monitorStripHTML() {
    return '';
  }
  function wireMonitorStrip(view) {
    $('#mon-on', view)?.addEventListener('click', () => turnOnMonitors());
    $('#mon-customize', view)?.addEventListener('click', () => openMonitorSetup());
    $('#mon-refresh', view)?.addEventListener('click', async () => { const n = await syncList(S.project, true); toast(n ? `Added ${n} new` : 'Up to date'); });
    if (listMon(S.project)) syncList(S.project);
  }

  /* One click: create a monitor for each list that needs one, run it, and pull results in. */
  async function turnOnMonitors(custom) {
    if (!settings.exaKey) { toast('Add your Exa key in Settings first.'); openSettings(); return; }
    const hookOf = (p) => (custom && custom[p] && custom[p].webhook) || ls.get('exa-webhook', '');
    const targets = custom ? Object.keys(custom) : (LIST_DEFS[S.project] ? Object.keys(LIST_DEFS) : [S.project]).filter((p) => !listMon(p));
    const btn = $('#mon-on');
    const errBox = $('#mon-err');
    const say = (t) => { if (btn) btn.textContent = t; };
    const missing = targets.find((p) => !hookOf(p));
    if (missing || targets.some((p) => webhookProblem(hookOf(p)))) { askWebhook(targets.map(hookOf).find(Boolean) || ''); return; }
    if (btn) btn.disabled = true;
    try {
      for (const p of targets) {
        const def = (custom && custom[p]) || listDef(p);
        say(`Creating “${p}”…`);
        Status.set(p, 'thinking', { tip: 'Creating the Exa monitor' });
        const body = { name: `Exa — ${p}`, search: { query: def.query, numResults: def.numResults || 10 }, trigger: { type: 'interval', period: def.period || '1d' } };
        if (def.contents) body.search.contents = def.contents;
        if (def.outputSchema) body.outputSchema = def.outputSchema;
        if (def.metadata) body.metadata = def.metadata;
        const ex = def.exclude != null ? def.exclude : ['exa.ai'];
        if (ex.length) body.search.excludeDomains = ex;
        body.webhook = { url: hookOf(p) };
        let m;
        try { m = await exaPost('/monitors', body); } catch (err) {
          const hint = /webhook/i.test(err.message) ? ' Exa sends each run to the webhook URL, so it must be a public https:// address (not localhost or example.com).' : /invalid input/i.test(err.message) ? ' Exa rejected the monitor settings; the part it names above is the one to change.' : '';
          throw new Error(err.message + hint);
        }
        setListMon(p, m.id);
        say(`Starting the first run for “${p}”…`);
        try { await exaPost(`/monitors/${encodeURIComponent(m.id)}/trigger`); } catch { /* it still runs daily */ }
      }
      MON.list = null;
      toast('Exa monitors are on. New results land in these lists.');
      for (const p of targets) { Status.set(p, 'thinking', { tip: 'First run in progress' }); setTimeout(() => syncList(p, true), 20000); }
      renderAll();
    } catch (err) {
      for (const p of targets) Status.set(p, listMon(p) ? 'error' : 'off', { tip: err.message });
      if (btn) { btn.disabled = false; btn.textContent = 'Turn on Exa monitors'; }
      if (errBox) { errBox.textContent = err.message; errBox.hidden = false; } else toast(err.message);
    }
  }

  /* POST /monitors requires webhook.url: a public https URL (Exa rejects localhost, private IPs, .local and example.com).
     This app reads results by polling the monitor's runs, so the webhook only has to accept Exa's POSTs. */
  function webhookProblem(u) {
    let x;
    try { x = new URL(u); } catch { return 'That isn’t a full URL. It should start with https://'; }
    if (x.protocol !== 'https:') return 'It has to start with https://';
    const h = x.hostname.toLowerCase();
    if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.localhost') || /(^|\.)example\.com$/.test(h)) return 'Exa doesn’t accept localhost, .local or example.com addresses.';
    if (/^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|\[?::1\]?$)/.test(h)) return 'Exa doesn’t accept private IP addresses.';
    return '';
  }
  function askWebhook(value) {
    const box = $('#mon-err');
    const html = `<div class="hook-ask"><b>Exa needs a webhook URL to create a monitor.</b>
      <p>Each time a monitor runs, Exa POSTs the new results to this address. It must be a public <span class="mono">https://</span> URL, not localhost or example.com.
      This app reads the results from Exa itself, so any https endpoint you control works, for example your own server, a Zapier or Make “catch hook”, or a webhook.site URL.</p>
      <div class="hook-row"><input class="input" id="hook-url" placeholder="https://…" value="${esc(value)}"><button class="btn ink" id="hook-go">Save and turn on</button></div>
      <div class="hook-msg" id="hook-msg"></div></div>`;
    if (!box) { toast('Exa needs a webhook URL: add it under Customize.'); openMonitorSetup(); return; }
    box.innerHTML = html; box.hidden = false; box.classList.add('ask');
    const go = () => {
      const u = trim($('#hook-url').value), bad = webhookProblem(u);
      if (bad) { $('#hook-msg').textContent = bad; return; }
      ls.set('exa-webhook', u); box.hidden = true; box.classList.remove('ask'); turnOnMonitors();
    };
    $('#hook-go').onclick = go;
    $('#hook-url').onkeydown = (ev) => { if (ev.key === 'Enter') go(); };
    $('#hook-url').focus();
  }

  /* Customize: edit the queries, or use monitors that already exist. */
  async function openMonitorSetup() {
    if (!settings.exaKey) { openSettings(); return; }
    const lists = LIST_DEFS[S.project] ? Object.keys(LIST_DEFS) : [S.project];
    if (MON.list === null) { try { await loadMonitors(); } catch { /* shown below */ } }
    const opts = (MON.list || []).map((m) => `<option value="${esc(m.id)}">${esc(monitorName(m))}</option>`).join('');
    overlay.innerHTML = `<div class="sheet">
      <div class="sheet-head"><span>Exa monitors for these lists</span><span class="tool" data-close>${icon('close')}</span></div>
      ${lists.map((p, i) => { const d = listDef(p) || {}; return `<div class="mbox">
        <b>${esc(p)}</b>
        <label class="field"><span>Use a monitor you already have</span><select class="input" data-use="${i}"><option value="">Create a new one</option>${opts}</select></label>
        <label class="field"><span>What to look for</span><textarea class="input" data-q="${i}" rows="3">${esc(d.query || '')}</textarea></label>
        <label class="field"><span>Leave out results from</span><input class="input" data-ex="${i}" value="exa.ai"></label></div>`; }).join('')}
      <label class="field"><span>Webhook URL (required by Exa: a public https:// address)</span><input class="input" id="mon-hook" placeholder="https://…" value="${esc(ls.get('exa-webhook', ''))}"></label>
      ${MON.error ? `<p class="hint x-fail" style="margin:0">${esc(MON.error)}</p>` : ''}
      <p class="hint" style="margin:0">New monitors run daily in your Exa account and use your Exa credits.</p>
      <div class="actions"><button class="btn ink" id="mon-go">Turn on</button></div></div>`;
    overlay.hidden = false;
    $('[data-close]', overlay).onclick = closeOverlay;
    S.overlayKeys = (ev) => { if (ev.key === 'Escape') closeOverlay(); };
    $('#mon-go').onclick = async () => {
      const hook = trim($('#mon-hook').value);
      ls.set('exa-webhook', hook);
      const custom = {};
      lists.forEach((p, i) => {
        const use = $(`[data-use="${i}"]`).value;
        if (use) { setListMon(p, use); return; }
        custom[p] = { query: trim($(`[data-q="${i}"]`).value) || (listDef(p) || {}).query, exclude: trim($(`[data-ex="${i}"]`).value).split(/[\s,]+/).filter(Boolean), webhook: hook };
      });
      closeOverlay();
      if (Object.keys(custom).length) await turnOnMonitors(custom);
      for (const p of lists) syncList(p, true);
      renderAll();
    };
  }

  /* ---------- New list, by chat ---------- */

  /* ---------- New list: a chat that sets up an Exa monitor one question at a time ---------- */

  const NL_TRACK = {
    'Media coverage': (c) => `news articles mentioning ${c}, its products or its executives`,
    'Customer stories': (c) => `people building with ${c}’s products: blog posts, tutorials, demos, launch posts and social posts about apps that use ${c}`,
    'Competitors': (c) => `news about ${c}’s competitors and alternatives to ${c}: launches, funding, pricing and comparisons`,
    'Hiring news': (c) => `${c} hiring news: open roles, new executives, team growth and layoffs`,
  };
  const NL_SUB = {
    'Media coverage': 'Articles mentioning their company, products or executives.',
    'Customer stories': 'Organic mentions of people building with their products.',
    'Competitors': 'What their competitors launch, raise and charge.',
    'Hiring news': 'Roles, leadership moves and team changes.',
  };
  const NL_PLAT = { 'News': null, 'X': ['x.com', 'twitter.com'], 'LinkedIn': ['linkedin.com'], 'Reddit': ['reddit.com'], 'Hacker News': ['news.ycombinator.com'],
    'GitHub': ['github.com'], 'YouTube': ['youtube.com'], 'Substack': ['substack.com'], 'Product Hunt': ['producthunt.com'] };
  const NL_FREQ = { 'Every hour': '1h', 'Every 6 hours': '6h', 'Daily': '1d', 'Weekly': '7d' };
  const NL_SINCE = { 'Dec 1': () => '2026-12-01T00:00:00.000Z', 'Last 7 days': () => new Date(Date.now() - 7 * 864e5).toISOString(), 'Last 30 days': () => new Date(Date.now() - 30 * 864e5).toISOString() };
  const domainOf = (c) => (/^exa$/i.test(c) ? 'exa.ai' : /\.[a-z]{2,}$/i.test(c) ? c.toLowerCase() : c.toLowerCase().replace(/[^a-z0-9]+/g, '') + '.com');
  const nl = { step: 0, a: {}, msgs: [], busy: false, multi: new Set() };
  const NL_STEPS = [
    { key: 'track', q: 'What should this list track?', chips: () => Object.keys(NL_TRACK), free: 'Or describe it in your own words' },
    { key: 'company', q: 'Which company?', chips: () => ['Exa'], free: 'Company name' },
    { key: 'platforms', q: 'Where should Exa look? Pick any, then Done. “News” means the whole web.', chips: () => Object.keys(NL_PLAT), multi: true },
    { key: 'freq', q: 'How often should the monitor run?', chips: () => Object.keys(NL_FREQ) },
    { key: 'since', q: 'Fill the list starting from when?', chips: () => Object.keys(NL_SINCE) },
    { key: 'exclude', q: 'Leave out any sites? Usually the company’s own.', chips: () => [domainOf(nl.a.company || 'Exa'), 'None'], free: 'Domains, separated by commas' },
    { key: 'name', q: 'What should the list be called?', chips: () => [nlName()], free: 'List name' },
  ];
  function nlName() {
    const t = nl.a.track || 'List';
    return /^exa$/i.test(nl.a.company || '') ? t : `${nl.a.company} ${t.charAt(0).toLowerCase() + t.slice(1)}`;
  }
  function nlQuery() {
    const c = nl.a.company || 'Exa';
    const f = NL_TRACK[nl.a.track];
    return f ? f(c) : `${nl.a.track} (${c})`;
  }
  function nlPlan() {
    const plats = nl.a.platforms || ['News'];
    const include = plats.includes('News') ? [] : plats.flatMap((p) => NL_PLAT[p] || []);
    const exclude = !nl.a.exclude || nl.a.exclude === 'None' ? [] : nl.a.exclude.split(/[\s,]+/).filter(Boolean);
    return { name: nl.a.name || nlName(), query: nlQuery(), include, exclude, period: NL_FREQ[nl.a.freq] || '1d', since: (NL_SINCE[nl.a.since] || NL_SINCE['Dec 1'])(),
      sub: NL_SUB[nl.a.track] || nl.a.track, plats, freq: nl.a.freq || 'Daily', sinceLabel: nl.a.since || 'Dec 1' };
  }
  function openNewListChat() {
    nl.step = 0; nl.a = {}; nl.busy = false; nl.multi = new Set(); nl.done = false; nl.hook = false;
    nl.msgs = [{ me: false, t: 'Let’s set up a new list. I’ll ask a few questions, then create an Exa monitor that keeps it filled.' }, { me: false, t: NL_STEPS[0].q }];
    go('newlist');
  }
  function nlAsk() {
    if (nl.step < NL_STEPS.length) nl.msgs.push({ me: false, t: NL_STEPS[nl.step].q });
    else nl.msgs.push({ me: false, t: 'Here’s the plan. Create it, or change something.', plan: true });
  }
  function nlAnswer(v) {
    v = trim(v);
    if (!v || nl.busy) return;
    if (/^(back|go back|undo)$/i.test(v)) {
      nl.msgs.push({ me: true, t: v });
      if (nl.hook) { nl.hook = false; nl.step = NL_STEPS.length; nlAsk(); return renderView(); }
      nl.step = Math.max(0, nl.step - 1); nl.multi = new Set(nl.step === 2 ? nl.a.platforms || [] : []); nlAsk(); return renderView();
    }
    if (nl.hook) {
      nl.msgs.push({ me: true, t: v });
      const bad = webhookProblem(v);
      if (bad) { nl.msgs.push({ me: false, t: bad + ' Try again, or say back.' }); return renderView(); }
      ls.set('exa-webhook', v); nl.hook = false; renderView(); return nlCreate();
    }
    if (nl.step >= NL_STEPS.length) {
      nl.msgs.push({ me: true, t: v });
      if (/^(create|yes|ok|okay|go|do it|make it)\b/i.test(v)) return nlCreate();
      const i = NL_STEPS.findIndex((s) => new RegExp(s.key === 'freq' ? 'freq|often|run' : s.key === 'since' ? 'since|start|from|date' : s.key === 'exclude' ? 'exclu|leave out|skip' : s.key === 'track' ? 'track|what' : s.key, 'i').test(v));
      if (i >= 0) { nl.step = i; nl.multi = new Set(i === 2 ? nl.a.platforms || [] : []); nlAsk(); }
      else nl.msgs.push({ me: false, t: 'Say create, or tell me what to change: what to track, company, platforms, frequency, start date, sites to leave out, or the name.' });
      return renderView();
    }
    const s = NL_STEPS[nl.step];
    if (s.multi) {
      const picks = v.split(/\s*,\s*|\s+and\s+/).map((x) => Object.keys(NL_PLAT).find((k) => k.toLowerCase() === x.toLowerCase())).filter(Boolean);
      if (!picks.length && !/^done$/i.test(v)) { nl.msgs.push({ me: true, t: v }, { me: false, t: `Pick from: ${Object.keys(NL_PLAT).join(', ')}.` }); return renderView(); }
      if (picks.length) nl.multi = new Set(picks);
      nl.a.platforms = nl.multi.size ? [...nl.multi] : ['News'];
      nl.msgs.push({ me: true, t: nl.a.platforms.join(', ') });
    } else {
      if (s.key === 'freq') v = Object.keys(NL_FREQ).find((k) => k.toLowerCase() === v.toLowerCase()) || (/hour/i.test(v) ? 'Every hour' : /6/.test(v) ? 'Every 6 hours' : /week/i.test(v) ? 'Weekly' : 'Daily');
      if (s.key === 'since') v = Object.keys(NL_SINCE).find((k) => k.toLowerCase() === v.toLowerCase()) || (/30|month/i.test(v) ? 'Last 30 days' : /7|week/i.test(v) ? 'Last 7 days' : 'Dec 1');
      if (s.key === 'track') v = Object.keys(NL_TRACK).find((k) => k.toLowerCase() === v.toLowerCase()) || v;
      nl.a[s.key] = v;
      nl.msgs.push({ me: true, t: v });
    }
    nl.step = nl.a.name && nl.step < NL_STEPS.length - 1 && Object.keys(nl.a).length >= NL_STEPS.length ? NL_STEPS.length : nl.step + 1;
    nlAsk();
    renderView();
  }
  function renderNewList(view) {
    const s = nl.step < NL_STEPS.length && !nl.hook ? NL_STEPS[nl.step] : null;
    const p = nlPlan();
    const planHTML = `<div class="nl-plan">
      <div class="nl-row"><span>List</span><b>${esc(p.name)}</b></div>
      <div class="nl-row"><span>Tracks</span><b>${esc(p.query)}</b></div>
      <div class="nl-row"><span>Where</span><b>${esc(p.include.length ? p.plats.join(', ') : 'The whole web')}</b></div>
      <div class="nl-row"><span>Runs</span><b>${esc(p.freq)}</b></div>
      <div class="nl-row"><span>Starts from</span><b>${esc(p.sinceLabel)}</b></div>
      <div class="nl-row"><span>Leaves out</span><b>${esc(p.exclude.join(', ') || 'Nothing')}</b></div>
      ${nl.done ? '' : `<div class="nl-acts"><button class="btn ink" data-nl="create" ${nl.busy ? 'disabled' : ''}>${nl.busy ? 'Working…' : 'Create'}</button><button class="btn" data-nl="change" ${nl.busy ? 'disabled' : ''}>Change something</button></div>`}</div>`;
    const lastPlan = nl.msgs.map((m) => !!m.plan).lastIndexOf(true);
    view.innerHTML = `<div class="nl-screen"><div class="nl-head"><h1>New list</h1><p>Answer a few questions and I’ll set up the Exa monitor, fill the list and keep it current.</p></div>
      <div class="nl-thread" id="nl-thread">${nl.msgs.map((m, i) => `<div class="bubble ${m.me ? 'me' : ''} ${m.err ? 'err' : ''} ${m.prog ? 'prog' : ''}">${esc(m.t)}${m.fix ? `<div class="nl-fix">${esc(m.fix)}</div>` : ''}</div>${m.plan && i === lastPlan ? planHTML : ''}`).join('')}</div>
      ${!settings.exaKey && nl.step >= NL_STEPS.length ? '<div class="nl-connect"><span>Creating the monitor needs your Exa key.</span><button class="btn ink" id="nl-connect">Connect Exa</button></div>' : ''}
      <div class="nl-chips">${s ? s.chips().map((c) => `<button class="chip ${s.multi && nl.multi.has(c) ? 'on' : ''}" data-chip="${esc(c)}">${esc(c)}</button>`).join('') + (s.multi ? `<button class="chip ink" data-chip="Done">Done</button>` : '') : ''}</div>
      <form class="nl-form" id="nl-form"><input class="input" id="nl-in" autocomplete="off" placeholder="${esc(nl.hook ? 'https://…' : s ? s.free || (s.multi ? 'Or type them, separated by commas' : 'Or type an answer') : 'Say create, or what to change')} · “back” to go back" ${nl.busy ? 'disabled' : ''}><button class="btn" ${nl.busy ? 'disabled' : ''}>Send</button></form></div>`;
    const th = $('#nl-thread', view); th.scrollTop = th.scrollHeight;
    for (const b of $$('[data-chip]', view)) b.onclick = () => {
      const c = b.dataset.chip;
      if (s && s.multi && c !== 'Done') { nl.multi.has(c) ? nl.multi.delete(c) : nl.multi.add(c); b.classList.toggle('on'); return; }
      nlAnswer(c === 'Done' ? 'done' : c);
    };
    $('#nl-form', view).onsubmit = (ev) => { ev.preventDefault(); const v = $('#nl-in').value; $('#nl-in').value = ''; nlAnswer(v); setTimeout(() => $('#nl-in')?.focus(), 0); };
    $('[data-nl="create"]', view)?.addEventListener('click', () => { nl.msgs.push({ me: true, t: 'Create' }); nlCreate(); });
    $('[data-nl="change"]', view)?.addEventListener('click', () => { nl.msgs.push({ me: true, t: 'Change something' }, { me: false, t: 'What should change? Tap a part to redo it.' }); nl.step = NL_STEPS.length; renderView(); nlChangeChips(view); });
    $('#nl-connect', view)?.addEventListener('click', () => openSettings());
    if (!nl.busy) setTimeout(() => $('#nl-in')?.focus(), 0);
  }
  function nlChangeChips(view) {
    const box = $('.nl-chips', view);
    const L = { track: 'What to track', company: 'Company', platforms: 'Platforms', freq: 'How often', since: 'Start date', exclude: 'Sites left out', name: 'Name' };
    box.innerHTML = NL_STEPS.map((s, i) => `<button class="chip" data-redo="${i}">${L[s.key]}</button>`).join('');
    for (const b of $$('[data-redo]', box)) b.onclick = () => { nl.step = +b.dataset.redo; nl.multi = new Set(nl.step === 2 ? nl.a.platforms || [] : []); nlAsk(); renderView(); };
  }
  const nlSay = (t, extra = {}) => { nl.msgs.push({ me: false, t, ...extra }); if (S.screen === 'newlist') renderView(); };
  function nlHint(msg) {
    if (/webhook/i.test(msg)) return 'Exa sends each run to a webhook. It must be a public https:// address (not localhost or example.com).';
    if (/key|401|403/i.test(msg)) return 'Check the Exa key in Settings.';
    if (/429|rate/i.test(msg)) return 'Exa is rate limiting. Wait a minute and press Create again.';
    if (/credit|402|billing|payment/i.test(msg)) return 'Your Exa account may be out of credits: check dashboard.exa.ai.';
    if (/invalid|400|422/i.test(msg)) return 'Exa rejected part of the settings. Change the part it names and try again.';
    return 'Try again in a moment. If it keeps failing, the message above is Exa’s own.';
  }
  async function nlCreate() {
    if (nl.busy) return;
    if (!settings.exaKey) { nlSay('I need your Exa key to create the monitor. Press Connect Exa.'); return; }
    if (webhookProblem(ls.get('exa-webhook', ''))) {
      nl.hook = true;
      nlSay('One more thing: Exa requires a webhook for every monitor, a public https:// address it POSTs each run to. This app reads the results from Exa itself, so any https endpoint you control works (your server, a Zapier or Make catch hook, or a webhook.site URL). Paste it below.');
      return;
    }
    const p = nlPlan();
    if (projectNames().includes(p.name)) { nlSay(`There’s already a list called “${p.name}”. Pick another name.`); nl.step = NL_STEPS.length - 1; nlAsk(); return renderView(); }
    nl.busy = true;
    Status.set(p.name, 'thinking', { tip: 'Creating the Exa monitor' });
    let monId = null;
    try {
      nlSay('Creating the Exa monitor…', { prog: true });
      const search = { query: p.query, numResults: 10 };
      if (p.include.length) search.includeDomains = p.include;
      if (p.exclude.length) search.excludeDomains = p.exclude;
      const m = await exaPost('/monitors', { name: `${p.name}`.slice(0, 200), search, trigger: { type: 'interval', period: p.period }, webhook: { url: ls.get('exa-webhook', '') } });
      monId = m.id;
      nlSay(`Monitor created (${m.id}). Starting its first run…`, { prog: true });
      try { await exaPost(`/monitors/${encodeURIComponent(m.id)}/trigger`); } catch (err) { nlSay(`The first run didn’t start (${err.message}); it will run on schedule.`); }
      nlSay(`Searching Exa for everything since ${p.sinceLabel}…`, { prog: true });
      const body = { query: p.query, type: 'auto', numResults: 50, contents: { text: { maxCharacters: 300 } }, startPublishedDate: p.since, endPublishedDate: new Date().toISOString() };
      if (p.include.length) body.includeDomains = p.include;
      if (p.exclude.length) body.excludeDomains = p.exclude;
      const j = await exaPost('/search', body);
      ls.set('list-def:' + p.name, { sub: p.sub, query: p.query, include: p.include, exclude: p.exclude, period: p.period });
      S.extraProjects = [...new Set([...(S.extraProjects || []), p.name])];
      ls.set('extra-lists', S.extraProjects);
      setListMon(p.name, m.id);
      Status.set(p.name, 'updating');
      const n = addResults(p.name, j.results || [], null, 'Search');
      saveDash(p.name);
      Status.set(p.name, n ? 'added' : 'uptodate', { n, at: Date.now() });
      nl.busy = false; nl.done = true;
      nlSay(`Done. “${p.name}” has ${n} article${n === 1 ? '' : 's'} and the monitor runs ${p.freq.toLowerCase()}. Opening it…`);
      setTimeout(() => { if (S.screen === 'newlist') go('project', p.name); }, 900);
    } catch (err) {
      nl.busy = false;
      Status.set(p.name, 'error', { tip: err.message });
      if (monId) { setListMon(p.name, monId); ls.set('list-def:' + p.name, { sub: p.sub, query: p.query }); S.extraProjects = [...new Set([...(S.extraProjects || []), p.name])]; ls.set('extra-lists', S.extraProjects); }
      nlSay(`Exa said: ${err.message}`, { err: true, fix: nlHint(err.message) + (monId ? ' The monitor itself was created and is attached to the list.' : '') });
    }
  }

  /* ---------- render ---------- */

  /* ---------- live status: monitoring, thinking, updating the living list ---------- */

  const Status = (() => {
    const RANK = { updating: 6, added: 5, thinking: 4, error: 3, monitoring: 2, uptodate: 1, off: 0 };
    const cur = {};            // list -> { st, n, at, tip }
    const seenRun = {};        // list -> id of the last completed run we merged
    const nextRun = {};        // monitor id -> nextRunAt
    let demo = null;
    const ago = (t) => { const s = Math.max(0, (Date.now() - t) / 1000); return s < 50 ? 'just now' : s < 3600 ? `${Math.round(s / 60)}m ago` : s < 86400 ? `${Math.round(s / 3600)}h ago` : `${Math.round(s / 86400)}d ago`; };
    const inT = (t) => { const s = (Date.parse(t) - Date.now()) / 1000; if (!(s > 0)) return 'soon'; return s < 3600 ? `in ${Math.max(1, Math.round(s / 60))}m` : s < 86400 ? `in ${Math.round(s / 3600)}h` : `in ${Math.round(s / 86400)}d`; };
    function get(p) {
      if (demo) return demo.st;
      const c = cur[p];
      if (c && c.st !== 'monitoring' && c.st !== 'off') return c;
      return { st: listMon(p) ? 'monitoring' : 'off' };
    }
    function label(s) {
      switch (s.st) {
        case 'monitoring': return 'Monitoring';
        case 'thinking': return 'Thinking…';
        case 'updating': return 'Updating living list…';
        case 'added': return `Added ${s.n || 0} new`;
        case 'uptodate': return `Up to date · ${ago(s.at || Date.now())}`;
        case 'error': return 'Error';
        default: return 'Monitor off';
      }
    }
    function tip(p, s) {
      if (s.tip) return s.tip;
      if (s.st === 'monitoring') { const n = nextRun[listMon(p)]; return n ? `Exa monitor on · next run ${inT(n)}` : 'Exa monitor on'; }
      if (s.st === 'off') return 'No Exa monitor on this list yet';
      return label(s);
    }
    const lists = () => [...new Set([...projectNames(), ...Object.keys(cur)])];
    function top() {
      if (demo) return { s: demo.st, p: S.project };
      let best = null;
      for (const p of lists()) { const s = get(p); if (!best || RANK[s.st] > RANK[best.s.st]) best = { s, p }; }
      return best || { s: { st: 'off' } };
    }
    function paint() {
      const t = top();
      $('#lamp-status')?.remove(); /* the sidebar status line was removed; drop it from any stale page */
      const pc = $('#pullcord');
      if (pc) for (const k of Object.keys(RANK)) pc.classList.toggle('st-' + k, k === t.s.st);
      for (const row of $$('#projects .project')) {
        const p = row.dataset.project, s = get(p), d = row.querySelector('.sdot');
        if (d) { d.className = 'sdot st-' + s.st; d.title = label(s) + ' · ' + tip(p, s); }
      }
      const pill = $('#mstatus');
      if (pill && S.project) { const s = get(S.project); pill.className = 'spill st-' + s.st; pill.title = tip(S.project, s); pill.querySelector('b').textContent = label(s); }
    }
    const timers = {};
    function set(p, st, extra = {}) {
      if (!p) return;
      clearTimeout(timers[p]);
      cur[p] = { st, ...extra };
      if (st === 'added') timers[p] = setTimeout(() => set(p, 'uptodate', { at: Date.now() }), 4000);
      if (st === 'uptodate') timers[p] = setTimeout(() => settle(p), 60000);
      paint();
    }
    function settle(p) { if (cur[p] && cur[p].st !== 'error') { clearTimeout(timers[p]); delete cur[p]; } paint(); }
    const hold = () => new Promise((r) => setTimeout(r, 700)); // long enough to see "Updating living list…"
    const mark = (p, runId) => { if (runId) seenRun[p] = runId; };
    const dotHTML = (p) => `<span class="sdot st-${get(p).st}" title="${esc(label(get(p)))}"></span>`;
    const pillHTML = (p) => { const s = get(p); return `<span class="spill st-${s.st}" id="mstatus" title="${esc(tip(p, s))}"><i></i><b>${esc(label(s))}</b></span>`; };

    /* Watch attached monitors once a minute while the tab is visible. */
    async function poll() {
      if (!settings.exaKey || document.hidden || demo) return;
      for (const p of projectNames()) {
        const id = listMon(p);
        if (!id || (cur[p] && /thinking|updating/.test(cur[p].st) && !cur[p].polled)) continue;
        try {
          const [m, r] = await Promise.all([exaGet(`/monitors/${encodeURIComponent(id)}`).catch(() => null), exaGet(`/monitors/${encodeURIComponent(id)}/runs?limit=1`)]);
          if (m && m.nextRunAt) nextRun[id] = m.nextRunAt;
          const last = (r.data || [])[0];
          if (last && /pending|running/.test(last.status)) set(p, 'thinking', { tip: 'The Exa monitor is running', polled: true });
          else if (last && last.status === 'completed' && seenRun[p] && last.id !== seenRun[p]) await syncList(p, true);
          else { if (last && last.status === 'completed') seenRun[p] = seenRun[p] || last.id; if (cur[p] && cur[p].polled) settle(p); else paint(); }
        } catch (err) { set(p, 'error', { tip: err.message }); }
      }
    }
    setInterval(poll, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
    setTimeout(poll, 4000);
    setInterval(() => { if (Object.values(cur).some((c) => c.st === 'uptodate')) paint(); }, 30000);

    /* ⋮ > Show demo states: cycle through every state without a key. */
    const DEMO = [{ st: 'off' }, { st: 'monitoring', tip: 'Exa monitor on · next run in 3h' }, { st: 'thinking', tip: 'The Exa monitor is running' },
      { st: 'updating', tip: 'Merging new results and refreshing the dashboard' }, { st: 'added', n: 6 }, { st: 'uptodate', at: Date.now() - 120000 },
      { st: 'error', tip: 'Exa answered 429: rate limit exceeded (demo)' }];
    function toggleDemo() {
      if (demo) { clearInterval(demo.t); demo = null; paint(); toast('Demo states off'); return; }
      let i = 0;
      demo = { st: DEMO[0], t: setInterval(() => { i = (i + 1) % DEMO.length; demo.st = { ...DEMO[i], at: DEMO[i].st === 'uptodate' ? Date.now() - 120000 : DEMO[i].at }; paint(); }, 2200) };
      paint(); toast('Showing demo states. Turn off in ⋮.');
    }
    return { set, settle, hold, mark, paint, dotHTML, pillHTML, toggleDemo, get demo() { return !!demo; }, _get: get };
  })();

  /* ---------- share: the list's living dashboard ---------- */

  const DASH_SLUGS = { 'Media coverage': 'examediacoverage', 'Customer stories': 'examcustomerstories' };
  const dashSlug = (p) => DASH_SLUGS[p] || 'exa' + (String(p).toLowerCase().replace(/[^a-z0-9]+/g, '') || 'list');
  const dashUrl = (p) => location.origin + '/' + dashSlug(p);
  /* Same shape as scripts/dashboards-from-archive.mjs: one "run" per day with articles. Saved in this
     browser so the dashboard on this origin shows the list exactly as it is now. */
  function dashSnapshot(p) {
    const mine = S.entries.filter((e) => e.project === p && e.link && !e.deleted && (!sinceOf(p) || new Date(e.createdAt) >= new Date(sinceOf(p)))).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const days = new Map();
    for (const e of mine) { const k = String(e.createdAt).slice(0, 10); if (!days.has(k)) days.set(k, []); days.get(k).push(e); }
    const runs = [...days].map(([day, es]) => {
      const ids = new Set(es.map((e) => String(e.id).slice(0, 8)));
      const s = Object.values(S.summaries).find((x) => !x.hidden && (x.sources || []).some((id) => ids.has(id)));
      const at = es[0].createdAt;
      return { id: 'day-' + day, status: 'completed', createdAt: at, completedAt: at, failedAt: null, failReason: null,
        summary: s ? `${s.title}. ${s.summary}` : '',
        results: es.map((e) => ({ title: displayTitle(e), url: e.link, publishedDate: e.createdAt, author: null, favicon: null, image: e.imageFile && S.source.key === 'demo' ? '/demo/images/' + e.imageFile : null })) };
    });
    const def = listDef(p) || {};
    return { slug: dashSlug(p), company: 'Exa', generatedAt: new Date().toISOString(),
      list: { id: dashSlug(p), name: p, sub: ls.get('list-sub:' + p, '') || def.sub || '' },
      monitor: { id: listMon(p) || null, name: listMon(p) ? `${p} · Exa monitor` : `${p} (from the archive)`, query: def.query || '', status: '', nextRunAt: null, cadence: listMon(p) ? 'as the monitor runs' : 'as articles are added' },
      runs, edits: dashEdits(p) };
  }
  function dashEdits(p) {
    let e = null;
    try { e = JSON.parse(localStorage.getItem('margin-web:dash-edits:' + dashSlug(p)) || 'null'); } catch { /* none */ }
    if (!e) return null;
    if (!e.showTodos) { e = { ...e }; delete e.todos; delete e.memo; }
    return e;
  }
  /* Each list keeps the original timeline and dashboard-style notes screen. */
  const tabOf = (p) => ls.get('tab:' + p, 'timeline');
  const onDash = () => S.screen === 'project' && tabOf(S.project) === 'dashboard';
  const onSettings = () => S.screen === 'project' && tabOf(S.project) === 'settings';
  const listTabsHTML = () => { const tabs = ['timeline', 'dashboard', 'settings']; const active = tabs.indexOf(tabOf(S.project)); return `<div class="list-tabs" role="tablist" style="--tab-index:${Math.max(0, active)}"><span class="list-tabs-pill" aria-hidden="true"></span>${tabs.map((t) => `<button role="tab" data-tab="${t}" aria-selected="${tabOf(S.project) === t}" class="${tabOf(S.project) === t ? 'on' : ''}">${{ timeline: 'Timeline', dashboard: 'Notes', settings: 'Settings' }[t]}</button>`).join('')}</div>`; };
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest && ev.target.closest('.list-tabs [data-tab]');
    if (!b || !S.project) return;
    const tabs = ['timeline', 'dashboard', 'settings'];
    const tablist = b.closest('.list-tabs');
    tablist.style.setProperty('--tab-index', tabs.indexOf(b.dataset.tab));
    tablist.querySelectorAll('button').forEach((button) => { const on = button === b; button.classList.toggle('on', on); button.setAttribute('aria-selected', on); });
    ls.set('tab:' + S.project, b.dataset.tab);
    $('#view').scrollTop = 0;
    setTimeout(renderAll, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
  });
  const themeNow = () => document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  function renderDashTab(view) {
    const p = S.project;
    const chronological = shown(p).filter((e) => e.link && !e.deleted).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    const articles = rankForTaste(chronological, p);
    const top = articles.slice(0, 4);
    const sourcesKey = `notes-sources-visible:${S.source.key}:${p}`;
    const sourceLimit = Math.max(6, Number(ls.get(sourcesKey, 6)) || 6);
    const visibleSources = articles.slice(0, sourceLimit);
    const cite = (e, i) => `<a class="note-cite c${i % 4}" href="${esc(e.link)}" target="_blank" rel="noopener" title="${esc(displayTitle(e))}">${e.imageFile ? imgTag(e.imageFile) : esc(new URL(e.link).hostname.replace(/^www\./, '').slice(0, 1).toUpperCase())}</a>`;
    const detailOf = (e) => (trim(e.rationale) || trim(e.body)).split(/\n/)[0].replace(/[.!?]+$/, '');
    const lowerFirst = (s) => s ? s[0].toLowerCase() + s.slice(1) : '';
    const sourceThought = (e, i, lead) => {
      const detail = detailOf(e);
      return `${lead} <b>${esc(displayTitle(e))}</b>${detail ? `: ${esc(lowerFirst(detail))}` : ''}. ${cite(e, i)}`;
    };
    const overview = top.length ? [
      sourceThought(top[0], 0, 'The strongest lead is'),
      top[1] ? sourceThought(top[1], 1, 'I’d also look at') : '',
      top[2] ? sourceThought(top[2], 2, 'For another useful angle, keep') : '',
    ].filter(Boolean).join(' ') : 'Nothing useful has landed yet. New Exa results will appear here when the monitor finds them.';
    const guidance = {
      'Media coverage': 'Read the independent reporting first, then compare how the same claim changes across sources.',
      'Customer stories': 'Look for code, screenshots, or workflow details before treating it as a genuine customer example.',
      'Portfolios': 'Pay attention to how the work is explained, not only how the homepage looks.',
      'Models worth trying': 'Check whether the reported benchmark, code, and weights are available before deciding what to test.',
      'Devtools': 'Open the release notes and try the smallest working example before investing more time.',
      'People to follow': 'Start with the post containing the clearest experiment, metric, or operating lesson.',
      'Berkeley food reviews': 'Use the dish-level details, price, and atmosphere to decide whether the place fits what you want.',
    }[p] || 'Start with the strongest source, verify its evidence, and save only what changes your understanding.';
    const agentNote = top.length ? `I’d begin with <b>${esc(displayTitle(top[0]))}</b> ${cite(top[0], 0)} ${guidance}${articles.length > 3 ? ` The first three sources are enough for a quick read; the other ${articles.length - 3} are there when you want more depth.` : ''}` : 'I’m waiting for a strong source before recommending a next read.';
    const nextSteps = {
      'Media coverage': ['Open the strongest independent story and check what it says about Exa', 'Write down one signal that should change how you position Living List', 'Send the one article Danica or the team should not miss'],
      'Customer stories': ['Pick one customer workflow you could adapt for Living List', 'Save the clearest screenshot or proof of real usage', 'Write one question you would ask that customer'],
      'Portfolios': ['Choose one portfolio whose structure fits how you want to present your work', 'Save one interaction or layout detail worth borrowing', 'Write a sharper one-line description for one of your own projects'],
      'Models worth trying': ['Choose one model you can realistically test today', 'Run it on one Living List or Exa task you already care about', 'Note whether its result is better, faster, or cheaper than your current model'],
      'Devtools': ['Pick one tool that could remove friction from your current build', 'Try its smallest example inside a throwaway branch', 'Keep it only if it saves you time today'],
      'People to follow': ['Follow one person sharing concrete growth, product, or founder lessons', 'Save the post with the most useful experiment or metric', 'Turn that lesson into one small thing to try this week'],
      'Berkeley food reviews': ['Pick the place that best fits what you feel like eating today', 'Check the dish people consistently recommend and its price', 'Save one backup nearby in case the wait is long'],
    }[p] || ['Open the source that feels most useful to you', 'Write down why it matters for what you are building', 'Choose one small action you can finish today'];
    const notesKey = captureTasteContext(p).notesKey;
    const manualNotes = ls.get(notesKey, []);
    const manualSources = manualNotes.map((note) => {
      const found = String(note.text || '').match(/https?:\/\/[^\s<>"']+/i);
      const url = found ? safeUrl(found[0].replace(/[,.!?;]+$/, '')) : '';
      const title = trim(String(note.text || '').replace(found ? found[0] : '', '')) || url || 'Manual note';
      const meta = url ? hostOf(url) : 'Manual note';
      const open = url ? `<a class="manual-source-card" href="${esc(url)}" target="_blank" rel="noopener">` : '<div class="manual-source-card">';
      const close = url ? '</a>' : '</div>';
      return `${open}<span class="manual-source-preview">✦</span><b>${esc(title)}</b><small>${esc(meta)}</small>${close}`;
    }).join('');
    view.innerHTML = listTabsHTML() + `<article class="editorial-notes">
      <header class="notes-title"><span class="notes-logo">${imgTag(coverFile(p))}</span><h1>${esc(p)}</h1></header>
      <section><h2>Overview</h2><p class="notes-overview">${overview}</p></section>
      <section><h2>Important sources</h2><div class="notes-source-grid">${manualSources}${visibleSources.map((e) => `<a href="${esc(e.link)}" target="_blank" rel="noopener"><span>${e.imageFile ? imgTag(e.imageFile) : ''}</span><b>${esc(displayTitle(e))}</b><small>${esc(new URL(e.link).hostname.replace(/^www\./, ''))}</small></a>`).join('')}</div>${sourceLimit < articles.length ? `<button class="notes-more" id="notes-more">More sources <span>${articles.length - sourceLimit}</span></button>` : ''}</section>
      <section><h2>Note from agent</h2><p class="notes-agent">${agentNote}</p></section>
      <section><div class="notes-section-head"><h2>Next steps for today</h2></div><div class="notes-tasks">
        ${nextSteps.map((step) => `<div><b>${esc(step)}</b><time>today</time></div>`).join('')}
      </div></section>
      <section><div class="notes-section-head"><h2>Manual notes</h2></div><form class="notes-composer" id="notes-composer"><textarea placeholder="Add your own note about this coverage…" aria-label="Add a manual note"></textarea><button aria-label="Add note" data-state="idle"><span class="submit-arrow">↑</span><span class="submit-spinner"></span><span class="submit-check">✓</span></button></form><div class="notes-activity" id="notes-activity">
        ${manualNotes.map((note) => `<div class="activity-note"><span class="activity-icon">▣</span><b>${esc(note.text)}${note.status ? `<small class="taste-status ${esc(note.status)}">${note.status === 'ready' ? 'Used for recommendations' : note.status === 'learning' ? `Learning your taste${note.progress ? ` · ${note.progress}%` : '…'}` : 'Saved as a note · recommendations unavailable'}</small>` : ''}</b><time>${esc(note.date)}</time></div>`).join('') || '<p class="notes-empty">No manual notes yet.</p>'}
      </div></section>
    </article>`;
    hydrate(view);
    const more = $('#notes-more', view);
    if (more) more.onclick = () => { ls.set(sourcesKey, sourceLimit + 6); renderDashTab(view); };
    $('#notes-composer', view).onsubmit = (ev) => { ev.preventDefault(); const form = ev.currentTarget; const input = $('textarea', form); const button = $('button', form); const text = trim(input.value); if (!text || button.dataset.state !== 'idle') return; button.dataset.state = 'loading'; input.disabled = true; const note = { id: newId(), text, date: 'now', status: 'learning', progress: 0 }; manualNotes.unshift(note); ls.set(notesKey, manualNotes); personalizeNote(p, note); setTimeout(() => { button.dataset.state = 'success'; setTimeout(() => renderDashTab(view), 420); }, 320); };
  }
  new MutationObserver(() => { const f = $('iframe.dash-frame'); try { if (f) f.contentDocument.documentElement.dataset.theme = themeNow(); } catch { /* not loaded */ } })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('message', (ev) => {
    if (ev.origin !== location.origin || !ev.data || ev.data.type !== 'dash-edit') return;
    const p = Object.keys(DASH_SLUGS).concat(projectNames()).find((x) => dashSlug(x) === ev.data.slug);
    if (p) saveDash(p);
  });
  function saveDash(p) { try { localStorage.setItem('margin-web:dash:' + dashSlug(p), JSON.stringify(dashSnapshot(p))); } catch { /* full or private */ } }
  const sharePop = $('#share-pop'), shareBtn = $('#share-btn');
  function closeShare() { sharePop.hidden = true; shareBtn.classList.remove('on'); shareBtn.setAttribute('aria-expanded', 'false'); }
  function openShare() {
    const p = S.project; saveDash(p);
    const url = dashUrl(p);
    sharePop.innerHTML = `<div class="sp-head">Share <b>${esc(p)}</b></div>
      <div class="sp-sub">A living dashboard of this list: numbers and the news, updated as the list grows.</div>
      <div class="sp-url"><input id="sp-url" readonly value="${esc(url)}" aria-label="Dashboard link"></div>
      <div class="sp-acts"><button class="btn" id="sp-open">Open</button><button class="btn ink" id="sp-copy">Copy link</button></div>
      <div class="sp-note">Anyone with the link sees this list once it’s hosted.</div>`;
    sharePop.hidden = false; shareBtn.classList.add('on'); shareBtn.setAttribute('aria-expanded', 'true');
    $('#sp-url').onfocus = (ev) => ev.target.select();
    $('#sp-copy').onclick = async () => { try { await navigator.clipboard.writeText(url); $('#sp-copy').textContent = 'Copied'; } catch { $('#sp-url').select(); $('#sp-copy').textContent = 'Press ⌘C'; } setTimeout(() => { if ($('#sp-copy')) $('#sp-copy').textContent = 'Copy link'; }, 1800); };
    $('#sp-open').onclick = () => { saveDash(p); window.open(url, '_blank', 'noopener'); };
  }
  shareBtn.onclick = (ev) => { ev.stopPropagation(); if (sharePop.hidden) openShare(); else closeShare(); };
  document.addEventListener('pointerdown', (ev) => { if (!sharePop.hidden && !sharePop.contains(ev.target) && !shareBtn.contains(ev.target)) closeShare(); });
  document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !sharePop.hidden) closeShare(); });

  /* ---------- Settings tab: chat to adjust a list and its Exa monitor ----------
     Plain requests ("run every 6 hours", "exclude github", "get 25 results") are parsed here, shown as a
     before → after diff, and only applied on Apply: monitor fields with PATCH /monitors/{id}, the rest locally. */
  async function exaPatch(path, body) {
    if (window.__exaDryRun) { await new Promise((r) => setTimeout(r, 250)); return window.__exaDryRun(path, body); } // tests only
    const res = await fetch(EXA + path, { method: 'PATCH', headers: { 'x-api-key': settings.exaKey, 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });
    let j = null;
    try { j = await res.json(); } catch { /* empty */ }
    if (!res.ok) {
      const m = j && (j.error || j.message);
      const msg = m ? (typeof m === 'string' ? m : JSON.stringify(m)) : `Exa answered ${res.status}`;
      const extra = [j && j.tag, j && j.requestId && 'request ' + j.requestId].filter(Boolean).join(', ');
      throw new Error(res.status === 401 || res.status === 403 ? 'Exa didn’t accept the key in Settings.' : `${msg} (${res.status}${extra ? ', ' + extra : ''})`);
    }
    return j;
  }
  const ADJ = {};
  const adjOf = (p) => (ADJ[p] = ADJ[p] || { mon: null, loaded: false, loading: false, err: '', log: [], pending: null, busy: false, history: [] });
  const PLAT_DOMAINS = [
    [/\b(github)\b/i, ['github.com']], [/\b(x|twitter|tweets?)\b/i, ['x.com', 'twitter.com']], [/\blinked ?in\b/i, ['linkedin.com']],
    [/\breddit\b/i, ['reddit.com']], [/\b(youtube|yt)\b/i, ['youtube.com']], [/\b(hacker ?news|hn)\b/i, ['news.ycombinator.com']],
    [/\bproduct ?hunt\b/i, ['producthunt.com']], [/\bmedium\b/i, ['medium.com']], [/\bsubstack\b/i, ['substack.com']], [/\bdev\.to\b/i, ['dev.to']],
  ];
  function domainsIn(t) {
    const out = [];
    for (const [re, ds] of PLAT_DOMAINS) if (re.test(t)) out.push(...ds);
    for (const m of t.matchAll(/\b((?:[a-z0-9-]+\.)+[a-z]{2,})\b/gi)) { const d = m[1].toLowerCase().replace(/^www\./, ''); if (!out.includes(d) && !/^(e\.g|i\.e)$/.test(d)) out.push(d); }
    return [...new Set(out)];
  }
  const periodLabel = (per) => {
    if (!per) return 'Not scheduled';
    const m = String(per).match(/^(\d+)([hdw])$/); if (!m) return per;
    const n = +m[1], u = { h: 'hour', d: 'day', w: 'week' }[m[2]];
    return n === 1 ? { h: 'Every hour', d: 'Daily', w: 'Weekly' }[m[2]] : `Every ${n} ${u}s`;
  };
  const MONTHS_RE = 'jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec';
  function parseDate(t) {
    const now = new Date();
    let m = t.match(new RegExp(`\\b(${MONTHS_RE})[a-z]*\\.?\\s+(\\d{1,2})(?:,?\\s+(\\d{4}))?`, 'i')) || t.match(new RegExp(`\\b(\\d{1,2})\\s+(${MONTHS_RE})[a-z]*(?:\\s+(\\d{4}))?`, 'i'));
    if (m) {
      const [mon, day] = /^\d/.test(m[1]) ? [m[2], +m[1]] : [m[1], +m[2]];
      const mi = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(mon.toLowerCase().slice(0, 3));
      let d = new Date(m[3] ? +m[3] : now.getFullYear(), mi, day);
      if (!m[3] && d > now) d = new Date(now.getFullYear() - 1, mi, day);
      return d;
    }
    m = t.match(/\b(\d{4})-(\d{2})-(\d{2})\b/); if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
    m = t.match(/\blast\s+(\d+)\s+days?\b/i); if (m) { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - +m[1] + 1); return d; }
    if (/\bbeginning|everything|all time\b/i.test(t)) return 'all';
    return null;
  }
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Everything');
  function adjCurrent(p) {
    const a = adjOf(p), mon = a.mon || {}, srch = mon.search || {}, def = listDef(p) || {};
    return {
      query: srch.query || def.query || '', period: mon.trigger ? mon.trigger.period : '1d',
      numResults: srch.numResults || 10, include: srch.includeDomains || [], exclude: srch.excludeDomains || (def.exclude != null ? def.exclude : ['exa.ai']),
      status: mon.status || (listMon(p) ? (settings.exaKey ? 'unknown' : 'key needed') : 'not on'), name: mon.name || `Exa — ${p}`,
      since: sinceOf(p), gh: ghShowOf(p), desc: (def && def.sub) || ls.get('list-sub:' + p, ''),
    };
  }
  /* One message → a list of changes. Each change: { key, label, from, to, show, kind: 'monitor' | 'local' | 'action' }. */
  function adjParse(p, text) {
    const cur = adjCurrent(p), out = [], notes = [];
    const parts = text.split(/\s*(?:;|\n|,\s*(?=(?:and\s+)?(?:run|exclude|block|remove|drop|only|get|show|pause|stop|resume|start|rename|call|focus|search|also|include|add|look|limit|query|from|since|describe|description|trigger)\b)|\band\s+(?=(?:run|exclude|block|remove|drop|only|get|show|pause|stop|resume|rename|call|focus|search|also|include|add|limit|query|start|describe|trigger)\b))\s*/i).filter(Boolean);
    const add = (c) => { const i = out.findIndex((x) => x.key === c.key); if (i >= 0) out[i] = c; else out.push(c); };
    let excl = [...cur.exclude], incl = [...cur.include];
    for (const raw of parts) {
      const t = raw.trim(); let hit = false;
      // schedule
      let m = t.match(/\b(?:every|each)\s+(\d+)?\s*(hours?|hrs?|h|days?|d|weeks?|w)\b/i);
      if (m || /\b(hourly|daily|weekly|twice a day|every day|once a day)\b/i.test(t)) {
        let per = null;
        if (m) { const n = +(m[1] || 1), u = m[2][0].toLowerCase(); per = `${n}${u}`; }
        else if (/hourly/i.test(t)) per = '1h'; else if (/twice a day/i.test(t)) per = '12h'; else if (/weekly/i.test(t)) per = '7d'; else per = '1d';
        if (/^\d+w$/.test(per)) per = `${+per.slice(0, -1) * 7}d`;
        add({ key: 'period', label: 'Runs', from: periodLabel(cur.period), to: periodLabel(per), val: per, kind: 'monitor' }); hit = true;
      }
      // results per run
      m = t.match(/\b(\d{1,3})\s*(?:results?|articles?|items?|hits?|links?)\b/i) || t.match(/\bresults?\s*(?:to|=|:)?\s*(\d{1,3})\b/i);
      if (m && !/github|per day/i.test(t)) {
        const n = Math.max(1, Math.min(100, +m[1]));
        if (+m[1] > 100) notes.push('Exa allows at most 100 results per run, so I used 100.');
        add({ key: 'numResults', label: 'Results per run', from: String(cur.numResults), to: String(n), val: n, kind: 'monitor' }); hit = true;
      }
      // GitHub per day (local)
      m = t.match(/\b(?:show|fold|keep)?\s*(\d+)\s*github\b|\bgithub\b.*?\b(\d+)\s*(?:per|a)\s*day/i);
      if (m) { const n = +(m[1] || m[2]); add({ key: 'gh', label: 'GitHub shown per day', from: String(cur.gh), to: String(n), val: n, kind: 'local' }); hit = true; }
      // exclude / include
      if (!hit && /\b(exclude|block|remove|drop|no more|without|hide|ignore|leave out|stop showing)\b/i.test(t)) {
        const ds = domainsIn(t.replace(/\b(exclude|block|remove|drop|no more|without|hide|ignore|leave out|stop showing)\b/ig, ''));
        if (ds.length) { for (const d of ds) { if (!excl.includes(d)) excl.push(d); incl = incl.filter((x) => x !== d); } hit = true; }
      }
      if (!hit && /\bonly\b/i.test(t)) {
        const ds = domainsIn(t);
        if (ds.length) { incl = ds; excl = excl.filter((x) => !ds.includes(x)); hit = true; }
        else if (/\bnews\b/i.test(t)) notes.push('Exa can’t filter “news sites” as a group. Try “exclude github, x and linkedin” to keep mostly news, or name the sites.');
      }
      if (!hit && /\b(also|include|add|allow|unblock|look at|look on|plus|bring back)\b/i.test(t)) {
        const ds = domainsIn(t);
        if (ds.length) {
          const wasEx = ds.filter((d) => excl.includes(d));
          excl = excl.filter((x) => !ds.includes(x));
          if (incl.length) incl = [...new Set([...incl, ...ds])];
          else if (!wasEx.length) notes.push(`${ds.join(', ')} ${ds.length > 1 ? 'are' : 'is'} already searched: there’s no site filter, so the whole web is included.${ds.some((d) => /reddit|x\.com|twitter/.test(d)) ? ' (Exa’s index returns few Reddit and X posts.)' : ''}`);
          hit = true;
        }
      }
      if (!hit && /\b(clear|remove|reset)\b.*\b(filters?|site filter|only)\b|\bwhole web\b|\ball sites\b/i.test(t)) { incl = []; hit = true; }
      // status
      if (!hit && /\b(pause|stop|turn off|disable)\b/i.test(t)) { add({ key: 'status', label: 'Status', from: cur.status, to: 'paused', val: 'paused', kind: 'monitor' }); hit = true; }
      if (!hit && /\b(resume|unpause|restart|turn (it )?on|enable|start (it|again|monitoring))\b/i.test(t)) { add({ key: 'status', label: 'Status', from: cur.status, to: 'active', val: 'active', kind: 'monitor' }); hit = true; }
      // run now
      if (!hit && /\b(run (it )?now|trigger|refresh now|check now)\b/i.test(t)) { add({ key: 'trigger', label: 'Run now', from: '', to: 'Start a run now', kind: 'action' }); hit = true; }
      // rename
      m = t.match(/\b(?:rename|call)\s+(?:it|this|the monitor|monitor)?\s*(?:to|as)?\s*["“']?(.+?)["”']?$/i);
      if (!hit && m && m[1]) { add({ key: 'name', label: 'Monitor name', from: cur.name, to: m[1].trim(), val: m[1].trim(), kind: 'monitor' }); hit = true; }
      // description
      m = t.match(/\b(?:describe(?: it)? as|description\s*(?:to|:|=)?)\s*(.+)$/i);
      if (!hit && m) { add({ key: 'desc', label: 'Description', from: cur.desc || '—', to: m[1].trim(), val: m[1].trim(), kind: 'local' }); hit = true; }
      // start date
      if (!hit && /\b(start|from|since|begin|show)\b/i.test(t)) {
        const d = parseDate(t);
        if (d) { const iso = d === 'all' ? '' : d.toISOString(); add({ key: 'since', label: 'Timeline starts', from: fmtDate(cur.since), to: fmtDate(iso), val: iso, kind: 'local' }); hit = true; }
      }
      // query
      m = t.match(/^(?:query\s*[:=]|(?:change|set) (?:the )?query to|search for|track)\s*(.+)$/i);
      if (!hit && m) { add({ key: 'query', label: 'Search query', from: cur.query, to: m[1].trim(), val: m[1].trim(), kind: 'monitor' }); hit = true; }
      m = t.match(/^(?:focus (?:on|more on)|more about|only about|also (?:look for|track|find|cover)|include stories about)\s+(.+)$/i);
      if (!hit && m) {
        const base = (out.find((c) => c.key === 'query') || {}).val || cur.query;
        const q = /^focus|only about/i.test(t) ? `${base.replace(/,? focusing on .*$/i, '')}, focusing on ${m[1].trim()}` : `${base}, and also ${m[1].trim()}`;
        add({ key: 'query', label: 'Search query', from: cur.query, to: q, val: q, kind: 'monitor' }); hit = true;
      }
      if (!hit && /^(help|\?|what can (i|you) (do|change)|examples?)$/i.test(t)) { notes.push('help'); hit = true; }
      if (!hit && /^undo$/i.test(t)) { notes.push('undo'); hit = true; }
      if (!hit) notes.push(`unknown:${t}`);
    }
    const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());
    if (!same(excl, cur.exclude)) add({ key: 'exclude', label: 'Leaves out', from: cur.exclude.join(', ') || 'Nothing', to: excl.join(', ') || 'Nothing', val: excl, kind: 'monitor' });
    if (!same(incl, cur.include)) add({ key: 'include', label: 'Only searches', from: cur.include.join(', ') || 'The whole web', to: incl.join(', ') || 'The whole web', val: incl, kind: 'monitor' });
    return { changes: out.filter((c) => c.kind === 'action' || c.from !== c.to), notes };
  }
  const ADJ_EXAMPLES = ['Run every 6 hours', 'Exclude github', 'Get 25 results', 'Focus on enterprise customers', 'Start from Nov 15', 'Show 3 GitHub per day', 'Pause it', 'Run now'];
  const adjHelp = () => 'Tell me what to change in plain words. For example:\n• “run every 6 hours” or “daily”\n• “exclude github and linkedin”, “only techcrunch.com and theverge.com”, “clear the site filter”\n• “get 25 results”\n• “focus on enterprise customers”, “search for …”\n• “start from Nov 15”, “show 3 GitHub per day”\n• “pause it”, “resume”, “run now”, “rename to Press”\nI’ll show what changes before anything is applied.';
  function adjSay(p, t, extra = {}) { adjOf(p).log.push({ me: false, t, ...extra }); if (S.project === p && onSettings()) renderView(); }
  async function adjLoad(p, force) {
    const a = adjOf(p), id = listMon(p);
    if (a.loading || (a.loaded && !force)) return;
    if (!id || !settings.exaKey) { a.loaded = true; return; }
    a.loading = true; a.err = '';
    try { a.mon = await exaGet(`/monitors/${encodeURIComponent(id)}`); } catch (err) { a.err = err.message; }
    a.loading = false; a.loaded = true;
    if (S.project === p && onSettings()) renderView();
  }
  function adjSend(p, text) {
    const a = adjOf(p); text = String(text || '').trim(); if (!text || a.busy) return;
    a.log.push({ me: true, t: text });
    const { changes, notes } = adjParse(p, text);
    let reply = [];
    if (notes.includes('help')) reply.push(adjHelp());
    if (notes.includes('undo')) {
      const last = a.history[a.history.length - 1];
      if (!last) reply.push('Nothing to undo yet.');
      else { a.pending = { changes: last.map((c) => ({ ...c, from: c.to, to: c.from, val: c.prev })), undo: true }; reply.push('This puts back the last change:'); }
    }
    for (const n of notes) if (n !== 'help' && n !== 'undo') reply.push(n.startsWith('unknown:') ? `I didn’t catch “${n.slice(8)}”. Try one of the suggestions below, or say “help”.` : n);
    if (changes.length) { a.pending = { changes }; reply.push(changes.length === 1 ? 'Here’s the change:' : `Here are ${changes.length} changes:`); }
    a.log.push({ me: false, t: reply.join('\n\n') || 'Nothing to change.', plan: !!a.pending });
    renderView();
  }
  async function adjApply(p) {
    const a = adjOf(p), pend = a.pending; if (!pend || a.busy) return;
    const id = listMon(p), cur = adjCurrent(p);
    const mon = pend.changes.filter((c) => c.kind === 'monitor'), local = pend.changes.filter((c) => c.kind === 'local'), act = pend.changes.filter((c) => c.kind === 'action');
    a.busy = true; renderView();
    try {
      if ((mon.length || act.length) && (!id || !settings.exaKey)) {
        if (!settings.exaKey) throw new Error('Monitor changes need your Exa key. Add it in Settings (bottom left), then try again.');
        // no monitor yet: keep the search settings for when it’s turned on
        const def = { ...(listDef(p) || {}) };
        for (const c of mon) { if (c.key === 'query') def.query = c.val; if (c.key === 'exclude') def.exclude = c.val; }
        if (!LIST_DEFS[p]) ls.set('list-def:' + p, def);
      } else if (mon.length) {
        const body = {}, search = {};
        for (const c of mon) {
          if (c.key === 'period') body.trigger = { type: 'interval', period: c.val };
          else if (c.key === 'status') body.status = c.val;
          else if (c.key === 'name') body.name = c.val;
          else if (c.key === 'query') search.query = c.val;
          else if (c.key === 'numResults') search.numResults = c.val;
          else if (c.key === 'exclude') search.excludeDomains = c.val;
          else if (c.key === 'include') search.includeDomains = c.val;
        }
        if (Object.keys(search).length) body.search = search;
        Status.set(p, 'thinking', { tip: 'Updating the Exa monitor' });
        const res = await exaPatch(`/monitors/${encodeURIComponent(id)}`, body);
        if (res && res.id) a.mon = res;
      }
      for (const c of local) {
        if (c.key === 'gh') ls.set('gh-show:' + p, c.val);
        if (c.key === 'since') ls.set('since:' + p, c.val || null);
        if (c.key === 'desc') ls.set('list-sub:' + p, c.val);
      }
      if (act.length && id && settings.exaKey) { await exaPost(`/monitors/${encodeURIComponent(id)}/trigger`, {}); Status.set(p, 'thinking', { tip: 'The Exa monitor is running' }); }
      if (!pend.undo) a.history.push(pend.changes.map((c) => ({ ...c, prev: c.key === 'period' ? cur.period : c.key === 'numResults' ? cur.numResults : c.key === 'exclude' ? cur.exclude : c.key === 'include' ? cur.include : c.key === 'status' ? cur.status : c.key === 'name' ? cur.name : c.key === 'query' ? cur.query : c.key === 'gh' ? cur.gh : c.key === 'since' ? (cur.since || '') : c.key === 'desc' ? cur.desc : null }))
        .filter((c) => c.kind !== 'action'));
      else a.history.pop();
      a.pending = null; a.busy = false;
      adjSay(p, `Done. ${pend.changes.map((c) => c.kind === 'action' ? 'Started a run' : `${c.label}: ${c.to}`).join(' · ')}${mon.length && id ? '' : mon.length ? ' (saved for when the monitor is turned on)' : ''}`, { ok: true });
      if (mon.length && id && settings.exaKey && !window.__exaDryRun) adjLoad(p, true);
      Status.settle && Status.settle(p);
      saveDash(p);
    } catch (err) {
      a.busy = false;
      adjSay(p, `Exa didn’t apply it: ${err.message}`, { err: true });
      Status.set(p, 'error', { tip: err.message });
    }
  }
  function renderSettingsTab(view) {
    const p = S.project, a = adjOf(p), cur = adjCurrent(p), id = listMon(p);
    const tasteContext = captureTasteContext(p), tasteRecordId = tasteKey(p, tasteContext);
    const tasteRecord = TASTE.records.get(tasteRecordId), tasteError = TASTE.errors.get(tasteRecordId);
    const tasteState = TASTE.module?.tasteStatus(tasteRecord, tasteError) || { label: 'Learning', detail: 'Loading local model…', exampleCount: 0, parameterCount: 385 };
    if (!a.loaded) adjLoad(p);
    if (!a.log.length) a.log.push({ me: false, t: `Ask me to change how “${p}” is tracked, like “run every 6 hours” or “exclude github”. I’ll show you the change before applying it.` });
    const row = (k, v, cls = '') => `<div class="nl-row"><span>${esc(k)}</span><b class="${cls}">${esc(v)}</b></div>`;
    const card = `<div class="nl-plan adj-card">
      <div class="adj-head"><b>${esc(p)}</b><span class="adj-st st-${esc(cur.status)}">${esc(cur.status === 'active' ? 'Monitoring' : cur.status === 'paused' ? 'Paused' : cur.status === 'not on' ? 'Monitor off' : a.loading ? 'Loading…' : cur.status)}</span></div>
      ${row('Tracks', cur.query)}
      ${row('Runs', periodLabel(cur.period))}
      ${row('Results', `${cur.numResults} per run`)}
      ${row('Searches', cur.include.length ? 'Only ' + cur.include.join(', ') : 'The whole web')}
      ${row('Leaves out', cur.exclude.join(', ') || 'Nothing')}
      ${row('Starts', fmtDate(cur.since))}
      ${row('GitHub', `${cur.gh} per day, rest folded`)}
      ${row('Monitor', id ? `${cur.name} · ${id}` : 'Not turned on yet', 'mono-s')}
      ${a.err ? `<div class="adj-err">Couldn’t read the monitor: ${esc(a.err)}</div>` : ''}
      ${!settings.exaKey && id ? '<div class="adj-err">Add your Exa key in Settings to read and change the monitor.</div>' : ''}</div>`;
    const tasteCard = `<div class="nl-plan adj-card taste-card">
      <div class="adj-head"><b>Taste model</b><span class="adj-st taste-${tasteState.label.toLowerCase()}">${esc(tasteState.label)}</span></div>
      ${row('Model', `${tasteState.parameterCount} parameters`)}
      ${row('Training data', tasteState.detail)}
      <p>Your actions train this list’s tiny model in this browser. Weights and dismissals stay local; only public titles and URLs from things you liked may guide an Exa discovery search.</p>
      <div class="taste-actions"><button class="btn" data-taste-discover ${!settings.exaKey || !tasteState.exampleCount ? 'disabled' : ''}>Discover now</button><button class="btn" data-taste-reset ${!tasteState.exampleCount ? 'disabled' : ''}>Reset learning</button></div>
    </div>`;
    const pend = a.pending;
    const diff = pend ? `<div class="nl-plan adj-diff">${pend.changes.map((c) => c.kind === 'action' ? `<div class="nl-row"><span>${esc(c.label)}</span><b>${esc(c.to)}</b></div>` : `<div class="nl-row"><span>${esc(c.label)}</span><b><s>${esc(c.from)}</s> → <ins>${esc(c.to)}</ins>${c.kind === 'local' ? ' <i class="dim">(this app only)</i>' : ''}</b></div>`).join('')}
      <div class="nl-acts"><button class="btn ink" data-adj="apply" ${a.busy ? 'disabled' : ''}>${a.busy ? 'Applying…' : 'Apply'}</button><button class="btn" data-adj="cancel" ${a.busy ? 'disabled' : ''}>Cancel</button></div></div>` : '';
    const lastPlan = a.log.map((m) => !!m.plan).lastIndexOf(true);
    view.innerHTML = listTabsHTML() + `<div class="nl-screen adj-screen">${card}${tasteCard}
      <div class="nl-thread" id="adj-thread">${a.log.map((m, i) => `<div class="bubble ${m.me ? 'me' : ''} ${m.err ? 'err' : ''} ${m.ok ? 'ok' : ''}">${esc(m.t)}</div>${m.plan && i === lastPlan && pend ? diff : ''}`).join('')}</div>
      <div class="nl-chips">${ADJ_EXAMPLES.map((c) => `<button class="chip" data-chip="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <form class="nl-form" id="adj-form"><input class="input" id="adj-in" autocomplete="off" placeholder="Tell me what to change…" ${a.busy ? 'disabled' : ''}><button class="btn" ${a.busy ? 'disabled' : ''}>Send</button></form></div>`;
    const th = $('#adj-thread', view); th.scrollTop = th.scrollHeight;
    for (const b of $$('[data-chip]', view)) b.onclick = () => adjSend(p, b.dataset.chip);
    $('#adj-form', view).onsubmit = (ev) => { ev.preventDefault(); const v = $('#adj-in').value; adjSend(p, v); setTimeout(() => $('#adj-in')?.focus(), 0); };
    $('[data-adj="apply"]', view)?.addEventListener('click', () => adjApply(p));
    $('[data-adj="cancel"]', view)?.addEventListener('click', () => { a.pending = null; a.log.push({ me: false, t: 'Okay, nothing changed.' }); renderView(); });
    $('[data-taste-discover]', view)?.addEventListener('click', async (ev) => {
      ev.currentTarget.disabled = true;
      ev.currentTarget.textContent = 'Discovering…';
      try { const n = await runTasteDiscovery(p, true); toast(n ? `Found ${n} new for your taste` : 'No new matches this time'); }
      catch (error) { toast(error.message || 'Personalized discovery failed'); }
      renderView();
    });
    $('[data-taste-reset]', view)?.addEventListener('click', async () => {
      if (!window.confirm('Reset this list’s learned taste? Your notes and saved items will stay.')) return;
      try { await resetTaste(p); toast('Taste model reset'); } catch (error) { toast(error.message || 'Could not reset taste model'); }
    });
    if (!a.busy) setTimeout(() => $('#adj-in')?.focus(), 0);
  }

  function renderView() {
    const view = $('#view');
    const top = view.scrollTop;
    if (S.screen === 'home') renderHome(view);
    else if (S.screen === 'monitor') renderMonitor(view);
    else if (S.screen === 'handoff') renderHandoff(view);
    else if (S.screen === 'newlist') renderNewList(view);
    else if (onDash()) renderDashTab(view);
    else if (onSettings()) renderSettingsTab(view);
    else renderTimeline(view);
    view.scrollTop = top;
    renderSelection();
  }
  function renderAll() {
    renderCrumbs();
    renderSidebar();
    const inProject = S.screen === 'project';
    slider.classList.toggle('hide', !inProject || onDash() || onSettings());
    $('#tools').style.visibility = S.screen === 'home' || S.screen === 'monitor' ? 'hidden' : '';
    searchWrap.style.display = inProject && !onDash() && !onSettings() ? '' : 'none';
    $('#handoff-btn').classList.toggle('on', S.screen === 'handoff');
    $('#floating').hidden = !inProject;
    if (!inProject) closeShare();
    placeHandle();
    renderView();
    Status.paint();
  }

  document.addEventListener('keydown', (ev) => {
    if (!overlay.hidden && S.overlayKeys) { S.overlayKeys(ev); return; }
    if (ev.target.matches('input, textarea, [contenteditable=true]')) return;
    if (S.screen !== 'project') return;
    if ((ev.metaKey || ev.ctrlKey) && ev.key.toLowerCase() === 'f') { ev.preventDefault(); searchWrap.classList.add('open'); $('#search').focus(); }
    if (ev.key === '=' || ev.key === '+') setStep(stepOf() - 1);
    if (ev.key === '-') setStep(stepOf() + 1);
    if (ev.key === 'Escape') { if (S.selection.size) { S.selection.clear(); renderView(); } else closePopovers(); }
  });

  paintIcons();
  if (location.hash === '#demo' || !location.hash) {
    open(new Store.DemoSource()); // the plain URL opens the lists; #welcome shows the start screen
    if (location.search || location.hash) history.replaceState(null, '', location.pathname); // keep the address plain
  }
  else showWelcome();
})();
