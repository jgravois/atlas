/** Makes different ways of typing a tag the same, such as "Japan" and "#japan". */
export function normalizeTag(text: string): string {
	return text.normalize('NFC').replace(/^[\s#]+/, '').trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Reads tags separated by commas, leaving out repeats. */
export function parseTags(text: string): string[] {
	return [...new Set(text.split(',').map(normalizeTag))].filter(Boolean).sort();
}

/** The landing page, showing only entries with a tag. */
export const tagHref = (tag: string) => `/?tag=${encodeURIComponent(tag)}`;

/** The tag that the landing page is filtered by, if any. */
export const tagFrom = (url: { searchParams: Pick<URLSearchParams, 'get'> }) =>
	normalizeTag(url.searchParams.get('tag') ?? '') || null;

/** All entries, or only those with a tag. */
export function withTag<T extends { tags: string[] }>(entries: T[], tag: string | null): T[] {
	return tag ? entries.filter((entry) => entry.tags.includes(tag)) : entries;
}
