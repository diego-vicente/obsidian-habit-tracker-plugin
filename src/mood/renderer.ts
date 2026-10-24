import { App, Platform, TFile, setIcon } from "obsidian";
import type { MoodEntry } from "./types";
import {
	MOOD_DIMENSIONS,
	MOOD_UNFILLED,
	getMoodQuadrant,
	QUADRANT_LABELS,
	averageDimension,
} from "./types";
import type { HabitTrackerSettings } from "../settings";
import { createEmptyEntry } from "./parser";
import { scanMoodHistory } from "./history";
import { renderYearInPixels } from "./year-in-pixels";
import { MoodCheckinModal } from "./modal";

type MoodViewMode = "checkin" | "pixels";

/**
 * Render the mood tracker UI inside a code block container.
 * @param entries - Array of mood check-in entries for this day
 * @param date - ISO date string from the daily note filename (used for pixels view)
 */
export function renderMoodTracker(
	entries: MoodEntry[],
	el: HTMLElement,
	date: string,
	app: App,
	file: TFile | null,
	settings: HabitTrackerSettings,
): void {
	el.empty();
	el.addClass("mood-tracker");
	if (Platform.isMobile) el.addClass("is-mobile");

	let currentMode: MoodViewMode = "checkin";
	const contentArea = el.createDiv({ cls: "mood-tracker-content" });

	// Footer with quadrant label + view toggle
	const footer = el.createDiv({ cls: "mood-tracker-footer" });
	const quadrantSlot = footer.createDiv({ cls: "mood-tracker-quadrant-label" });
	const toolbar = footer.createDiv({ cls: "mood-tracker-toolbar" });

	const checkinBtn = toolbar.createEl("button", {
		cls: "mood-tracker-view-btn active",
		attr: { "aria-label": "Check-in view" },
	});
	setIcon(checkinBtn.createSpan(), "heart");

	const pixelsBtn = toolbar.createEl("button", {
		cls: "mood-tracker-view-btn",
		attr: { "aria-label": "Year in pixels" },
	});
	setIcon(pixelsBtn.createSpan(), "calendar-range");

	const renderContent = () => {
		contentArea.empty();
		quadrantSlot.empty();
		if (currentMode === "checkin") {
			renderPillGrid(contentArea, entries, app, file, settings);
		} else {
			renderPixelsView(contentArea, date, app, settings);
		}
		renderQuadrantLabel(quadrantSlot, entries);
	};

	checkinBtn.addEventListener("click", () => {
		if (currentMode === "checkin") return;
		currentMode = "checkin";
		checkinBtn.addClass("active");
		pixelsBtn.removeClass("active");
		renderContent();
	});

	pixelsBtn.addEventListener("click", () => {
		if (currentMode === "pixels") return;
		currentMode = "pixels";
		pixelsBtn.addClass("active");
		checkinBtn.removeClass("active");
		renderContent();
	});

	renderContent();
}

// ============================================================
// Pill grid: 3 pills (showing averages) + "+" button
// ============================================================

function renderPillGrid(
	container: HTMLElement,
	entries: MoodEntry[],
	app: App,
	file: TFile | null,
	settings: HabitTrackerSettings,
): void {
	const avgPleasantness = averageDimension(entries, "pleasantness");
	const avgEnergy = averageDimension(entries, "energy");
	const quadrant = getMoodQuadrant(avgPleasantness, avgEnergy);

	const grid = container.createDiv({ cls: "mood-tracker-pill-grid" });

	for (const dim of MOOD_DIMENSIONS) {
		const avg = averageDimension(entries, dim.key);
		const pill = grid.createDiv({ cls: "mood-tracker-pill" });

		if (quadrant) pill.dataset["quadrant"] = quadrant;

		pill.createEl("span", { text: dim.label, cls: "mood-tracker-pill-label" });

		if (avg === MOOD_UNFILLED) {
			pill.createEl("span", { text: "\u2014", cls: "mood-tracker-pill-value unfilled" });
		} else {
			pill.createEl("span", { text: String(avg), cls: "mood-tracker-pill-value" });
		}
	}

	// "+" button: always creates a new entry
	const addBtn = grid.createEl("button", {
		cls: "mood-tracker-pill-add",
		attr: { "aria-label": "New mood check-in" },
	});
	setIcon(addBtn, "plus");

	addBtn.addEventListener("click", (e) => {
		e.stopPropagation();
		// Create a new entry and open the modal. The modal persists on first edit,
		// so we don't write an empty entry to disk (which would trigger a re-render).
		const newEntry = createEmptyEntry();
		const newEntries = [...entries, newEntry];
		const newIndex = newEntries.length - 1;
		new MoodCheckinModal(app, newEntries, newIndex, file, settings).open();
	});
}

// ============================================================
// Pixels view (year-in-pixels)
// ============================================================

function renderPixelsView(
	container: HTMLElement,
	currentDate: string,
	app: App,
	settings: HabitTrackerSettings,
): void {
	const wrapper = container.createDiv({ cls: "mood-tracker-pixels-view" });
	wrapper.createEl("p", { text: "Loading history\u2026", cls: "mood-tracker-loading" });

	scanMoodHistory(app, settings.dailyNotesFolder).then((allData) => {
		wrapper.empty();
		renderYearInPixels(wrapper, allData, currentDate, app, settings);
	});
}

// ============================================================
// Quadrant label (based on averages)
// ============================================================

function renderQuadrantLabel(container: HTMLElement, entries: MoodEntry[]): void {
	const avgP = averageDimension(entries, "pleasantness");
	const avgE = averageDimension(entries, "energy");
	const quadrant = getMoodQuadrant(avgP, avgE);
	if (!quadrant) return;

	const dot = container.createEl("span", { cls: "mood-tracker-quadrant-dot" });
	dot.dataset["quadrant"] = quadrant;

	const countText = entries.length > 1 ? ` (${entries.length} entries)` : "";
	container.createEl("span", {
		text: ` ${capitalize(quadrant)} zone \u2014 ${QUADRANT_LABELS[quadrant]}${countText}`,
	});
}

function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}
