/** Makes different ways of typing a tag the same, such as "Japan" and "#japan". */
export function normalizeTag(text: string): string {
	return text.normalize('NFC').replace(/^[\s#]+/, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Reads tags separated by commas, leaving out repeats. */
export function parseTags(text: string): string[] {
	return [...new Set(text.split(',').map(normalizeTag))].filter(Boolean).sort();
}
