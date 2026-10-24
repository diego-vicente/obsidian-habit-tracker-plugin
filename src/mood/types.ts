/**
 * A single mood check-in entry. Multiple entries can exist per day.
 * The date is derived from the daily note filename; only the time is stored.
 */
export interface MoodEntry {
	/** Time of day when the check-in was recorded, as "HH:MM:SS" */
	time: string;
	/** Pleasantness / valence: 1 (very unpleasant) to 7 (very pleasant). 0 = unfilled. */
	pleasantness: number;
	/** Energy / arousal: 1 (very low) to 7 (very high). 0 = unfilled. */
	energy: number;
	/** Anxiety level: 1 (calm) to 7 (very anxious). 0 = unfilled. */
	anxiety: number;
	/** Freeform context tags (e.g. "social", "exercise", "nature") */
	tags: string[];
	/** Optional short gratitude capture */
	good_thing: string;
}

/** The dimension keys that have numeric 1-7 values */
export type MoodDimensionKey = "pleasantness" | "energy" | "anxiety";

/** Identifier for the mood tracker code block language */
export const MOOD_CODE_BLOCK_LANGUAGE = "dvicente-mood-tracker";

/** Minimum value on the mood scale (unfilled state) */
export const MOOD_UNFILLED = 0;

/** Minimum selectable value on the mood scale */
export const MOOD_SCALE_MIN = 1;

/** Maximum selectable value on the mood scale */
export const MOOD_SCALE_MAX = 7;

/**
 * Configuration for a single mood dimension displayed in the check-in UI.
 */
export interface MoodDimensionConfig {
	key: MoodDimensionKey;
	label: string;
	lowEmoji: string;
	highEmoji: string;
}

/** Ordered list of dimensions shown in the check-in UI */
export const MOOD_DIMENSIONS: MoodDimensionConfig[] = [
	{ key: "pleasantness", label: "Pleasantness", lowEmoji: "😔", highEmoji: "😊" },
	{ key: "energy",       label: "Energy",       lowEmoji: "😴", highEmoji: "⚡" },
	{ key: "anxiety",      label: "Anxiety",      lowEmoji: "😌", highEmoji: "😰" },
];

/**
 * RULER Mood Meter quadrant, derived from pleasantness × energy.
 */
export type MoodQuadrant = "red" | "yellow" | "green" | "blue";

/** Threshold / neutral midpoint: values at or above this are considered "high" (midpoint of 1-7 scale) */
export const HIGH_THRESHOLD = 4;

/**
 * Derive the RULER quadrant from pleasantness and energy values.
 * Returns null if either dimension is unfilled (0).
 */
export function getMoodQuadrant(pleasantness: number, energy: number): MoodQuadrant | null {
	if (pleasantness === MOOD_UNFILLED || energy === MOOD_UNFILLED) return null;

	const isPleasant = pleasantness >= HIGH_THRESHOLD;
	const isHighEnergy = energy >= HIGH_THRESHOLD;

	if (isHighEnergy && isPleasant) return "yellow";
	if (isHighEnergy && !isPleasant) return "red";
	if (!isHighEnergy && isPleasant) return "green";
	return "blue";
}

/** Human-readable labels for each quadrant */
export const QUADRANT_LABELS: Record<MoodQuadrant, string> = {
	red: "High energy, unpleasant",
	yellow: "High energy, pleasant",
	green: "Low energy, pleasant",
	blue: "Low energy, unpleasant",
};

/**
 * Compute the average of a dimension across multiple entries.
 * Only counts entries where the dimension is filled (non-zero).
 * Returns 0 if no entries have a value for this dimension.
 */
export function averageDimension(entries: MoodEntry[], key: MoodDimensionKey): number {
	const filled = entries.filter(e => e[key] !== MOOD_UNFILLED);
	if (filled.length === 0) return MOOD_UNFILLED;
	const sum = filled.reduce((acc, e) => acc + e[key], 0);
	return Math.round(sum / filled.length);
}
