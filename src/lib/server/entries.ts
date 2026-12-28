import type { DatabaseSync } from 'node:sqlite';
import { formatDates } from '../dates.ts';
import type { Entry, EntryLink, EntrySummary } from '../types.ts';
import { renderMarkdown } from './markdown.ts';

/** The logged-in account's id, or null for the public. */
export type Viewer = number | null;

interface Row {
	id: number;
	username: string;
	display_name: string;
	title: string;
	body: string;
	starts_on: string;
	ends_on: string;
	date_label: string | null;
	geometry: string;
	hidden: number;
}

// Every read goes through this, so hidden entries only ever reach their owner.
const visibleEntries = `
	SELECT entry.*, account.username, account.display_name
	FROM entry JOIN account ON account.id = entry.account_id
	WHERE (entry.hidden = 0 OR entry.account_id = :viewer)
`;

function summarize(row: Row): EntrySummary {
	return {
		id: row.id,
		username: row.username,
		title: row.title,
		dateText: row.date_label ?? formatDates(row.starts_on, row.ends_on),
		hidden: row.hidden === 1,
		geometry: JSON.parse(row.geometry)
	};
}

export function listEntries(db: DatabaseSync, viewer: Viewer): EntrySummary[] {
	const rows = db
		.prepare(`${visibleEntries} ORDER BY entry.starts_on DESC, entry.id DESC`)
		.all({ viewer }) as unknown as Row[];
	return rows.map(summarize);
}

export function getEntry(
	db: DatabaseSync,
	viewer: Viewer,
	username: string,
	id: number
): Entry | null {
	const row = db
		.prepare(`${visibleEntries} AND entry.id = :id AND account.username = :username`)
		.get({ viewer, id, username }) as unknown as Row | undefined;
	if (!row) return null;

	const links = db
		.prepare(
			`SELECT url, image_url AS imageUrl, caption FROM entry_link
			WHERE entry_id = ? ORDER BY position, id`
		)
		.all(id) as unknown as EntryLink[];

	return {
		...summarize(row),
		author: row.display_name,
		html: renderMarkdown(row.body),
		links: links.map((link) => ({ ...link }))
	};
}
