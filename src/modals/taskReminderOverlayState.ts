import type { Reminder } from "../types";

export type ReminderOverlay = NonNullable<Reminder["alert"]>;
export const COMPANION_REMINDER_OVERLAY_FIELD = "companion_reminder_overlay";

const overlayFields = [
	"style",
	"note",
	"image",
	"video",
	"audio",
	"audioLoop",
	"audioUntil",
	"allowOverlay",
] as const;

export function readReminderOverlay(value: unknown): ReminderOverlay | undefined {
	if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
	const raw = value as Record<string, unknown>;
	return {
		...raw,
		style: typeof raw.style === "string" ? raw.style : "fullscreen",
		note: typeof raw.note === "string" ? raw.note : undefined,
		image: typeof raw.image === "string" ? raw.image : undefined,
		video: typeof raw.video === "string" ? raw.video : undefined,
		audio: typeof raw.audio === "string" ? raw.audio : undefined,
		audioLoop: typeof raw.audioLoop === "boolean" ? raw.audioLoop : true,
		audioUntil: typeof raw.audioUntil === "string" ? raw.audioUntil : "dismiss",
		allowOverlay: typeof raw.allowOverlay === "boolean" ? raw.allowOverlay : false,
	};
}

export function initialReminderOverlay(reminders: Reminder[], saved: unknown): ReminderOverlay {
	return (
		readReminderOverlay(saved) ??
		readReminderOverlay(reminders.find((reminder) => reminder.alert)?.alert) ?? {
			style: "fullscreen",
			audioLoop: true,
			audioUntil: "dismiss",
			allowOverlay: false,
		}
	);
}

/** Shared edits change only the selected fields, retaining reminder-specific overrides. */
export function applySharedReminderOverlay(
	reminders: Reminder[],
	previous: ReminderOverlay,
	next: ReminderOverlay
): Reminder[] {
	const changes: Record<string, unknown> = {};
	for (const field of overlayFields) {
		if (next[field] !== previous[field]) changes[field] = next[field];
	}
	if (Object.keys(changes).length === 0) return reminders;
	return reminders.map((reminder) => ({
		...reminder,
		alert: { ...initialReminderOverlay([reminder], undefined), ...changes },
	}));
}
