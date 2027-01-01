# dsh-scholar-board

[中文](README.md) · [Live demo](https://study0915.github.io/dsh-scholar-board/)

A personal scholar workbench and draggable widget-board plugin for DeepSeek Harness (DSH). A task-based home, the original layouts and a spacious 520px right slide-over record editor drawer organize papers, literature, experiments, group meetings, projects, and daily tasks for graduate researchers in communications, optics, signal processing, and STEM. Every shared record lives locally on the host with a clean blank cold start—no cloud sync or user accounts.

<p align="center">
  <img src="docs/images/scholar-light.png" alt="Daily Research board in light mode: overview, manuscripts, literature, and arXiv paper feed" width="49%">
  <img src="docs/images/scholar-dark.png" alt="Daily Research board in dark mode" width="49%">
</p>

## Install

The source build requires Node.js `^24.22.3 || >=26.13.1` and DeepSeek Harness `>= 0.2.3-alpha.4`. Make sure `dsh` and `pnpm` are on your PATH.

**Research home is included in releases starting with v0.8.0.** The installer selects the latest public GitHub release and saves its versioned download URL in the DSH profile. If you install from a local file, keep it in place for future dependency installs.

### Option 1: Install a published release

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
dsh plugin --profile web add https://github.com/Study0915/dsh-scholar-board/releases/download/v0.8.1/dsh-scholar-board-0.8.1.tgz
# Or from a local file:
dsh plugin --profile web add ./dsh-scholar-board-0.8.1.tgz
```

### Option 2: From source

```sh
git clone https://github.com/Study0915/dsh-scholar-board.git
cd dsh-scholar-board
npm ci
dsh plugin --profile web add "$PWD"
```

## Research home

The first launch after upgrade opens a new home. Use Layouts to switch back to any existing board. Future launches remember your choice. Layouts are independent and share local records. The six cards stack on narrow screens.

In V10, use the timer and calendar shortcuts in the header to open existing groups. A plus sign adds a group. Combine brings eligible standalone cards together. On small screens you can also find both groups in Tools. Pick a date in Today to see actions due that day, then pick it again to restore your filter. The experiment chart counts only linked runs. The paper timeline highlights only recorded stages.

| Card | Sections |
|---|---|
| Today | Overdue, due today, blocked and unscheduled work, all actions, activity |
| Meetings | Meetings, progress, next agenda |
| Literature | Reading, discovery and standards, with separate versions, clause notes and change requests |
| Experiments | Plans, runs and comparison. New runs can link to their plan |
| Writing | Papers and thesis, with figures, reviews, chapters and pending experiments |
| Projects | Topics, contracts and members, with tasks, delivery and acceptance |

Write one feedback item per line, save the meeting and select the lines to turn into actions. Edit actions in Today to add completion notes or blockers. Select a meeting in Progress, check the actions and questions you want to discuss and prepare the next agenda. The editable draft creates a new meeting only when saved.

Click **Find tools or records** or press `/` while a workbench button has focus. Search for “Compare” or “Progress review” to jump to a page. Search for “Reading notes” or “Submission” and choose a record to open its editor at the right section. An empty search shows shortcuts and recent records. Use the arrow keys and Enter to open a result, or Escape to go back.

Filter Today by overdue, due today, blocked or unscheduled. Expand lists longer than six items and add a completion note after checking off an action. In Progress, select individual items or whole groups, preview the agenda and adjust the selection before creating the next meeting.

Tools supports search by feature and previous name. Use Actions for research, Quick list for local reminders and Errands for personal tasks. Archived and trashed records load on demand. The active editor section and unsaved changes survive a trip to the detail view within the same drawer.

### Reading standards

In **Literature → Standards**, choose **Add standard** and enter the title, organization, number and version. Saving locks the organization, number, release and version. Enter a check date after reviewing the source, or choose **Checked today**. **New version** creates a separate record. Clause notes, change requests (CRs) and the check date stay with the previous version.

Use **Clauses** to link a section to a project requirement, deliverable, research plan or run. Search the card by clause, design or CR. Click a result to open the matching entry or press Enter to open the first match. Use the home search to find versions by number. Directory links open external sites. Version checks are manual.

Upgrading or importing an older reading group adds the Standards tab in place. If you have v0.8.1, install from the current source to try this feature. The online demo shows a static summary under Daily Research. Editing requires DSH.

### Tool groups

Open **Tools → Groups** on Research home, or open the library from the bottom + menu on an original layout and select **Groups**. Pick a tab such as Pomodoro or Quick list to add the group at that tab. Home search shows whether each result will add, combine or open a group. Added groups appear in the top navigation.

| Category | Groups |
|---|---|
| Utilities | Focus, Calendar, Daily tools |
| Campus & personal | Personal |
| Data & code | Usage, Sessions, System, Repository, Inspector |
| Content & effects | Content, Effects |

Upgrading leaves existing layouts intact. **Combine** keeps saved lists, settings and data from standalone cards on this board and adds missing members. If a type appears twice, a separate group is created and the originals stay put. Flip groups remain separate. **Split** turns every member into an individual card and arranges them on the board. Select **Cards** to add or drag individual widgets and browse the market.

### Original layouts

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
- Chat reads require a record type, IDs or a search term. Literature links include only the site and path. Check your selection before sharing titles, summaries or notes with a chat.
- Protect backups because they include material paths. Calendar exports hide titles containing recognized paths or URLs. Milestones and coursework now use stable identifiers. Check for duplicate events the first time you import over an older calendar.
- `scripts/privacy-check.mjs` scans text and release archives. Review screenshots manually.

## License and credits

MIT. Derivative of [Nwflower/dsh-widget-board](https://github.com/Nwflower/dsh-widget-board) (MIT, Copyright (c) 2026 Nwflower), independently maintained by Study0915 and not affiliated with upstream. See [LICENSE](LICENSE) and [THIRD_PARTY.md](THIRD_PARTY.md) for full notices.
