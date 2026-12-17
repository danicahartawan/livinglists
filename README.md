# Living Lists

Living List: living lists that keep themselves up to date. Each list is backed
by an [Exa](https://exa.ai) monitor that searches the web on a schedule. New finds
land on a timeline, grouped by day with a one-line headline, and each list has a
shareable dashboard.

Two lists ship with the demo:

- **Media coverage**: press, newsletters and posts about Exa.
- **Customer stories**: organic mentions of people building with Exa (GitHub
  projects, tutorials, posts on X).

## Run it

No build step and no dependencies. Serve the folder and open it:

```bash
npx serve -l 3210 .
```

Then go to http://localhost:3210.

## Exa key

Paste your Exa API key in **Settings** (it stays in your browser). To use the
scripts in `scripts/`, put it in a `.env` file next to this README:

```
EXA_API_KEY=your-key
```

`.env` is in `.gitignore`. Never commit it.

## What's where

- `margin.html`, `style.css`, `js/app.js`: the app (timeline, focus view,
  Share, the New list chat, live monitor states).
- `js/store.js`, `js/zip.js`: archive reading/writing and hand-off zip.
- `demo/`: the demo archive (entries, headlines, card images).
- `data/`: dashboard snapshots, plus `monitors.json` with the monitor ID for each list.
- `dash/`, `examediacoverage/`, `examcustomerstories/`, `404.html`: the
  dashboards. They are served at `/examediacoverage` and `/examcustomerstories`.
- `scripts/dashboards-from-archive.mjs`: rebuilds the dashboard snapshots from
  the demo archive.
- `serve.json`: clean URLs and blocks dotfiles such as `.env`.
- `fonts/`: Mona Sans and Geist Mono (SIL OFL, licences included).

## Using the lists

- Each list has three tabs: **Timeline**, **Notes** (the editable dashboard-style view: click text to type, × to hide, ★ to pin, notes & to-dos) and **Settings** (chat to change the monitor: “run every 6 hours”, “exclude github”, “get 25 results”).
- Every list has its own **385-parameter taste model**: 384 weights over a fixed MiniLM text embedding plus one bias. Adding a URL, writing a manual note, or starring an item is positive training data; dismissing an item is negative training data; opening a link is neutral. Training, weights, and dismissals stay in the browser. The model reorders finds only within their timeline period, and its learning can be reset from the list's Settings tab.
- On first use, the browser downloads and caches the fixed quantized MiniLM encoder. Pasted URLs in manual notes are enriched through Exa Contents when an Exa key is connected. Once a list has public positive examples, a refresh can run one supplemental Exa search guided by their public titles and URLs; raw weights, negative examples, and private note text are never sent. Automatic personalized discovery is limited to once per list per day.
- Click a card to open its page; ⌥-click (or the **i** on hover) for details.
- ⌘/⇧-click to select, drag to move items between lists.
- Each day shows two GitHub projects; the rest fold into a "+N more on GitHub" tile.

The light/dark pull cord (`js/pullcord.js`) is included for this project under
the owner's Motion Pro licence. Do not redistribute it.
