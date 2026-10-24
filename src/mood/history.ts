import { App } from "obsidian";
import type { MoodEntry } from "./types";
import { MOOD_CODE_BLOCK_LANGUAGE } from "./types";
import { parseMoodEntries } from "./parser";

/** Regex to match daily note filenames (YYYY-MM-DD.md) */
const DAILY_NOTE_PATTERN = /^(\d{4}-\d{2}-\d{2})\.md$/;

/** Regex to extract the mood code block content */
const MOOD_CODE_BLOCK_REGEX = new RegExp(
	"```" + MOOD_CODE_BLOCK_LANGUAGE + "\\s*\\n([\\s\\S]*?)\\n\\s*```",
);

/**
 * Scan all daily notes in the given folder and extract mood entries.
 * Returns a Map of ISO date string -> MoodEntry[] (all entries for that day).
 */
export async function scanMoodHistory(
	app: App,
	dailyNotesFolder: string,
): Promise<Map<string, MoodEntry[]>> {
	const allData = new Map<string, MoodEntry[]>();
	const files = app.vault.getMarkdownFiles();

	for (const file of files) {
		if (!file.path.startsWith(dailyNotesFolder)) continue;

		const dateMatch = file.name.match(DAILY_NOTE_PATTERN);
		if (!dateMatch) continue;

		const date = dateMatch[1];
		if (!date) continue;

		const content = await app.vault.cachedRead(file);
		const blockMatch = content.match(MOOD_CODE_BLOCK_REGEX);
		if (!blockMatch?.[1]) continue;

		const entries = parseMoodEntries(blockMatch[1]);
		if (entries.length > 0) {
			allData.set(date, entries);
		}
	}

	return allData;
}

/**
 * Generate an array of ISO date strings for a year-in-pixels grid,
 * aligned to start on a Monday so grid rows map to weekdays.
 */
export function generatePixelDateRange(endDate: string, maxColumns: number): string[] {
	const DAYS_PER_WEEK = 7;
	const end = new Date(endDate + "T00:00:00");

	// Align end to the last day of its week (Sunday)
	const endDayOfWeek = end.getDay(); // 0=Sun, 1=Mon, ...
	const SUNDAY = 0;
	const daysUntilSunday = endDayOfWeek === SUNDAY ? 0 : (DAYS_PER_WEEK - endDayOfWeek);
	end.setDate(end.getDate() + daysUntilSunday);

	const totalDays = maxColumns * DAYS_PER_WEEK;
	const start = new Date(end);
	start.setDate(end.getDate() - totalDays + 1);

	const dates: string[] = [];
	const cursor = new Date(start);
	while (cursor <= end) {
		dates.push(toISODate(cursor));
		cursor.setDate(cursor.getDate() + 1);
	}

	return dates;
}

export function toISODate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}
