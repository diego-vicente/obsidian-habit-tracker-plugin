import { App } from "obsidian";
import type { MoodEntry } from "./types";
import { getMoodQuadrant, MOOD_UNFILLED, averageDimension } from "./types";
import type { HabitTrackerSettings } from "../settings";
import { generatePixelDateRange, toISODate } from "./history";

const DAYS_PER_WEEK = 7;

/** Cell size (12px) + gap (2px) = pixels per grid column */
const CELL_SIZE_WITH_GAP = 14;
/** Fallback width when container measurement is unavailable */
const FALLBACK_PIXEL_WIDTH = 700;

/**
 * Render a year-in-pixels grid colored by RULER mood quadrant.
 * Each cell represents one day, colored based on the average
 * pleasantness × energy across all entries for that day.
 */
export function renderYearInPixels(
	container: HTMLElement,
	allData: Map<string, MoodEntry[]>,
	currentDate: string,
	app: App,
	settings: HabitTrackerSettings,
): void {
	const containerWidth = container.clientWidth || FALLBACK_PIXEL_WIDTH;
	const maxColumns = Math.floor(containerWidth / CELL_SIZE_WITH_GAP);
	const dates = generatePixelDateRange(currentDate, maxColumns);
	const today = toISODate(new Date());

	const grid = container.createDiv({ cls: "mood-tracker-pixels-grid" });
	const totalColumns = Math.ceil(dates.length / DAYS_PER_WEEK);
	grid.style.setProperty("--pixel-columns", String(totalColumns));

	for (const date of dates) {
		const isFuture = date > today;

		if (isFuture) {
			grid.createDiv({ cls: "mood-tracker-pixel future" });
			continue;
		}

		const entries = allData.get(date);
		let cls = "mood-tracker-pixel";

		if (!entries || entries.length === 0) {
			cls += " no-data";
		} else {
			const avgP = averageDimension(entries, "pleasantness");
			const avgE = averageDimension(entries, "energy");
			const quadrant = getMoodQuadrant(avgP, avgE);
			if (quadrant) {
				cls += ` ${quadrant}`;
			} else {
				cls += " no-data";
			}
		}

		const cell = grid.createDiv({ cls });

		// Tooltip
		const formattedDate = formatShortDate(date);
		let tooltip: string;
		if (!entries || entries.length === 0) {
			tooltip = `${formattedDate}: no data`;
		} else {
			const avgP = averageDimension(entries, "pleasantness");
			const avgE = averageDimension(entries, "energy");
			const avgA = averageDimension(entries, "anxiety");
			const parts = [formattedDate];
			if (avgP !== MOOD_UNFILLED) parts.push(`P:${avgP}`);
			if (avgE !== MOOD_UNFILLED) parts.push(`E:${avgE}`);
			if (avgA !== MOOD_UNFILLED) parts.push(`A:${avgA}`);
			if (entries.length > 1) parts.push(`(${entries.length} entries)`);
			tooltip = parts.join(" · ");
		}
		cell.setAttribute("aria-label", tooltip);
		cell.setAttribute("title", tooltip);

		// Click to open the daily note
		cell.addClass("clickable");
		cell.addEventListener("click", () => {
			const dailyNotePath = `${settings.dailyNotesFolder}/${date}`;
			app.workspace.openLinkText(dailyNotePath, "");
		});
	}
}

function formatShortDate(dateStr: string): string {
	try {
		const date = new Date(dateStr + "T00:00:00");
		return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
	} catch {
		return dateStr;
	}
}
