import { App, Modal, Platform, TFile } from "obsidian";
import type { MoodEntry, MoodDimensionConfig, MoodQuadrant } from "./types";
import {
	MOOD_DIMENSIONS,
	MOOD_SCALE_MIN,
	MOOD_SCALE_MAX,
	MOOD_UNFILLED,
	HIGH_THRESHOLD,
	getMoodQuadrant,
	QUADRANT_LABELS,
} from "./types";
import type { HabitTrackerSettings } from "../settings";
import { writeMoodEntriesToFile } from "./file-utils";

/**
 * Modal for editing a single mood entry.
 * The caller provides the full entries array and the index of the entry being edited.
 */
export class MoodCheckinModal extends Modal {
	private entries: MoodEntry[];
	private index: number;
	private file: TFile | null;
	private settings: HabitTrackerSettings;

	constructor(
		app: App,
		entries: MoodEntry[],
		index: number,
		file: TFile | null,
		settings: HabitTrackerSettings,
	) {
		super(app);
		// Deep copy the entries so in-progress edits don't corrupt the source
		this.entries = entries.map(e => ({ ...e, tags: [...e.tags] }));
		this.index = index;
		this.file = file;
		this.settings = settings;
	}

	private get entry(): MoodEntry {
		return this.entries[this.index]!;
	}

	onOpen(): void {
		const { contentEl } = this;
		contentEl.empty();
		contentEl.addClass("mood-modal");
		if (Platform.isMobile) contentEl.addClass("is-mobile");
		this.renderModal();
	}

	onClose(): void {
		this.contentEl.empty();
	}

	private renderModal(): void {
		const { contentEl } = this;
		contentEl.empty();

		// Quadrant indicator
		const quadrantBar = contentEl.createDiv({ cls: "mood-modal-quadrant-bar" });
		this.renderQuadrantIndicator(quadrantBar);

		// Dimension inputs
		for (const dim of MOOD_DIMENSIONS) {
			if (Platform.isMobile) {
				this.renderSliderRow(contentEl, dim);
			} else {
				this.renderSegmentRow(contentEl, dim);
			}
		}

		// Tags
		this.renderTags(contentEl);
	}

	private renderQuadrantIndicator(container: HTMLElement): void {
		const quadrant = getMoodQuadrant(this.entry.pleasantness, this.entry.energy);
		if (!quadrant) {
			container.createEl("span", {
				text: "Set pleasantness and energy to see your mood zone",
				cls: "mood-modal-quadrant-hint",
			});
			return;
		}

		const dot = container.createEl("span", { cls: "mood-modal-quadrant-dot" });
		dot.dataset["quadrant"] = quadrant;
		container.createEl("span", {
			text: ` ${capitalize(quadrant)} zone \u2014 ${QUADRANT_LABELS[quadrant]}`,
			cls: "mood-modal-quadrant-text",
		});
	}

	// ---- Desktop: segment buttons ----

	private renderSegmentRow(container: HTMLElement, dim: MoodDimensionConfig): void {
		const currentValue = this.entry[dim.key];
		const quadrant = getMoodQuadrant(this.entry.pleasantness, this.entry.energy);
		const row = container.createDiv({ cls: "mood-modal-dimension-row" });

		row.createEl("span", { text: dim.label, cls: "mood-modal-dimension-label" });
		row.createEl("span", { text: dim.lowEmoji, cls: "mood-modal-emoji" });

		const segmentGroup = row.createDiv({ cls: "mood-modal-segment-group" });

		for (let i = MOOD_SCALE_MIN; i <= MOOD_SCALE_MAX; i++) {
			const isActive = i === currentValue;
			const btn = segmentGroup.createEl("button", {
				text: String(i),
				cls: `mood-modal-segment-btn${isActive ? " active" : ""}`,
				attr: { "aria-label": `${dim.label}: ${i}` },
			});

			if (isActive && quadrant) {
				btn.dataset["quadrant"] = quadrant;
			}

			btn.addEventListener("click", async (e) => {
				e.stopPropagation();
				const newValue = currentValue === i ? MOOD_UNFILLED : i;
				this.entries[this.index] = { ...this.entry, [dim.key]: newValue };
				await this.persist();
				this.renderModal();
			});
		}

		row.createEl("span", { text: dim.highEmoji, cls: "mood-modal-emoji" });
	}

