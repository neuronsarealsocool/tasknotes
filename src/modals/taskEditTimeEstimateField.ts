import { Setting } from "obsidian";

export interface TaskEditTimeEstimateControl {
	days: HTMLInputElement;
	hours: HTMLInputElement;
	minutes: HTMLInputElement;
	setValue: (totalMinutes: number) => void;
}

let nextEstimateId = 0;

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
	const id = `tn-time-estimate-${Date.now()}-${++nextEstimateId}`;
	const addInput = (unit: string, name: string, maximum: number): HTMLInputElement => {
		const label = setting.controlEl.createEl("label", {
			cls: "tn-task-edit-time-estimate__unit",
		});
		label.createSpan({ text: name });
		const input = label.createEl("input", { type: "number" });
		input.min = "0";
		input.step = "1";
		input.inputMode = "numeric";
		input.setAttribute("list", `${id}-${unit}`);
		const choices = label.createEl("datalist", { attr: { id: `${id}-${unit}` } });
		for (let value = 0; value <= maximum; value++) {
			choices.createEl("option", { value: String(value) });
		}
		return input;
	};
	const days = addInput("days", options.translate("modals.taskEdit.timeEstimate.days"), 30);
	const hours = addInput("hours", options.translate("modals.taskEdit.timeEstimate.hours"), 23);
	const minutes = addInput(
		"minutes",
		options.translate("modals.taskEdit.timeEstimate.minutes"),
		59
	);
	let lastValue = 0;
	const setValue = (value: number) => {
		const total = Number.isSafeInteger(Math.trunc(value)) ? Math.max(0, Math.trunc(value)) : 0;
		lastValue = total;
		days.value = String(Math.floor(total / 1440));
		hours.value = String(Math.floor((total % 1440) / 60));
		minutes.value = String(total % 60);
	};
	setValue(options.value);
	const update = (normalize: boolean) => {
		const inputs = [days, hours, minutes];
		const values = inputs.map((input) => Number(input.value));
		const total = values[0] * 1440 + values[1] * 60 + values[2];
		if (
			inputs.some((input) => input.validity.badInput) ||
			values.some((value) => !Number.isSafeInteger(value) || value < 0) ||
			!Number.isSafeInteger(total)
		) {
			if (normalize) setValue(lastValue);
			return;
		}
		if (total !== lastValue) {
			lastValue = total;
			options.onChange(total);
		}
		if (normalize) setValue(total);
	};
	for (const input of [days, hours, minutes]) {
		input.addEventListener("input", () => update(false));
		input.addEventListener("change", () => update(true));
		input.addEventListener("blur", () => update(true));
	}
	return { days, hours, minutes, setValue };
}
