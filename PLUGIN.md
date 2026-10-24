# Habit Tracker Plugin (`dvicente-habit-tracker`)

Comprehensive documentation of how the plugin works, its data model, vault conventions, and architecture.

## Overview

An Obsidian plugin that tracks daily habits. Habits are defined as individual vault notes with `type: "[[Habit]]"` in their frontmatter. Tracking data is stored as JSON inside fenced code blocks (` ```dvicente-habit-tracker `) in daily notes. The plugin renders interactive UIs for daily input and historical visualization.

## Vault conventions

- **Vault location**: `/Users/dvicente/Projects/Personal/Digital Garden/`
- **Daily notes folder**: `Personal/Journal/` (configurable in plugin settings)
- **Daily note naming**: `YYYY-MM-DD.md`
- **Frontmatter format**: Uses Obsidian's wiki-link syntax for entity types (e.g. `type: "[[Habit]]"`)
- **Vault editing rules**: Documented in `Using my Obsidian Vault via LLMs.md` -- always ask permission to edit existing notes, tag AI-created notes with `ai-generated`, use existing tags only.

## Data model

### Habit notes

Each habit is a separate vault note with the following frontmatter (snake_case):

```yaml
type: "[[Habit]]"
section: "[[Self-improvement]]"   # Plain string or wiki-link to a section note
start_date: 2026-03-02            # YYYY-MM-DD, inclusive
end_date: 2026-12-31              # Optional, inclusive; omit for ongoing habits
target: 10                        # Daily target value (1 for boolean habits)
unit: "page/pages"                # "singular/plural" format; omit for boolean habits
span: half                        # Optional: 1 (default), "half", 2, or "full"
span_mobile: full                 # Optional: mobile override; same values as span
```

**Boolean habits**: Habits with `target: 1` and no `unit` are treated as checkboxes (done/not done).

**Span values** control card width in the compact view's 6-column grid:

| Frontmatter value | Logical meaning | Grid columns (of 6) |
|---|---|---|
| `1` or omitted | ~1/3 row | 2 |
| `half` | 1/2 row | 3 |
| `2` | ~2/3 row | 4 |
| `full` | Entire row | 6 (1/-1) |

On mobile (`Platform.isMobile`), `span_mobile` is used if set; otherwise falls back to `span`.

### Section notes

Habits are grouped by `section`. Section notes (e.g. `Self-improvement.md`, `Home.md`) can have:

```yaml
order:
  - Journaling
  - Read
  - Meditate
habit_section_sorting: 10
```

- **`order`**: List of habit names defining display order within the section. Habits not in the list appear after those that are.
- **`habit_section_sorting`**: Numeric value controlling the display order of sections. Sections are sorted in ascending order. Sections without this attribute sort to the end. Use gaps (10, 20, 30...) to make insertion easy.

Current section assignments:

| Section | `habit_section_sorting` |
|---|---|
| Self-improvement | 10 |
| Training | 20 |
| Home | 30 |
| Work | 40 |
| Budgeting | 50 |

### Daily note code block

Tracking data is stored as a JSON code block in each daily note:

````markdown
```dvicente-habit-tracker
{
  "date": "2026-03-03",
  "entries": [
    { "habit": "Read", "value": 5, "completed": false },
    { "habit": "Meditate", "value": 10, "completed": true },
    { "habit": "Wash the Dishes", "value": 1, "completed": true }
  ]
}
```
````

An empty block (`{}`) renders all active habits with zero values, ready for input. The `date` field is derived from the filename if not present in the JSON.

## Views

### Compact view (default)

A card grid using a 6-column CSS grid layout.

- **Cards** show the habit name (as a clickable link to the habit note), progress label, and inline controls:
  - **Boolean habits**: Checkbox
  - **Valued habits**: Stacked +/- buttons (+ on top, - on bottom), styled with muted border color (`--checkbox-border-color`)
- **Progress fill**: Cards have a left-to-right gradient fill showing completion percentage, using `--interactive-accent` at low opacity
- **Drag to adjust**: Horizontal drag on valued habit cards adjusts the value (desktop)
- **Click info area**: Opens a detail modal for editing
- **Sections**: When multiple sections exist, each gets a collapsible header (H4 styling) with:
  - Fold/unfold toggle (triangle icon)
  - Section title (supports wiki-link rendering)
  - Pencil edit button (hover-only) to open the section editor modal
  - Collapsed state shows a progress summary bar

### Heatmap view (calendar)

A GitHub-style contribution graph per habit, showing historical data.

- **Layout**: Same section grouping and collapsible headers as compact view
- **Grid**: 7 rows (Mon-Sun) x N columns (weeks), column count computed from actual container width
- **Cell colors**: 10 accent color levels via `color-mix()`, plus `no-note` (grey) and `empty` (border grey) states
- **Future dates**: Invisible (transparent placeholder cells to maintain grid alignment)
- **Tooltips**: Each cell shows date and progress on hover
- **Clickable cells**: Click opens the corresponding daily note
- **Data source**: Scans all daily notes async via `app.vault.cachedRead()`

### Footer

Below both views, a footer row shows:
- **Left**: Habit completion counter (e.g. "3/16 habits completed")
- **Right**: View toggle buttons (grid icon for compact, calendar icon for heatmap)

A top spacer (20px) preserves room for Obsidian's "show source" button on the code block.

## Modals

### Habit detail modal (`modal.ts`)

Opened by clicking a card's info area. Shows:
- Habit name (clickable link to the note)
- Target description
- Full editing controls (number input for valued habits, checkbox for boolean)

### Section editor modal (`section-editor.ts`)

Opened via the pencil icon on section headers. Allows:
- **Reorder habits**: Up/down buttons
- **Set column span**: Dropdown per habit with options: 1 col, Half, 2 col, Full
- **Set mobile span**: Separate dropdown per habit; "---" means inherit from desktop
- **Save**: Writes `order` list to the section note's frontmatter, and `span`/`span_mobile` to each habit note's frontmatter (cleaning up legacy `full_width` property)

## Architecture

### Source files

| File | Responsibility |
|---|---|
| `src/main.ts` | Plugin lifecycle, registers code block processor |
| `src/types.ts` | TypeScript interfaces (`HabitMeta`, `HabitEntry`, `DailyHabitData`, `UnitLabel`), constants (`SPAN_*`, `GRID_COLUMNS`), utility functions (`parseUnit`, `formatUnit`, `spanToGridColumns`) |
| `src/settings.ts` | `HabitTrackerSettings` interface and settings tab (configurable `dailyNotesFolder`) |
| `src/habits.ts` | Habit discovery from vault `metadataCache`, section grouping with `habit_section_sorting` ordering, habit ordering within sections, date extraction from filenames |
| `src/parser.ts` | JSON parse/serialize for code block data, immutable entry updates (`findEntry`, `upsertEntry`) |
| `src/file-utils.ts` | `writeDataToFile()` -- replaces code block content in the source file |
| `src/renderer.ts` | Main rendering: compact card grid, heatmap view, view toggle, section headers with fold/edit, summary footer, drag-to-adjust |
| `src/history.ts` | `scanHistory()` reads all daily notes, `getHabitProgress()` computes per-habit per-day progress, `generateDateRange()` for heatmap grid, `toISODate()` helper |
| `src/modal.ts` | `HabitDetailModal` for editing a single habit's daily value |
| `src/section-editor.ts` | `SectionEditorModal` for reordering habits, setting span/span_mobile |
| `styles.css` | All CSS: 6-column card grid, heatmap (10 accent levels via `color-mix`), section headers, modals, editor, responsive layout |

### Key Obsidian API patterns

- **Icon rendering**: `setIcon(element.createSpan(), "icon-name")` -- Obsidian sanitizes `innerHTML` in code block processors, so `setIcon()` must target a child span, not the button directly.
- **File reading**: `app.vault.cachedRead()` for fast scanning (in-memory cache).
- **Frontmatter modification**: `app.fileManager.processFrontMatter()` for safe YAML manipulation.
- **Habit discovery**: `app.metadataCache.getFileCache(file)?.frontmatter` to read note metadata without parsing files.
- **Mobile detection**: `Platform.isMobile` from the `obsidian` module.
- **Code block re-rendering**: `registerMarkdownCodeBlockProcessor` re-renders when the file containing the code block is modified.

### Build & install workflow

```bash
npm run build
cp main.js manifest.json styles.css "/Users/dvicente/Projects/Personal/Digital Garden/.obsidian/plugins/dvicente-habit-tracker/"
```

Then reload Obsidian or toggle the plugin off/on.

## Styling guidelines

- **No green/success colors**: Use only `--interactive-accent` for emphasis
- **Habit names**: Not bold (normal weight)
- **Section headers**: H3 styling, support wiki-links
- **Pencil edit icon**: Only visible on hover (opacity transition)
- **+/- buttons**: Use `--checkbox-border-color` for border and text color (matching unchecked checkbox appearance), `all: unset` to strip Obsidian button defaults, transparent background
- **Heatmap cells**: 10 levels from `color-mix(in srgb, var(--interactive-accent) 10%, var(--background-primary))` to `var(--interactive-accent)`

## Known issues / future work

- **Section editor save doesn't trigger re-render** of the habit tracker code block in the current note. Tried `previewMode.rerender(true)` -- not confirmed working reliably.
- **Historical data caching**: `scanHistory()` rescans all daily notes on every heatmap render. Could benefit from a cache.
- **Month labels**: Heatmap could show month labels on top of the grid.
