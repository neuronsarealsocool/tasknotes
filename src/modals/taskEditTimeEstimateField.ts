import { Setting } from "obsidian";

export interface TaskEditTimeEstimateControl {
	hours: HTMLSelectElement;
	minutes: HTMLSelectElement;
	setValue: (totalMinutes: number) => void;
}

export function createTaskEditTimeEstimateField(options: {
	container: HTMLElement;
	value: number;
	translate: (key: string) => string;
	onChange: (totalMinutes: number) => void;
}): TaskEditTimeEstimateControl {
	const setting = new Setting(options.container).setName(
		options.translate("modals.taskEdit.timeEstimate.label")
	);
	setting.settingEl.addClass("tn-task-edit-time-estimate");
	const addSelect = (name: string, maximum: number): HTMLSelectElement => {
		const label = setting.controlEl.createEl("label", {
			cls: "tn-task-edit-time-estimate__unit",
		});
		label.createSpan({ text: name });
		const select = label.createEl("select", { cls: "dropdown" });
		for (let value = 0; value <= maximum; value++) {
			select.createEl("option", { value: String(value), text: String(value) });
		}
		return select;
	};
	const hours = addSelect(options.translate("modals.taskEdit.timeEstimate.hours"), 99);
	const minutes = addSelect(options.translate("modals.taskEdit.timeEstimate.minutes"), 59);
	const setValue = (value: number) => {
		const total = Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
		const hourValue = String(Math.floor(total / 60));
		// Keep estimates longer than the normal dropdown range editable without truncating them.
		if (!Array.from(hours.options).some((option) => option.value === hourValue)) {
			hours.createEl("option", { value: hourValue, text: hourValue });
		}
		hours.value = hourValue;
		minutes.value = String(total % 60);
	};
	setValue(options.value);
	const onChange = () => options.onChange(Number(hours.value) * 60 + Number(minutes.value));
	hours.addEventListener("change", onChange);
	minutes.addEventListener("change", onChange);
	return { hours, minutes, setValue };
}
