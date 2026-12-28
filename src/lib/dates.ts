const full = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });

/** Formats a range of ISO dates (YYYY-MM-DD). The end may equal the start. */
export function formatDates(start: string, end: string): string {
	const from = new Date(`${start}T00:00:00Z`);
	return start === end ? full.format(from) : full.formatRange(from, new Date(`${end}T00:00:00Z`));
}
