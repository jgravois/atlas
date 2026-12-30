import { parseShape } from '../shapes.ts';
import { parseTags } from '../tags.ts';
import type { EntryLink, EntryValues } from '../types.ts';

type Result = { values: EntryValues; problem?: undefined } | { values?: undefined; problem: string };

function isDate(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	// Impossible days, such as February 30, either fail or roll over to another day.
	return !Number.isNaN(date.valueOf()) && date.toISOString().startsWith(value);
}

const isSecureUrl = (value: string) => URL.canParse(value) && /^https:\/\//i.test(value);

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		return null;
	}
}

/** Reads the entry form, or says what is wrong with it. */
export function parseEntryForm(form: FormData): Result {
	const text = (name: string) => String(form.get(name) ?? '').trim();
	const all = (name: string) => form.getAll(name).map((value) => String(value).trim());

	const radius = text('radius');
	const shape = parseShape(parseJson(text('geometry')), radius ? Number(radius) : null);
	if (!shape) return { problem: 'Add a file that shows where it happened.' };

	const startsOn = text('startsOn');
	const endsOn = text('endsOn') || startsOn;
	if (!isDate(startsOn) || !isDate(endsOn)) {
		return { problem: 'Choose a date. If you are not sure, choose the earliest and latest it could be.' };
	}
	if (endsOn < startsOn) return { problem: 'The last day is before the first.' };

	const links: EntryLink[] = [];
	const [urls, imageUrls, captions] = [all('linkUrl'), all('linkImageUrl'), all('linkCaption')];
	for (const [i, url] of urls.entries()) {
		const imageUrl = imageUrls[i] || null;
		const caption = captions[i] ?? '';
		if (!url && !imageUrl && !caption) continue;
		if (!isSecureUrl(url) || (imageUrl && !isSecureUrl(imageUrl))) {
			return { problem: 'Photo links need a full address that starts with https://' };
		}
		links.push({ url, imageUrl, caption });
	}

	return {
		values: {
			...shape,
			title: text('title'),
			body: text('body'),
			startsOn,
			endsOn,
			dateLabel: text('dateLabel') || null,
			// Anything unexpected is hidden, which is the mistake that can be undone.
			hidden: form.get('visibility') !== 'public',
			tags: parseTags(text('tags')),
			links
		}
	};
}
