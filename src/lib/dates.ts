const full = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });

/** Formats a range of ISO dates (YYYY-MM-DD). The end may equal the start. */
export function formatDates(start: string, end: string): string {
	const from = new Date(`${start}T00:00:00Z`);
	return start === end ? full.format(from) : full.formatRange(from, new Date(`${end}T00:00:00Z`));
}

/** What to call an entry, and the date to show beside it unless that would repeat the name. */
export function nameEntry(entry: {
	title: string;
	dateLabel: string | null;
	startsOn: string;
	endsOn: string;
}): { title: string; dateText: string | null } {
	const dateText = entry.dateLabel || formatDates(entry.startsOn, entry.endsOn);
	return entry.title ? { title: entry.title, dateText } : { title: dateText, dateText: null };
}
