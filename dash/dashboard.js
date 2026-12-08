/* A read-only, shareable dashboard for one list. Reads data/<slug>.json; needs no API key. */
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

  function card(x) {
    const url = safeUrl(x.url), fav = safeUrl(x.favicon);
    const meta = [x.publishedDate ? dayLabel(x.publishedDate) : '', x.author ? String(x.author).slice(0, 40) : ''].filter(Boolean).join(' · ');
    const inner = `<span class="site">${fav ? `<img src="${esc(fav)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : `<i>${esc((hostOf(url) || '?')[0].toUpperCase())}</i>`}${esc(hostOf(url))}</span><b>${esc(x.title || hostOf(url) || 'Untitled')}</b>${meta ? `<span class="meta">${esc(meta)}</span>` : ''}`;
    return url ? `<a class="card" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<div class="card">${inner}</div>`;
  }

  function chart(days, unit = 'day', lab = (t) => dayLabel(t)) {
    // One series (mentions per day), ink bars with rounded tops, newest day highlighted.
    const W = 640, H = 120, pad = 18, n = days.length, gap = 2;
    const max = Math.max(1, ...days.map((d) => d.n));
    const bw = (W - gap * (n - 1)) / n;
    const bars = days.map((d, i) => {
      const h = d.n ? Math.max(3, ((H - pad) * d.n) / max) : 0;
      const x = i * (bw + gap), y = H - h, r = Math.min(4, bw / 2, h);
      const path = h ? `M${x},${H} V${y + r} Q${x},${y} ${x + r},${y} H${x + bw - r} Q${x + bw},${y} ${x + bw},${y + r} V${H} Z` : '';
      const last = i === n - 1;
      return `<g class="bar${last ? ' now' : ''}" data-tip="${esc(`${lab(d.t)}: ${d.n} mention${d.n === 1 ? '' : 's'}`)}"><rect class="hit" x="${x}" y="0" width="${bw + gap}" height="${H}"></rect>${path ? `<path d="${path}"></path>` : `<rect class="zero" x="${x}" y="${H - 1}" width="${bw}" height="1"></rect>`}</g>`;
    }).join('');
    const first = days[0], last = days[n - 1];
    return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Mentions per ${unit}, ${n} ${unit}s. ${esc(days.filter((d) => d.n).map((d) => `${lab(d.t)} ${d.n}`).join(', ') || 'none')}">${bars}</svg>
      <div class="axis"><span>${esc(lab(first.t))}</span><span>max ${max}/${unit}</span><span>${esc(lab(last.t))}</span></div><div class="tip" hidden></div></div>`;
  }

  function wireTips(root) {
    const tip = $('.tip', root), box = $('.chart', root);
    if (!tip || !box) return;
    box.addEventListener('pointermove', (ev) => {
      const g = ev.target.closest('.bar');
      if (!g) { tip.hidden = true; return; }
      const r = box.getBoundingClientRect();
      tip.textContent = g.dataset.tip;
      tip.hidden = false;
      tip.style.left = `${Math.min(r.width - 140, Math.max(0, ev.clientX - r.left - 60))}px`;
    });
    box.addEventListener('pointerleave', () => { tip.hidden = true; });
  }

  function render(d) {
    const runs = (d.runs || []).slice().sort((a, b) => String(runWhen(b)).localeCompare(String(runWhen(a))));
    const done = runs.filter((r) => r.status === 'completed');
    const WINDOW = 30;
    const recentSince = dayKey(Date.now()) - (WINDOW - 1) * 864e5;
    const recent = done.some((r) => dayKey(runWhen(r)) >= recentSince && (r.results || []).length);
    const since = recent ? recentSince : (done.length ? Math.min(...done.map((r) => dayKey(runWhen(r)))) : recentSince);
    const inWin = done.filter((r) => dayKey(runWhen(r)) >= since);
    const span = recent ? `in the last ${WINDOW} days` : `since ${dayLabel(since)}`;
    const all = inWin.flatMap((r) => (r.results || []).map((x) => ({ ...x, _run: r })));
    const today = done.filter((r) => dayKey(runWhen(r)) === dayKey(Date.now())).reduce((n, r) => n + (r.results || []).length, 0);
    const latest = done[0], prev = done[1];
    const delta = latest && prev ? (latest.results || []).length - (prev.results || []).length : null;
    const bySite = {};
    for (const x of all) { const h = hostOf(safeUrl(x.url)); if (h) bySite[h] = (bySite[h] || 0) + 1; }
    const sites = Object.entries(bySite).sort((a, b) => b[1] - a[1]);
    let days, unit = 'day', lab = (t) => dayLabel(t);
    if (recent) {
      days = Array.from({ length: WINDOW }, (_, i) => ({ t: since + i * 864e5, n: 0 }));
      for (const r of inWin) { const i = Math.round((dayKey(runWhen(r)) - since) / 864e5); if (days[i]) days[i].n += (r.results || []).length; }
    } else {
      unit = 'month';
      const a = new Date(since), b = new Date();
      const count = Math.min(36, (b.getFullYear() - a.getFullYear()) * 12 + b.getMonth() - a.getMonth() + 1);
      const start = new Date(b.getFullYear(), b.getMonth() - count + 1, 1);
      days = Array.from({ length: count }, (_, i) => ({ t: new Date(start.getFullYear(), start.getMonth() + i, 1).getTime(), n: 0 }));
      for (const r of inWin) { const d = new Date(runWhen(r)); const i = (d.getFullYear() - start.getFullYear()) * 12 + d.getMonth() - start.getMonth(); if (days[i]) days[i].n += (r.results || []).length; }
      lab = (t) => { const d = new Date(t); return `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`; };
    }

    document.title = `${d.list.name} · ${d.company || 'Exa'} dashboard`;
    const stat = (v, l, s = '', cls = '') => `<div class="stat"><div class="v ${cls}" title="${v}">${v}</div><div class="l">${esc(l)}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
    const byDay = new Map();
    for (const r of done) { const k = dayKey(runWhen(r)); if (!byDay.has(k)) byDay.set(k, []); byDay.get(k).push(r); }
    const summary = latest && latest.summary ? `<section class="block"><h2>What happened</h2><p class="what">${cite(latest.summary, latest.results || [])}</p><div class="dim small">From the ${esc(whenOf(runWhen(latest)))} run</div></section>` : '';
    const failedLatest = runs[0] && runs[0].status === 'failed' ? `<div class="warn">The latest run failed (${esc(runs[0].failReason || 'no reason given')}). Showing the last good one.</div>` : '';

    $('#app').innerHTML = `${sample ? '<div class="warn sample">Sample data for previewing the layout. Not real coverage.</div>' : ''}
      <header class="top">
        <div class="brand"><span class="mark"><i></i><b></b></span>${esc(d.company || 'Exa')} · ${esc(d.list.name)}</div>
        <button class="btn" id="copy">Copy link</button>
      </header>
      <div class="hero">
        <h1>${esc(d.list.name)}</h1>
        <p class="sub">${esc(d.list.sub || '')}</p>
        <p class="asof">As of ${esc(whenOf(d.generatedAt))} · ${num(all.length)} article${all.length === 1 ? '' : 's'} ${esc(span)} · updated ${esc(d.monitor && d.monitor.cadence || 'daily')}</p>
      </div>
      ${failedLatest}
      <section class="stats">
        ${stat(num(all.length), recent ? `Mentions, last ${WINDOW} days` : 'Mentions, all time')}
        ${stat(num(today), 'New today')}
        ${stat(delta === null ? '–' : (delta > 0 ? '+' : delta < 0 ? '−' : '±') + num(Math.abs(delta)), 'Change vs previous run', latest && prev ? `${num((latest.results || []).length)} vs ${num((prev.results || []).length)}` : 'Needs two runs')}
        ${stat(num(sites.length), 'Distinct sources')}
        ${stat(sites[0] ? esc(sites[0][0]) : '–', 'Top source', sites[0] ? `${num(sites[0][1])} article${sites[0][1] === 1 ? '' : 's'}` : '', 'text')}
      </section>
      <div class="two">
        <section class="block"><h2>Mentions per ${unit}</h2>${chart(days, unit, lab)}</section>
        <section class="block"><h2>Top sources</h2>${sites.length ? `<ol class="sources">${sites.slice(0, 8).map(([h, n]) => `<li><span>${esc(h)}</span><span class="bar-in"><i style="width:${(100 * n) / sites[0][1]}%"></i></span><b>${n}</b></li>`).join('')}</ol>` : '<p class="dim">No sources yet.</p>'}</section>
      </div>
      ${summary}
      <section class="block"><h2>The news</h2>${byDay.size ? [...byDay].map(([k, rs]) => {
        const items = rs.flatMap((r) => r.results || []);
        return `<div class="day"><div class="date"><div class="d">${esc(dayLabel(k))}</div><div class="c">${items.length} article${items.length === 1 ? '' : 's'}</div></div><div class="cards">${items.map(card).join('') || '<span class="dim small">Nothing new this day</span>'}</div></div>`;
      }).join('') : '<p class="dim">No runs yet.</p>'}</section>
      <footer class="foot">${esc(d.monitor && d.monitor.name || '')}${d.monitor && d.monitor.query ? ` · “${esc(d.monitor.query)}”` : ''} · Powered by Exa Monitors</footer>`;
    wireTips($('#app'));
    $('#copy').onclick = async () => {
      try { await navigator.clipboard.writeText(location.href); $('#copy').textContent = 'Link copied'; } catch { $('#copy').textContent = location.href; }
      setTimeout(() => { $('#copy').textContent = 'Copy link'; }, 2000);
    };
  }

  const sample = new URLSearchParams(location.search).has('sample');
  // The app saves the list as it is right now when you press Share; use it when it is newer than the file.
  let local = null;
  try { local = JSON.parse(localStorage.getItem('margin-web:dash:' + slug) || 'null'); } catch { /* none */ }
  const newest = (file) => (local && !sample && (!file || String(local.generatedAt) > String(file.generatedAt)) ? local : file);
  fetch(`/data/${sample ? 'sample-' : ''}${encodeURIComponent(slug)}.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))))
    .then((d) => render(newest(d)))
    .catch(() => {
      if (local && !sample) { render(local); return; }
      $('#app').innerHTML = `<div class="hero"><h1>Nothing to show yet</h1><p class="sub">This dashboard reads <span class="mono">data/${esc(slug)}.json</span>. Export it from the list in Exa Librarian, or run <span class="mono">node scripts/snapshot.mjs</span>.</p></div>`;
    });
})();
