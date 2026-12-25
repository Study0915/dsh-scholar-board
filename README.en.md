# dsh-scholar-board

[中文](README.md) · [Live demo](https://study0915.github.io/dsh-scholar-board/)

A personal scholar workbench and draggable widget-board plugin for DeepSeek Harness (DSH). Four curated board tabs and a spacious 520px right slide-over record editor drawer organize papers, literature, experiments, group meetings, projects, and daily tasks for graduate researchers in communications, optics, signal processing, and STEM. Every shared record lives locally on the host with a clean blank cold start—no cloud sync or user accounts.

<p align="center">
  <img src="docs/images/scholar-light.png" alt="Daily Research board in light mode: overview, manuscripts, literature, and arXiv paper feed" width="49%">
  <img src="docs/images/scholar-dark.png" alt="Daily Research board in dark mode" width="49%">
</p>

## Install

Requirements: Node.js 24+, DeepSeek Harness `>= 0.2.3-alpha.4`.

### Option 1: Install prebuilt Release tarball via script (recommended)

Linux / macOS:

```sh
curl -fsSL https://raw.githubusercontent.com/Study0915/dsh-scholar-board/main/scripts/install.sh | bash
```

Windows PowerShell:

```powershell
irm https://raw.githubusercontent.com/Study0915/dsh-scholar-board/main/scripts/install.ps1 | iex
```

You can also install a prebuilt `.tgz` from [GitHub Releases](https://github.com/Study0915/dsh-scholar-board/releases) directly:

```sh
dsh plugin --profile web add https://github.com/Study0915/dsh-scholar-board/releases/latest/download/dsh-scholar-board-<version>.tgz
# Or from a local file:
./scripts/install.sh --profile web --file ./dsh-scholar-board-<version>.tgz
```

### Option 2: From source

```sh
git clone https://github.com/Study0915/dsh-scholar-board.git
cd dsh-scholar-board
npm install
npm run build
dsh plugin --profile web add .
```

## Four-tab default workspace

Fresh installations (when no saved boards exist) seed four tabs; existing workspaces keep their layouts untouched:

| Tab | Cards |
|---|---|
| Daily Research | Research overview, Manuscripts, Literature, Paper feed, Run records, Group meetings, Research activity heatmap, Action items |
| Study & Projects | Thesis, Research topics, Research notes, Projects, Courses, Members |
| Utility Tools | Board hero, Weather, Pomodoro, Todo, Flip clock, Calendar/Fortune flip group, DSH balance, Other tasks, Academic links, Activity heatmap |
| Widget Gallery | Every built-in widget grouped by category |

<p align="center">
  <img src="docs/images/records-study-light.png" alt="Study and Projects board in light mode" width="49%">
  <img src="docs/images/drawer-light.png" alt="520px right slide-over record editor drawer with Crossref lookup and Copy BibTeX" width="49%">
</p>

## Highlights

- **Minimalist cards & unified slide-over drawer**: Cards keep key metrics, focus items, stage filters, and single-line quick capture. Full fields, cross-record relations, backlinks, archive/trash, and `Ctrl/Cmd+S` save live inside the 520px slide-over drawer with navigation history and revision-conflict handling.
- **Smart literature capture & BibTeX**: A single input detects DOI, `doi.org` links, arXiv IDs/URLs, and pasted BibTeX (including single-line pastes), deduplicates by `DOI → arXiv base ID → URL`, and always adds new papers as `queued`. Copy deterministic BibTeX (`@article`, `@inproceedings`, `@misc`) from both the drawer and the card hero.
- **Interdisciplinary experiment templates**: Built-in presets for Signal Processing, Optical Detection, Speech Recognition (ASR), AI/ML Training, and General STEM.
- **Privacy-safe `.ics` calendar export**: Export RFC 5545 calendars from Settings → Record backup or the Overview header button (`VALUE=DATE` all-day entries, UTC-converted instants with IANA zones, titles and dates only—no local paths or private notes).
- **DSH chat agent scholar tools & diff approval**: Registers `scholar_records_read` (concurrency-safe, read-only) and `scholar_records_propose` (confirmation-gated proposals stored separately in `proposals.json`). The assistant cannot mark papers as `understood`, actions/chores as `done`, runs as `succeeded`, or manuscripts as `submitted`/`accepted`. Review field-level diffs and confirm selected items via the inline chat card or the board drawer.
- **Backup & optional sample data**: Export/import gzip `.dshrecords` backups with preview and ID remapping. Settings includes quiet Load/Clear controls for synthetic sample records tracked separately so clearing never touches personal records.
- **Open widget contract**: Built-in and user widgets share the same format (`widget.json`, `index.html`, `style.css`, optional `main.js`) inside strict CSP sandboxed iframes accessing shared services through `window.widget` and `window.widget.scholar`.

<p align="center">
  <img src="docs/images/proposal-light.png" alt="Pending suggestions drawer showing field-level diff and item checkboxes" width="60%">
</p>

## Development & checks

```sh
npm install
npm run lint
npm run build
node scripts/verify.mjs --no-smoke   # unit tests
npm run smoke                        # real temporary DSH host smoke suite
npm run matrix                       # size matrix & thumbnail checks
npm run demo && npm run demo:check   # static read-only demo build & check
node scripts/privacy-check.mjs --tree HEAD
```

See [docs/scholar-product.md](docs/scholar-product.md), [docs/PLAN-scholar.md](docs/PLAN-scholar.md), and [ARCHITECTURE.md](ARCHITECTURE.md) for product and architecture notes.

## Privacy & safety

- Personal records, proposals, and optional sample-record tracking live strictly inside local `$DSH_HOME/widget-board/`.
- Local material paths are plain text for manual copy only; the plugin never executes or reads referenced local files.
- Commits, screenshots, and packaged tarballs are scanned with `scripts/privacy-check.mjs`.

## License and credits

MIT. Derivative of [Nwflower/dsh-widget-board](https://github.com/Nwflower/dsh-widget-board) (MIT, Copyright (c) 2026 Nwflower), independently maintained by Study0915 and not affiliated with upstream. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md) for full notices.
