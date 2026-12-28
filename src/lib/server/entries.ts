import type { DatabaseSync } from 'node:sqlite';
import { nameEntry } from '../dates.ts';
import type { Entry, EntryLink, EntrySummary } from '../types.ts';
import { renderMarkdown } from './markdown.ts';

interface Row {
	id: number;
	title: string;
	body: string;
	starts_on: string;
	ends_on: string;
	date_label: string | null;
	geometry: string;
	radius: number | null;
	hidden: number;
}

// Every read goes through this, so hidden entries only ever reach the owner.
const visibleEntries = `
	SELECT * FROM entry WHERE (hidden = 0 OR :isOwner)
`;

function summarize(row: Row): EntrySummary {
	return {
		id: row.id,
		...nameEntry({
			title: row.title,
			dateLabel: row.date_label,
			startsOn: row.starts_on,
			endsOn: row.ends_on
		}),
		hidden: row.hidden === 1,
		geometry: JSON.parse(row.geometry),
		radius: row.radius
	};
}

export function listEntries(db: DatabaseSync, isOwner: boolean): EntrySummary[] {
	const rows = db
		.prepare(`${visibleEntries} ORDER BY starts_on DESC, id DESC`)
		.all({ isOwner: Number(isOwner) }) as unknown as Row[];
	return rows.map(summarize);
}

export function getEntry(db: DatabaseSync, isOwner: boolean, id: number): Entry | null {
	const row = db
		.prepare(`${visibleEntries} AND id = :id`)
		.get({ isOwner: Number(isOwner), id }) as unknown as Row | undefined;
	if (!row) return null;

	const links = db
		.prepare(
			`SELECT url, image_url AS imageUrl, caption FROM entry_link
			WHERE entry_id = ? ORDER BY position, id`
		)
		.all(id) as unknown as EntryLink[];

	return {
		...summarize(row),
		html: renderMarkdown(row.body),
		links: links.map((link) => ({ ...link }))
	};
}
