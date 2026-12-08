/* A shareable dashboard for one list. Reads data/<slug>.json; needs no API key. Read-only, or editable with ?edit (the app's Dashboard tab). */
(() => {
  'use strict';
  const slug = document.body.dataset.slug || (location.pathname.split('/').filter(Boolean)[0] || '');
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const safeUrl = (u) => (/^https?:\/\//i.test(String(u || '')) ? String(u) : '');
  const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'June', 'July', 'Aug', 'Sept', 'Oct', 'Nov', 'Dec'];
  const dayStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const dayKey = (d) => dayStart(d).getTime();
  function dayLabel(d) {
    const diff = Math.round((dayStart(new Date()) - dayStart(d)) / 864e5);
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    const x = new Date(d);
    return `${MONTHS[x.getMonth()]} ${x.getDate()}${x.getFullYear() !== new Date().getFullYear() ? ' ' + x.getFullYear() : ''}`;
  }
  const timeOf = (d) => new Date(d).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const whenOf = (d) => `${dayLabel(d)}, ${timeOf(d)}`;
  const num = (n) => Number(n).toLocaleString();
  const runWhen = (r) => r.completedAt || r.failedAt || r.createdAt;

  function cite(text, results) {
    return esc(text).replace(/\[(\d{1,3})\]/g, (all, n) => {
      const r = results[Number(n) - 1], url = r && safeUrl(r.url);
      return url ? `<a class="cite" href="${esc(url)}" target="_blank" rel="noopener noreferrer" title="${esc(r.title || hostOf(url))}">[${n}]</a>` : all;
    });
  }

  /* Platform of an article, for the mix bar and the source tiles. Fixed order = fixed colour slot. */
  const PLATFORMS = [
    ['News & blogs', 1], ['X', 2], ['GitHub', 3], ['LinkedIn', 4], ['YouTube', 5], ['Reddit', 6], ['Hacker News', 7],
  ];
  function platformOf(h) {
    h = String(h || '');
    if (/(^|\.)(x|twitter)\.com$/.test(h)) return 'X';
    if (/(^|\.)github\.com$/.test(h)) return 'GitHub';
    if (/(^|\.)linkedin\.com$/.test(h)) return 'LinkedIn';
    if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'YouTube';
    if (/(^|\.)reddit\.com$/.test(h)) return 'Reddit';
    if (h === 'news.ycombinator.com') return 'Hacker News';
    return 'News & blogs';
  }
  const slotOf = (name) => (PLATFORMS.find((p) => p[0] === name) || PLATFORMS[0])[1];

  const shortDay = (t) => { const x = new Date(t); return `${MONTHS[x.getMonth()]} ${x.getDate()}`; };

  function card(x, big = false) {
    const url = safeUrl(x.url), fav = safeUrl(x.favicon);
    const img = x.image && (/^\/demo\/images\/[\w.-]+$/.test(x.image) ? x.image : safeUrl(x.image));
    const h = hostOf(url), pl = platformOf(h), slot = slotOf(pl);
    const tile = fav ? `<img src="${esc(fav)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<i class="s${slot}">${esc((h || '?')[0].toUpperCase())}</i>`;
    const inner = `${img ? `<span class="thumb"><img src="${esc(img)}" alt="" loading="lazy" onerror="this.parentNode.classList.add('none');this.remove()"></span>` : `<span class="thumb none s${slot}"><span>${esc(h)}</span></span>`}
      <span class="chips"><span class="tag s${slot}"><i></i>${esc(pl)}</span>${x.publishedDate ? `<span class="date">${esc(shortDay(x.publishedDate))}</span>` : ''}</span>
      <b>${esc(x.title || h || 'Untitled')}</b>
      <span class="site">${tile}${esc(h)}${x.author ? ` · ${esc(String(x.author).slice(0, 40))}` : ''}</span>`;
    return url ? `<a class="card${big ? ' big' : ''}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div class="card${big ? ' big' : ''}">${inner}</div>`;
  }

  /* Mentions per day: one series, HTML columns so labels stay crisp. Value above, day below. */
  function chart(days) {
    const max = Math.max(1, ...days.map((d) => d.n)), n = days.length;
    const cols = days.map((d, i) => {
      const x = new Date(d.t), first = i === 0 || x.getDate() === 1;
      const lab = first ? shortDay(d.t) : String(x.getDate());
      const now = i === n - 1;
      return `<div class="col${now ? ' now' : ''}" data-tip="${esc(`${dayLabel(d.t)}: ${d.n} mention${d.n === 1 ? '' : 's'}`)}">
        <span class="val">${d.n || ''}</span><span class="track"><i style="height:${d.n ? Math.max(4, (100 * d.n) / max) : 0}%"></i></span><span class="lab">${esc(now ? 'Today' : lab)}</span></div>`;
    }).join('');
    return `<div class="chart" role="img" aria-label="Mentions per day: ${esc(days.map((d) => `${shortDay(d.t)} ${d.n}`).join(', '))}"><div class="cols" style="--n:${n}">${cols}</div><div class="tip" hidden></div></div>`;
  }

  function spark(vals) {
    if (vals.length < 2) return '';
    const W = 100, H = 28, max = Math.max(1, ...vals);
    const pts = vals.map((v, i) => [(i * W) / (vals.length - 1), H - 2 - ((H - 4) * v) / max]);
    const line = pts.map((q) => q.map((z) => z.toFixed(1)).join(',')).join(' ');
    return `<svg class="spark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,${H} ${line} ${W},${H}"></polygon><polyline points="${line}"></polyline><circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1].toFixed(1)}" r="2.4"></circle></svg>`;
  }

  /* Part-to-whole by platform: ring with 2px gaps, total in the middle, legend with counts. */
  function donut(rows, total) {
    const R = 52, C = 2 * Math.PI * R, gap = rows.length > 1 ? 2.5 : 0;
    let off = 0;
    const segs = rows.map((r) => {
      const len = (C * r.c) / total;
      const seg = `<circle class="s${r.slot}" r="${R}" cx="70" cy="70" stroke-dasharray="${Math.max(0.1, len - gap).toFixed(2)} ${(C - Math.max(0.1, len - gap)).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"><title>${esc(`${r.n}: ${r.c} (${Math.round((100 * r.c) / total)}%)`)}</title></circle>`;
      off += len; return seg;
    }).join('');
    return `<div class="donut"><svg viewBox="0 0 140 140" role="img" aria-label="${esc(rows.map((r) => `${r.n} ${r.c}`).join(', '))}"><g transform="rotate(-90 70 70)">${segs}</g><text x="70" y="68" class="tot">${num(total)}</text><text x="70" y="86" class="totl">articles</text></svg>
      <ul class="legend">${rows.map((r) => `<li><i class="s${r.slot}"></i><span class="n">${esc(r.n)}</span><b>${r.c}</b><span class="pc">${Math.round((100 * r.c) / total)}%</span></li>`).join('')}</ul></div>`;
  }

  function wireTips(root) {
    for (const box of root.querySelectorAll('.chart')) {
      const tip = $('.tip', box);
      box.addEventListener('pointermove', (ev) => {
        const g = ev.target.closest('.col');
        if (!g) { tip.hidden = true; return; }
        const r = box.getBoundingClientRect(), c = g.getBoundingClientRect();
        tip.textContent = g.dataset.tip; tip.hidden = false;
        tip.style.left = `${Math.min(r.width - 150, Math.max(0, c.left - r.left + c.width / 2 - 75))}px`;
      });
      box.addEventListener('pointerleave', () => { tip.hidden = true; });
    }
  }

  /* ---------- edits ----------
     The app opens this page with ?edit (inside its Dashboard tab). Edits live in localStorage under
     margin-web:dash-edits:<slug>; the app copies them into the shared snapshot. The standalone page is
     read-only and shows the edits that came with the snapshot. */
  const params = new URLSearchParams(location.search);
  const EDIT = params.has('edit'), EMBED = params.has('embed');
  if (params.get('theme')) document.documentElement.dataset.theme = params.get('theme');
  if (EMBED) document.body.classList.add('embed');
  if (EDIT) document.body.classList.add('editing');
  const EK = 'margin-web:dash-edits:' + slug;
  let E = {}, D = null;
  function norm() {
    E.text = E.text || {}; E.hidden = E.hidden || {};
    for (const k of ['sections', 'urls', 'sites']) E.hidden[k] = E.hidden[k] || [];
    E.pins = E.pins || []; E.todos = E.todos || []; E.memo = E.memo || '';
  }
  function loadEdits(d) {
    let mine = null;
    if (EDIT) { try { mine = JSON.parse(localStorage.getItem(EK) || 'null'); } catch { /* none */ } }
    E = mine || (d && d.edits ? JSON.parse(JSON.stringify(d.edits)) : {});
    norm();
  }
  function saveEdits() {
    try { localStorage.setItem(EK, JSON.stringify(E)); } catch { /* full or private */ }
    try { if (window.parent !== window) window.parent.postMessage({ type: 'dash-edit', slug }, location.origin); } catch { /* not embedded */ }
  }
  const txt = (key, def) => (E.text[key] != null ? E.text[key] : def);
  const ed = (key, def, tag = 'span', cls = '', ph = '') => {
    const v = txt(key, def);
    if (!EDIT) return v ? `<${tag} class="${cls}">${esc(v)}</${tag}>` : '';
    return `<${tag} class="${cls} ed" contenteditable="plaintext-only" spellcheck="false" data-ed="${esc(key)}" data-def="${esc(def)}" data-placeholder="${esc(ph || def || 'Type here')}">${esc(v)}</${tag}>`;
  };
  const LABELS = { mix: 'By platform', 'stat:0': 'Mentions tile', 'stat:1': 'New today tile', 'stat:2': 'Change tile', 'stat:3': 'Sources tile', 'stat:4': 'Top source tile',
    chart: 'Mentions per day', sources: 'Top sources', what: 'What happened', news: 'The news', notes: 'Notes & to-dos', pins: 'Highlights' };
  const isHidden = (k) => E.hidden.sections.includes(k);
  const xBtn = (attr, title) => (EDIT ? `<button class="x" ${attr} title="${esc(title)}" aria-label="${esc(title)}">×</button>` : '');
  const sec = (key, html) => (isHidden(key) ? '' : EDIT ? `<div class="sec" data-sec="${key}">${html}${xBtn(`data-hide-sec="${key}"`, 'Hide ' + LABELS[key])}</div>` : html);

  function md(s) {
    const inline = (t) => esc(t)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
      .replace(/(^|[\s(])(https?:\/\/[^\s<)]+)/g, '$1<a href="$2" target="_blank" rel="noopener noreferrer">$2</a>');
    let out = '', list = false;
    for (const line of String(s || '').split('\n')) {
      const m = line.match(/^\s*[-*]\s+(.*)$/);
      if (m) { if (!list) { out += '<ul>'; list = true; } out += `<li>${inline(m[1])}</li>`; continue; }
      if (list) { out += '</ul>'; list = false; }
      out += line.trim() ? `<p>${inline(line)}</p>` : '';
    }
    return out + (list ? '</ul>' : '');
  }

  let notesOpen = false;
  function render(d) {
    D = d;
    const hidUrl = new Set(E.hidden.urls), hidSite = new Set(E.hidden.sites);
    const keep = (x) => !hidUrl.has(x.url) && !hidSite.has(hostOf(safeUrl(x.url)));
    const runs = (d.runs || []).slice().sort((a, b) => String(runWhen(b)).localeCompare(String(runWhen(a))))
      .map((r) => ({ ...r, results: (r.results || []).filter(keep) }));
    const done = runs.filter((r) => r.status === 'completed');
    const todayK = dayKey(Date.now());
    // The window starts at the first day with articles (at most 60 days back), so no long run of empty days.
    const firstK = done.length ? Math.min(...done.filter((r) => (r.results || []).length).map((r) => dayKey(runWhen(r))).concat(todayK)) : todayK;
    const since = Math.max(firstK, todayK - 59 * 864e5);
    const inWin = done.filter((r) => dayKey(runWhen(r)) >= since);
    const nDays = Math.round((todayK - since) / 864e5) + 1;
    const all = inWin.flatMap((r) => (r.results || []).map((x) => ({ ...x, _run: r })));
    const days = Array.from({ length: nDays }, (_, i) => ({ t: since + i * 864e5, n: 0 }));
    for (const r of inWin) { const i = Math.round((dayKey(runWhen(r)) - since) / 864e5); if (days[i]) days[i].n += (r.results || []).length; }
    const today = days[days.length - 1].n;
    const latest = done[0], prev = done[1];
    const delta = latest && prev ? (latest.results || []).length - (prev.results || []).length : null;
    const bySite = {};
    for (const x of all) { const h = hostOf(safeUrl(x.url)); if (h) bySite[h] = (bySite[h] || 0) + 1; }
    const sites = Object.entries(bySite).sort((a, b) => b[1] - a[1]);
    // distinct sources so far, per day (for its sparkline)
    const seen = new Set(), srcSeries = days.map((dd) => { for (const x of all) if (dayKey(x._run && runWhen(x._run)) === dd.t) seen.add(hostOf(safeUrl(x.url))); return seen.size; });
    const last14 = (arr) => arr.slice(-14);

    const title = txt('title', d.list.name);
    document.title = `${title} · ${d.company || 'Exa'} dashboard`;
    const kpi = (i, v, l, s = '', sp = '', cls = '') => (isHidden('stat:' + i) ? '' : `<div class="stat sec k${i}" data-sec="stat:${i}"><div class="l">${esc(l)}</div><div class="v ${cls}" title="${esc(String(v).replace(/<[^>]+>/g, ''))}">${v}</div>${s ? `<div class="s">${s}</div>` : ''}${sp}${xBtn(`data-hide-sec="stat:${i}"`, 'Hide ' + LABELS['stat:' + i])}</div>`);
    const head = (key, def) => `<h2>${ed('head:' + key, def)}</h2>`;
    const byDay = new Map();
    for (const r of done) { const k = dayKey(runWhen(r)); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(r); }
    const byUrl = new Map();
    for (const r of d.runs || []) for (const x of r.results || []) if (!byUrl.has(x.url)) byUrl.set(x.url, x);

    const item = (x, big = false) => {
      const note = ed('note:' + x.url, '', 'div', 'note', 'Add a note');
      const pinned = E.pins.includes(x.url);
      const tools = EDIT ? `<span class="tools"><button class="pin ${pinned ? 'on' : ''}" data-pin="${esc(x.url)}" title="${pinned ? 'Unpin' : 'Pin to Highlights'}">★</button><button data-hide-url="${esc(x.url)}" title="Remove this article">×</button></span>` : '';
      return `<div class="item">${card(x, big)}${tools}${note}</div>`;
    };
    const whatDef = latest && latest.summary ? latest.summary : '';
    const whatHTML = E.text.what != null ? esc(E.text.what) : cite(whatDef, latest ? latest.results || [] : []);
    const what = (whatDef || E.text.what || EDIT) ? sec('what', `<section class="block callout">${head('what', 'What happened')}${EDIT
      ? `<p class="what ed" contenteditable="plaintext-only" spellcheck="false" data-ed="what" data-def="${esc(whatDef)}" data-placeholder="What happened">${esc(txt('what', whatDef))}</p>`
      : `<p class="what">${whatHTML}</p>`}${latest && E.text.what == null ? `<div class="dim small">From the ${esc(whenOf(runWhen(latest)))} run</div>` : ''}</section>`) : '';
    const pins = E.pins.filter((u) => !hidUrl.has(u) && !hidSite.has(hostOf(u))).map((u) => byUrl.get(u)).filter(Boolean);
    const highlights = pins.length ? sec('pins', `<section class="block">${head('pins', 'Highlights')}<div class="cards featured">${pins.map((x) => item(x, true)).join('')}</div></section>`) : '';

    const openTodos = E.todos.filter((t) => !t.done).length;
    const showNotes = EDIT || (E.showTodos && (E.todos.length || E.memo));
    const notes = showNotes ? sec('notes', `<details class="block notes" ${notesOpen || !EDIT ? 'open' : ''}><summary><h2>${ed('head:notes', 'Notes & to-dos')}</h2><span class="count">${E.todos.length ? `${openTodos} open · ${E.todos.length - openTodos} done` : E.memo ? 'notes' : 'empty'}</span></summary>
      <ul class="todos">${E.todos.map((t) => `<li class="${t.done ? 'done' : ''}" data-todo="${esc(t.id)}" ${EDIT ? 'draggable="true"' : ''}>${EDIT ? '<span class="grip" title="Drag to reorder">⋮⋮</span>' : ''}<input type="checkbox" ${t.done ? 'checked' : ''} ${EDIT ? '' : 'disabled'} aria-label="Done">${EDIT ? `<span class="tt ed" contenteditable="plaintext-only" spellcheck="false" data-placeholder="To-do">${esc(t.text)}</span><button class="x2" data-del-todo title="Delete">×</button>` : `<span class="tt">${esc(t.text)}</span>`}</li>`).join('')}</ul>
      ${EDIT ? `<input class="add-todo" placeholder="Add a to-do, press Enter" aria-label="Add a to-do">
      <div class="memo ed" contenteditable="plaintext-only" spellcheck="true" data-memo data-placeholder="Notes… **bold**, - bullets, links">${esc(E.memo)}</div>
      <label class="share-toggle"><input type="checkbox" data-show-todos ${E.showTodos ? 'checked' : ''}> Show notes &amp; to-dos on the shared page</label>`
        : `<div class="memo">${md(E.memo)}</div>`}</details>`) : '';

    const mixCounts = {};
    for (const x of all) { const pl = platformOf(hostOf(safeUrl(x.url))); mixCounts[pl] = (mixCounts[pl] || 0) + 1; }
    const mixRows = PLATFORMS.filter(([n]) => mixCounts[n]).map(([n, slot]) => ({ n, slot, c: mixCounts[n] }));
    const mix = mixRows.length ? sec('mix', `<section class="block panel">${head('mix', 'By platform')}${donut(mixRows, all.length)}</section>`) : '';
    const topSrc = sec('sources', `<section class="block panel">${head('sources', 'Top sources')}${sites.length ? `<ol class="sources">${sites.slice(0, 8).map(([h, n]) => `<li><span class="nm"><i class="s${slotOf(platformOf(h))}">${esc(h[0].toUpperCase())}</i>${esc(h)}</span><span class="bar-in"><i style="width:${(100 * n) / sites[0][1]}%"></i></span><b>${n}</b>${EDIT ? `<button class="x2" data-hide-site="${esc(h)}" title="Remove ${esc(h)} and its articles">×</button>` : ''}</li>`).join('')}</ol>` : '<p class="dim">No sources yet.</p>'}</section>`);

    const hiddenCount = E.hidden.sections.length + E.hidden.urls.length + E.hidden.sites.length;
    const hiddenBox = EDIT && hiddenCount ? `<section class="block hidden-box"><h2>Hidden (${hiddenCount})</h2><div class="chips">
      ${E.hidden.sections.map((k) => `<button data-restore-sec="${esc(k)}" title="Restore">${esc(LABELS[k] || k)} <i>restore</i></button>`).join('')}
      ${E.hidden.sites.map((h) => `<button data-restore-site="${esc(h)}" title="Restore">${esc(h)} <i>restore</i></button>`).join('')}
      ${E.hidden.urls.map((u) => `<button data-restore-url="${esc(u)}" title="Restore">${esc((byUrl.get(u) || {}).title || hostOf(u) || u)} <i>restore</i></button>`).join('')}
    </div></section>` : '';
    const arrow = delta === null ? '–' : delta > 0 ? `<span class="up">▲ ${num(delta)}</span>` : delta < 0 ? `<span class="down">▼ ${num(-delta)}</span>` : '±0';
    const range = `${shortDay(since)} – ${dayLabel(todayK)}`;

    $('#app').innerHTML = `${sample ? '<div class="warn sample">Sample data for previewing the layout. Not real coverage.</div>' : ''}
      <header class="top">
        <div class="brand">${esc(d.company || 'Exa')} · ${esc(title)}</div>
        ${EMBED ? '<span class="dim small hint">Click any text to edit · hover a part to hide it</span>' : '<button class="btn" id="copy">Copy link</button>'}
      </header>
      <div class="hero">
        <div class="range">${esc(range)}</div>
        ${ed('title', d.list.name, 'h1')}
        ${ed('sub', d.list.sub || '', 'p', 'sub', 'Add a description')}
        <p class="asof">As of ${esc(whenOf(d.generatedAt))} · ${num(all.length)} article${all.length === 1 ? '' : 's'} · updated ${esc(d.monitor && d.monitor.cadence || 'daily')}</p>
      </div>
      ${runs[0] && runs[0].status === 'failed' ? `<div class="warn">The latest run failed (${esc(runs[0].failReason || 'no reason given')}). Showing the last good one.</div>` : ''}
      <section class="stats">
        ${kpi(0, num(all.length), 'Mentions', `since ${esc(shortDay(since))}`, spark(last14(days.map((x) => x.n))))}
        ${kpi(1, num(today), 'New today', days.length > 1 ? `${num(days[days.length - 2].n)} yesterday` : '')}
        ${kpi(2, arrow, 'Change vs previous run', latest && prev ? `${num((latest.results || []).length)} vs ${num((prev.results || []).length)}` : 'Needs two runs')}
        ${kpi(3, num(sites.length), 'Distinct sources', '', spark(last14(srcSeries)))}
        ${kpi(4, sites[0] ? `<span class="srcv"><i class="s${slotOf(platformOf(sites[0][0]))}">${esc(sites[0][0][0].toUpperCase())}</i>${esc(sites[0][0])}</span>` : '–', 'Top source', sites[0] ? `${num(sites[0][1])} article${sites[0][1] === 1 ? '' : 's'}` : '', '', 'text')}
      </section>
      ${highlights}
      ${sec('chart', `<section class="block panel">${head('chart', 'Mentions per day')}${chart(days)}</section>`)}
      <div class="two">${mix}${topSrc}</div>
      ${what}
      ${sec('news', `<section class="block">${head('news', 'The news')}${byDay.size ? [...byDay].map(([k, rs]) => {
        const items = rs.flatMap((r) => r.results || []);
        if (!items.length) return '';
        return `<div class="day"><div class="date"><div class="d">${esc(dayLabel(k))}</div><div class="c">${items.length} article${items.length === 1 ? '' : 's'}</div></div><div class="cards">${items.map((x) => item(x)).join('')}</div></div>`;
      }).join('') : '<p class="dim">No runs yet.</p>'}</section>`)}
      ${notes}
      ${hiddenBox}
      <footer class="foot">${esc(d.monitor && d.monitor.name || '')}${d.monitor && d.monitor.query ? ` · “${esc(d.monitor.query)}”` : ''} · Powered by Exa Monitors</footer>`;
    wireTips($('#app'));
    const nd = $('details.notes');
    if (nd && EDIT) nd.addEventListener('toggle', () => { notesOpen = nd.open; });
    const copy = $('#copy');
    if (copy) copy.onclick = async () => {
      try { await navigator.clipboard.writeText(location.href); copy.textContent = 'Link copied'; } catch { copy.textContent = location.href; }
      setTimeout(() => { copy.textContent = 'Copy link'; }, 2000);
    };
  }
  const rerender = (focus) => {
    render(D);
    if (focus) { const el = $(focus); if (el) { el.focus(); if (el.isContentEditable) { const r = document.createRange(); r.selectNodeContents(el); r.collapse(false); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } } }
  };

  /* ---------- editing (event delegation; render() replaces #app's contents) ---------- */
  function wireEditing() {
    const app = $('#app');
    const uid = () => Math.random().toString(36).slice(2, 9);
    const todoOf = (el) => { const li = el.closest('[data-todo]'); return li && E.todos.find((t) => t.id === li.dataset.todo); };
    app.addEventListener('focusout', (ev) => {
      const el = ev.target;
      if (el.dataset && el.dataset.ed) {
        const v = el.innerText.replace(/\s+$/, ''), def = el.dataset.def || '';
        if (v === def) delete E.text[el.dataset.ed]; else E.text[el.dataset.ed] = v;
        saveEdits();
        if (el.dataset.ed === 'title') { const b = $('.brand'); if (b) b.textContent = `${D.company || 'Exa'} · ${v || D.list.name}`; }
      } else if (el.hasAttribute && el.hasAttribute('data-memo')) { E.memo = el.innerText.replace(/\s+$/, ''); saveEdits(); }
      else if (el.classList && el.classList.contains('tt')) { const t = todoOf(el); if (t) { t.text = el.innerText.trim(); saveEdits(); } }
    });
    app.addEventListener('keydown', (ev) => {
      const el = ev.target;
      if (el.dataset && el.dataset.ed && ev.key === 'Enter' && el.dataset.ed !== 'what') { ev.preventDefault(); el.blur(); return; }
      if (el.dataset && el.dataset.ed && ev.key === 'Escape') { el.blur(); return; }
      if (el.classList.contains('tt')) {
        const t = todoOf(el); if (!t) return;
        if (ev.key === 'Enter') {
          ev.preventDefault(); t.text = el.innerText.trim();
          const n = { id: uid(), text: '', done: false };
          E.todos.splice(E.todos.indexOf(t) + 1, 0, n); saveEdits(); rerender(`[data-todo="${n.id}"] .tt`);
        } else if (ev.key === 'Backspace' && !el.innerText.trim()) {
          ev.preventDefault(); const i = E.todos.indexOf(t); E.todos.splice(i, 1); saveEdits();
          const p = E.todos[i - 1]; rerender(p ? `[data-todo="${p.id}"] .tt` : '.add-todo');
        }
        return;
      }
      if (el.classList.contains('add-todo') && ev.key === 'Enter' && el.value.trim()) {
        ev.preventDefault(); E.todos.push({ id: uid(), text: el.value.trim(), done: false }); saveEdits(); rerender('.add-todo');
      }
    });
    app.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.type === 'checkbox' && el.closest('[data-todo]')) { const t = todoOf(el); t.done = el.checked; el.closest('li').classList.toggle('done', t.done); saveEdits(); }
      if (el.hasAttribute('data-show-todos')) { E.showTodos = el.checked; saveEdits(); }
    });
    app.addEventListener('click', (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      const ds = b.dataset; let changed = true;
      const drop = (arr, v) => { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); };
      if (ds.hideSec) E.hidden.sections.push(ds.hideSec);
      else if (ds.hideUrl) { E.hidden.urls.push(ds.hideUrl); drop(E.pins, ds.hideUrl); }
      else if (ds.hideSite) E.hidden.sites.push(ds.hideSite);
      else if (ds.pin) { if (E.pins.includes(ds.pin)) drop(E.pins, ds.pin); else E.pins.push(ds.pin); }
      else if (ds.restoreSec) drop(E.hidden.sections, ds.restoreSec);
      else if (ds.restoreSite) drop(E.hidden.sites, ds.restoreSite);
      else if (ds.restoreUrl) drop(E.hidden.urls, ds.restoreUrl);
      else if ('delTodo' in ds) { const t = todoOf(b); drop(E.todos, t); }
      else changed = false;
      if (changed) { ev.preventDefault(); ev.stopPropagation(); saveEdits(); rerender(); }
    });
    let dragId = null;
    app.addEventListener('dragstart', (ev) => { const li = ev.target.closest && ev.target.closest('[data-todo]'); if (!li) return; dragId = li.dataset.todo; ev.dataTransfer.effectAllowed = 'move'; li.classList.add('dragging'); });
    app.addEventListener('dragover', (ev) => { if (dragId && ev.target.closest('[data-todo]')) ev.preventDefault(); });
    app.addEventListener('drop', (ev) => {
      const li = ev.target.closest('[data-todo]'); if (!dragId || !li) return;
      ev.preventDefault();
      const from = E.todos.findIndex((t) => t.id === dragId), to = E.todos.findIndex((t) => t.id === li.dataset.todo);
      if (from >= 0 && to >= 0 && from !== to) { const [t] = E.todos.splice(from, 1); E.todos.splice(to, 0, t); saveEdits(); }
      dragId = null; rerender();
    });
    app.addEventListener('dragend', () => { dragId = null; for (const x of document.querySelectorAll('.dragging')) x.classList.remove('dragging'); });
  }

  const sample = params.has('sample');
  // The app saves the list as it is right now when you press Share; use it when it is newer than the file.
  let local = null;
  try { local = JSON.parse(localStorage.getItem('margin-web:dash:' + slug) || 'null'); } catch { /* none */ }
  const newest = (file) => (local && !sample && (!file || String(local.generatedAt) > String(file.generatedAt)) ? local : file);
  const show = (d) => { loadEdits(d); render(d); if (EDIT) wireEditing(); };
  fetch(`/data/${sample ? 'sample-' : ''}${encodeURIComponent(slug)}.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => show(newest(d)))
    .catch(() => {
      if (local && !sample) { show(local); return; }
      $('#app').innerHTML = `<div class="hero"><h1>Nothing to show yet</h1><p class="sub">This dashboard reads <span class="mono">data/${esc(slug)}.json</span>. Export it from the list in Exa Living Lists, or run <span class="mono">node scripts/snapshot.mjs</span>.</p></div>`;
    });
})();
