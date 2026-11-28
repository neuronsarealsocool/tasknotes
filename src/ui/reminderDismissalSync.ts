import { App, TFile } from "obsidian";
import { processVaultFrontMatter } from "../core/VaultMutationService";
import { stampReminderDismissal } from "../utils/reminderDismissal";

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
