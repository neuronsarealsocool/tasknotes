import { App, Notice, Setting, SuggestModal, TFile } from "obsidian";
import type { ReminderOverlay } from "./taskReminderOverlayState";
import { createVaultBinaryFile } from "../core/VaultMutationService";
import { createTaskNotesLogger } from "../utils/tasknotesLogger";

type MediaKind = "video" | "audio";
const extensions: Record<MediaKind, Set<string>> = {
	video: new Set(["mp4", "webm", "mov", "m4v", "ogv", "mkv"]),
	audio: new Set(["mp3", "wav", "ogg", "m4a", "flac", "aac", "opus"]),
};
const logger = createTaskNotesLogger({ tag: "Modals/TaskReminderOverlay" });

class OverlayMediaPicker extends SuggestModal<TFile> {
	constructor(
		app: App,
		private files: TFile[],
		title: string,
		private choose: (file: TFile) => void
	) {
		super(app);
		this.setPlaceholder(title);
	}
	getSuggestions(query: string): TFile[] {
		return this.files
			.filter((file) => file.path.toLowerCase().includes(query.trim().toLowerCase()))
			.slice(0, 50);
	}
	renderSuggestion(file: TFile, element: HTMLElement): void {
		element.createDiv({ text: file.name });
		element.createEl("small", { text: file.path });
	}
	onChooseSuggestion(file: TFile): void {
		this.choose(file);
	}
}

export interface TaskReminderOverlayEditorOptions {
	app: App;
	container: HTMLElement;
	sourcePath: string;
	getOverlay: () => ReminderOverlay;
	onChange: (overlay: ReminderOverlay) => void;
	translate: (key: string) => string;
}

export class TaskReminderOverlayEditor {
	private readonly section: HTMLElement;
	private readonly labels: Record<string, string>;
	private closed = false;

	constructor(private options: TaskReminderOverlayEditorOptions) {
		this.labels = {
			title: options.translate("modals.taskEdit.reminderOverlay.title"),
			description: options.translate("modals.taskEdit.reminderOverlay.description"),
			note: options.translate("modals.taskEdit.reminderOverlay.note"),
			video: options.translate("modals.taskEdit.reminderOverlay.video"),
			audio: options.translate("modals.taskEdit.reminderOverlay.audio"),
			browse: options.translate("modals.taskEdit.reminderOverlay.browse"),
			import: options.translate("modals.taskEdit.reminderOverlay.import"),
			remove: options.translate("modals.taskEdit.reminderOverlay.remove"),
			loop: options.translate("modals.taskEdit.reminderOverlay.loop"),
			videoPicker: options.translate("modals.taskEdit.reminderOverlay.videoPicker"),
			audioPicker: options.translate("modals.taskEdit.reminderOverlay.audioPicker"),
			noFiles: options.translate("modals.taskEdit.reminderOverlay.noFiles"),
			importFailed: options.translate("modals.taskEdit.reminderOverlay.importFailed"),
			importing: options.translate("modals.taskEdit.reminderOverlay.importing"),
		};
		this.section = options.container.createDiv({ cls: "task-edit-reminder-overlay" });
		this.section.createEl("h3", { text: this.labels.title });
		this.section.createEl("p", {
			text: this.labels.description,
			cls: "task-edit-reminder-overlay__description",
		});
		new Setting(this.section).setName(this.labels.note).addTextArea((text) => {
			text.setValue(options.getOverlay().note ?? "").onChange((note) =>
				this.update({ note: note || undefined })
			);
			text.inputEl.rows = 3;
		});
		this.addMediaField("video");
		this.addMediaField("audio");
		new Setting(this.section).setName(this.labels.loop).addToggle((toggle) => {
			toggle.setValue(options.getOverlay().audioLoop !== false).onChange((audioLoop) => {
				this.update({ audioLoop, audioUntil: audioLoop ? "dismiss" : "end" });
			});
		});
	}

	destroy(): void {
		this.closed = true;
	}

	private update(changes: Partial<ReminderOverlay>): void {
		if (!this.closed) this.options.onChange({ ...this.options.getOverlay(), ...changes });
	}

	private addMediaField(kind: MediaKind): void {
		const { app } = this.options;
		let input: HTMLInputElement;
		const setting = new Setting(this.section).setName(this.labels[kind]);
		setting.settingEl.addClass("task-edit-reminder-overlay__media");
		const select = (path: string) => {
			if (this.closed) return;
			input.value = path;
			this.update({ [kind]: path || undefined });
		};
		setting.addText((text) => {
			input = text.inputEl;
			text.setValue(this.options.getOverlay()[kind] ?? "").onChange((path) =>
				this.update({ [kind]: path.trim() || undefined })
			);
			text.inputEl.setAttribute("aria-label", this.labels[kind]);
		});
		setting.addButton((button) =>
			button.setButtonText(this.labels.browse).onClick(() => {
				const files = app.vault
					.getFiles()
					.filter((file) => extensions[kind].has(file.extension.toLowerCase()))
					.sort((a, b) => a.path.localeCompare(b.path));
				if (!files.length) {
					new Notice(this.labels.noFiles);
					return;
				}
				new OverlayMediaPicker(app, files, this.labels[`${kind}Picker`], (file) =>
					select(file.path)
				).open();
			})
		);
		const picker = this.section.createEl("input", { type: "file" });
		picker.hidden = true;
		picker.accept = Array.from(extensions[kind])
			.map((extension) => `.${extension}`)
			.join(",");
		setting.addButton((button) => {
			button.setButtonText(this.labels.import).onClick(() => {
				picker.click();
			});
			picker.addEventListener("change", () => {
				const file = picker.files?.[0];
				if (!file) return;
				void (async () => {
					button.setDisabled(true).setButtonText(this.labels.importing);
					try {
						const path = await app.fileManager.getAvailablePathForAttachment(
							file.name,
							this.options.sourcePath
						);
						await createVaultBinaryFile(app, path, await file.arrayBuffer());
						select(path);
					} catch (error) {
						logger.warn("Could not import reminder media", {
							category: "persistence",
							operation: "import-reminder-media",
							error,
						});
						new Notice(this.labels.importFailed);
					} finally {
						picker.value = "";
						button.setDisabled(false).setButtonText(this.labels.import);
					}
				})();
			});
		});
		setting.addButton((button) =>
			button.setButtonText(this.labels.remove).onClick(() => select(""))
		);
	}
}