	// ---- Mobile: sliders ----

	private renderSliderRow(container: HTMLElement, dim: MoodDimensionConfig): void {
		const currentValue = this.entry[dim.key];
		const quadrant = getMoodQuadrant(this.entry.pleasantness, this.entry.energy);
		const row = container.createDiv({ cls: "mood-modal-dimension-row" });

		row.createEl("span", { text: dim.label, cls: "mood-modal-dimension-label" });
		row.createEl("span", { text: dim.lowEmoji, cls: "mood-modal-emoji" });

		const sliderWrapper = row.createDiv({ cls: "mood-modal-slider-wrapper" });
		const slider = sliderWrapper.createEl("input", {
			type: "range",
			cls: "mood-modal-slider",
			attr: {
				min: String(MOOD_SCALE_MIN),
				max: String(MOOD_SCALE_MAX),
				step: "1",
				value: String(currentValue === MOOD_UNFILLED ? HIGH_THRESHOLD : currentValue),
			},
		});

		if (quadrant) {
			slider.dataset["quadrant"] = quadrant;
		}

		const valueLabel = row.createEl("span", {
			text: currentValue === MOOD_UNFILLED ? "\u2014" : String(currentValue),
			cls: "mood-modal-slider-value",
		});

		row.createEl("span", { text: dim.highEmoji, cls: "mood-modal-emoji" });

		slider.addEventListener("input", () => {
			const newValue = parseInt((slider as HTMLInputElement).value, 10);
			valueLabel.setText(String(newValue));
		});

		slider.addEventListener("change", async () => {
			const newValue = parseInt((slider as HTMLInputElement).value, 10);
			this.entries[this.index] = { ...this.entry, [dim.key]: newValue };
			await this.persist();
			this.renderModal();
		});
	}

	// ---- Tags ----

	private renderTags(container: HTMLElement): void {
		const section = container.createDiv({ cls: "mood-modal-tags-section" });
		section.createEl("span", { text: "Context", cls: "mood-modal-tags-label" });

		const tagsContainer = section.createDiv({ cls: "mood-modal-tags" });

		const commonTags = this.settings.moodCommonTags ?? [];
		const activeTags = new Set(this.entry.tags);

		const allTags = [...commonTags];
		for (const tag of this.entry.tags) {
			if (!commonTags.includes(tag)) allTags.push(tag);
		}

		for (const tag of allTags) {
			const isActive = activeTags.has(tag);
			const pill = tagsContainer.createEl("button", {
				text: tag,
				cls: `mood-modal-tag${isActive ? " active" : ""}`,
			});

			pill.addEventListener("click", async (e) => {
				e.stopPropagation();
				const newTags = isActive
					? this.entry.tags.filter(t => t !== tag)
					: [...this.entry.tags, tag];
				this.entries[this.index] = { ...this.entry, tags: newTags };
				await this.persist();
				this.renderModal();
			});
		}

		// "+" button for custom tag
		const addBtn = tagsContainer.createEl("button", {
			text: "+",
			cls: "mood-modal-tag mood-modal-tag-add",
			attr: { "aria-label": "Add custom tag" },
		});

		addBtn.addEventListener("click", (e) => {
			e.stopPropagation();
			addBtn.style.display = "none";
			const input = tagsContainer.createEl("input", {
				type: "text",
				cls: "mood-modal-tag-input",
				attr: { placeholder: "tag..." },
			});
			input.focus();

			const commitTag = async () => {
				const newTag = input.value.trim().toLowerCase();
				input.remove();
				addBtn.style.display = "";
				if (newTag && !this.entry.tags.includes(newTag)) {
					this.entries[this.index] = { ...this.entry, tags: [...this.entry.tags, newTag] };
					await this.persist();
					this.renderModal();
				}
			};

			input.addEventListener("keydown", (ke) => {
				if (ke.key === "Enter") { ke.preventDefault(); commitTag(); }
				else if (ke.key === "Escape") { input.remove(); addBtn.style.display = ""; }
			});
			input.addEventListener("blur", commitTag);
		});
	}

	private async persist(): Promise<void> {
		await writeMoodEntriesToFile(this.app, this.file, this.entries);
	}
}

function capitalize(s: string): string {
	return s.charAt(0).toUpperCase() + s.slice(1);
}
