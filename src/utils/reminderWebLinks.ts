export interface ReminderWebLink {
	start: number;
	end: number;
	url: string;
}

export function reminderWebLinks(text: string): ReminderWebLink[] {
	const pattern =
		/(?<![\w@/:.])(?:https?:\/\/[^\s<>"'`“”‘’]+|(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\\?\.)+[a-z]{2,63}(?::\d{1,5})?(?:[/?#][^\s<>"'`“”‘’]*)?)/gi;
	const links: ReminderWebLink[] = [];
	for (const match of text.matchAll(pattern)) {
		let address = match[0].replace(/[.,;:!?]+$/, "");
		for (const [close, open] of [
			[")", "("],
			["]", "["],
			["}", "{"],
		]) {
			while (
				address.endsWith(close) &&
				address.split(close).length > address.split(open).length
			) {
				address = address.slice(0, -1).replace(/[.,;:!?]+$/, "");
			}
		}
		const normalized = address.replace(/\\\./g, ".");
		const url = /^https?:\/\//i.test(normalized) ? normalized : `https://${normalized}`;
		try {
			const parsed = new URL(url);
			if (!parsed.hostname || parsed.username || parsed.password) continue;
			links.push({ start: match.index, end: match.index + address.length, url });
		} catch {
			// Keep malformed addresses as plain text.
		}
	}
	return links;
}

export function renderReminderWebLinks(
	container: HTMLElement,
	text: string,
	onOpen: (url: string) => void
): void {
	let offset = 0;
	for (const link of reminderWebLinks(text)) {
		container.append(document.createTextNode(text.slice(offset, link.start)));
		const anchor = container.createEl("a");
		anchor.textContent = text.slice(link.start, link.end);
		anchor.href = link.url;
		anchor.classList.add("external-link");
		anchor.target = "_blank";
		anchor.rel = "noopener noreferrer";
		anchor.addEventListener("click", (event) => {
			event.preventDefault();
			event.stopPropagation();
			onOpen(link.url);
		});
		offset = link.end;
	}
	container.append(document.createTextNode(text.slice(offset)));
}
