import { App, PluginSettingTab, Setting } from "obsidian";
import type HabitTrackerPlugin from "./main";

export interface HabitTrackerSettings {
	/** Folder path where daily notes are stored (relative to vault root) */
	dailyNotesFolder: string;
	/** Common tags shown as toggle pills in the mood tracker check-in */
	moodCommonTags: string[];
}

const DEFAULT_DAILY_NOTES_FOLDER = "Personal/Journal";
const DEFAULT_MOOD_COMMON_TAGS = ["social", "exercise", "nature", "work", "rest", "creative"];

export const DEFAULT_SETTINGS: HabitTrackerSettings = {
	dailyNotesFolder: DEFAULT_DAILY_NOTES_FOLDER,
	moodCommonTags: DEFAULT_MOOD_COMMON_TAGS,
};

export class HabitTrackerSettingTab extends PluginSettingTab {
	plugin: HabitTrackerPlugin;

	constructor(app: App, plugin: HabitTrackerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		containerEl.createEl("h2", { text: "Habit Tracker settings" });

		new Setting(containerEl)
			.setName("Daily notes folder")
			.setDesc("The folder path where your daily notes are stored (e.g. \"Personal/Journal\").")
			.addText(text =>
				text
					.setPlaceholder(DEFAULT_DAILY_NOTES_FOLDER)
					.setValue(this.plugin.settings.dailyNotesFolder)
					.onChange(async (value) => {
						this.plugin.settings.dailyNotesFolder = value;
						await this.plugin.saveSettings();
					})
			);

		containerEl.createEl("h2", { text: "Mood Tracker settings" });

		new Setting(containerEl)
			.setName("Common tags")
			.setDesc("Comma-separated list of tags shown as quick-toggle pills in the mood check-in.")
			.addText(text =>
				text
					.setPlaceholder(DEFAULT_MOOD_COMMON_TAGS.join(", "))
					.setValue(this.plugin.settings.moodCommonTags.join(", "))
					.onChange(async (value) => {
						this.plugin.settings.moodCommonTags = value
							.split(",")
							.map(t => t.trim().toLowerCase())
							.filter(t => t.length > 0);
						await this.plugin.saveSettings();
					})
			);
	}
}
