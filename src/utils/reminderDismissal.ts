import type { TaskInfo } from "../types";
import { App, TFile } from "obsidian";
import { processVaultFrontMatter } from "../core/VaultMutationService";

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

export async function writeReminderDismissal(
	app: App,
	path: string,
	notifyAt: number
): Promise<void> {
	const file = app.vault.getAbstractFileByPath(path);
	if (!(file instanceof TFile)) throw new Error(`Cannot find reminder task: ${path}`);
	const through = Math.max(Date.now(), notifyAt);
	await processVaultFrontMatter(app, file, (frontmatter) => {
		stampReminderDismissal(frontmatter, through);
	});
}
