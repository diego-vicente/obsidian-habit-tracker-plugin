import { App, TFile } from "obsidian";
import { MOOD_CODE_BLOCK_LANGUAGE } from "./types";
import type { MoodEntry } from "./types";
import { serializeMoodEntries } from "./parser";
import { replaceCodeBlockContent } from "../file-utils";

/**
 * Write the full list of mood entries back to the code block in the source file.
 */
export async function writeMoodEntriesToFile(
	app: App,
	file: TFile | null,
	entries: MoodEntry[],
): Promise<void> {
	if (!file) return;

	const content = await app.vault.read(file);
	const updatedContent = replaceCodeBlockContent(
		content,
		serializeMoodEntries(entries),
		MOOD_CODE_BLOCK_LANGUAGE,
	);

	if (updatedContent !== null) {
		await app.vault.modify(file, updatedContent);
	}
}
