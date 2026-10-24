import type { MoodEntry } from "./types";
import { MOOD_SCALE_MIN, MOOD_SCALE_MAX, MOOD_UNFILLED } from "./types";

const TIME_PATTERN = /^\d{2}:\d{2}:\d{2}$/;

/**
 * Parse the raw content of a dvicente-mood-tracker code block.
 * The block contains a JSON array of MoodEntry objects.
 * Returns an empty array if the content is empty or invalid.
 */
export function parseMoodEntries(raw: string): MoodEntry[] {
	const trimmed = raw.trim();
	if (trimmed.length === 0) return [];

	try {
		const parsed: unknown = JSON.parse(trimmed);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter(isValidMoodEntry);
	} catch {
		return [];
	}
}

/**
 * Serialize mood entries back to JSON for storage in the code block.
 */
export function serializeMoodEntries(entries: MoodEntry[]): string {
	return JSON.stringify(entries, null, 2);
}

/**
 * Create a new empty MoodEntry with the current time.
 */
export function createEmptyEntry(): MoodEntry {
	return {
		time: formatTime(new Date()),
		pleasantness: MOOD_UNFILLED,
		energy: MOOD_UNFILLED,
		anxiety: MOOD_UNFILLED,
		tags: [],
		good_thing: "",
	};
}

// -- Validation helpers --

function formatTime(date: Date): string {
	const h = String(date.getHours()).padStart(2, "0");
	const m = String(date.getMinutes()).padStart(2, "0");
	const s = String(date.getSeconds()).padStart(2, "0");
	return `${h}:${m}:${s}`;
}

function isValidMoodEntry(value: unknown): value is MoodEntry {
	if (typeof value !== "object" || value === null) return false;

	const obj = value as Record<string, unknown>;
	if (typeof obj["time"] !== "string" || !TIME_PATTERN.test(obj["time"])) return false;

	if (!isValidDimension(obj["pleasantness"])) return false;
	if (!isValidDimension(obj["energy"])) return false;
	if (!isValidDimension(obj["anxiety"])) return false;

	if (!Array.isArray(obj["tags"])) return false;
	if (!(obj["tags"] as unknown[]).every(t => typeof t === "string")) return false;

	if (typeof obj["good_thing"] !== "string") return false;

	return true;
}

function isValidDimension(value: unknown): boolean {
	if (typeof value !== "number") return false;
	return value === MOOD_UNFILLED || (value >= MOOD_SCALE_MIN && value <= MOOD_SCALE_MAX);
}
