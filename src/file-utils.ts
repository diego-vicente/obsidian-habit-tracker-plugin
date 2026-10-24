import { App, TFile } from "obsidian";
import { CODE_BLOCK_LANGUAGE } from "./types";
import { serializeDailyHabitData } from "./parser";
import type { DailyHabitData } from "./types";

/**
 * Write updated habit data back to the code block in the source file.
 */
export async function writeDataToFile(
	app: App,
	file: TFile | null,
	data: DailyHabitData,
): Promise<void> {
	if (!file) return;

	const content = await app.vault.read(file);
	const updatedContent = replaceCodeBlockContent(content, serializeDailyHabitData(data));

	if (updatedContent !== null) {
		await app.vault.modify(file, updatedContent);
	}
}

/**
 * Replace the content of the first code block with the given language tag.
 * Returns the updated file content, or null if the block was not found.
 */
export function replaceCodeBlockContent(
	fileContent: string,
	newBlockContent: string,
	language: string = CODE_BLOCK_LANGUAGE,
): string | null {
	const openTag = "```" + language;
	const closeTag = "```";

	const startIndex = fileContent.indexOf(openTag);
	if (startIndex < 0) return null;

	const contentStart = startIndex + openTag.length;
	const endIndex = fileContent.indexOf(closeTag, contentStart);
	if (endIndex < 0) return null;

	return (
		fileContent.substring(0, contentStart) +
		"\n" +
		newBlockContent +
		"\n" +
		fileContent.substring(endIndex)
	);
}
