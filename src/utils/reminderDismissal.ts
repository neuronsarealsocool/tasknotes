import type { TaskInfo } from "../types";

export const REMINDER_DISMISSED_THROUGH_FIELD = "companion_reminder_dismissed_through";

export function parseReminderDismissedThrough(value: unknown): number | undefined {
	if (typeof value !== "number" && typeof value !== "string") return undefined;
	const through = Number(value);
	return Number.isSafeInteger(through) && through > 0 ? through : undefined;
}

export function isReminderDismissed(task: TaskInfo, notifyAt: number): boolean {
	return task.reminderDismissedThrough !== undefined && notifyAt <= task.reminderDismissedThrough;
}

export function stampReminderDismissal(
	frontmatter: Record<string, unknown>,
	through: number
): number {
	const latest = Math.max(
		parseReminderDismissedThrough(frontmatter[REMINDER_DISMISSED_THROUGH_FIELD]) ?? 0,
		through
	);
	frontmatter[REMINDER_DISMISSED_THROUGH_FIELD] = latest;
	return latest;
}
