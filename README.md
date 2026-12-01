# Habit Tracker

Track daily habits and mood check-ins in [Obsidian](https://obsidian.md) daily notes, with inline code blocks and GitHub-style history graphs.

Status: in use in the author's vault. Not published in the Obsidian community plugin list.

## What it does

- **Habits as notes.** Every note with `type: "[[Habit]]"` in its frontmatter is a habit, with a start date, an optional end date, a daily target and a unit.
- **Daily tracker.** A `dvicente-habit-tracker` block in a daily note shows a card for each habit that is active on that date. Boolean habits get a checkbox; valued habits get +/- buttons, and on desktop you can also drag a card sideways to change its value. Values are written back as JSON into the block.
- **Sections.** Habits are grouped by their `section`, with collapsible headers. A pencil button on each header opens an editor to reorder habits and set card widths, saved to frontmatter.
- **Heatmaps.** A toggle switches the daily block to a contribution graph per habit, built from all daily notes. Select a cell to open that day's note. The same block placed in a habit note shows that habit's heatmap; placed in a section note, it shows the heatmaps of that section's habits.
- **Mood tracker.** A `dvicente-mood-tracker` block records one or more check-ins per day: pleasantness, energy and anxiety on a 1-7 scale, plus context tags. It shows the day's averages and the RULER mood meter zone, and a year-in-pixels view colored by zone.

## Installation

Build from source:

```bash
npm ci && npm run build
```

Copy `main.js`, `manifest.json` and `styles.css` to `<vault>/.obsidian/plugins/dvicente-habit-tracker/`, then enable **Habit Tracker** in **Settings → Community plugins**.

## Settings

| Setting | Default | What it does |
|---|---|---|
| Daily notes folder | `Personal/Journal` | Folder scanned for daily notes (`YYYY-MM-DD.md`) to build heatmaps and the year-in-pixels view. |
| Common tags | `social, exercise, nature, work, rest, creative` | Comma-separated tags shown as toggle pills in the mood check-in. |

## Usage

### Habit notes

```yaml
type: "[[Habit]]"
section: "[[Self-improvement]]"  # optional, defaults to "Other"
start_date: 2026-03-02           # inclusive
end_date: 2026-12-31             # optional, inclusive
target: 10                       # defaults to 1
unit: "page/pages"               # "singular/plural"; omit for a checkbox habit
span: half                       # optional card width: 1, half, 2 or full
span_mobile: full                # optional width override on mobile
```

A section note can set `order` (a list of habit names) and `habit_section_sorting` (a number; lower sorts first).

### Habit block

Add an empty block to a daily note named `YYYY-MM-DD.md`; the plugin fills it in as you track:

````markdown
```dvicente-habit-tracker
{
  "date": "2026-03-03",
  "entries": [
    { "habit": "Read", "value": 5, "completed": false }
  ]
}
```
````

### Mood block

````markdown
```dvicente-mood-tracker
[
  {
    "time": "09:15:00",
    "pleasantness": 5,
    "energy": 3,
    "anxiety": 2,
    "tags": ["rest"],
    "good_thing": ""
  }
]
```
````

Select **+** to add a check-in. A value of `0` means not set.

See [PLUGIN.md](PLUGIN.md) for the full habit data model, views, architecture and known issues.

## Development

```bash
npm ci
npm run dev    # watch build
npm run build  # type-check and production build
npm run lint
```

## License

[0-BSD](LICENSE).
