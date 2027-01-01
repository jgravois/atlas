import type { DatabaseSync } from 'node:sqlite';
import { nameEntry } from '../dates.ts';
import { roundCoordinate } from '../shapes.ts';
import type { Entry, EntryLink, EntrySummary, EntryValues } from '../types.ts';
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
	/** A JSON array. */
	tags: string;
}

const allEntries = `
	SELECT *, (
		SELECT json_group_array(name ORDER BY name) FROM entry_tag WHERE entry_id = entry.id
	) AS tags
	FROM entry
`;
// Every public read goes through this, so hidden entries only ever reach the owner.
const visibleEntries = `${allEntries} WHERE (hidden = 0 OR :isOwner)`;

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
		tags: JSON.parse(row.tags),
		geometry: JSON.parse(row.geometry),
		radius: row.radius
	};
}

function listLinks(db: DatabaseSync, entryId: number): EntryLink[] {
	const rows = db
		.prepare(
			`SELECT url, image_url AS imageUrl, caption FROM entry_link
			WHERE entry_id = ? ORDER BY position, id`
		)
		.all(entryId) as unknown as EntryLink[];
	return rows.map((row) => ({ ...row }));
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

	return {
		...summarize(row),
		html: renderMarkdown(row.body),
		links: listLinks(db, id)
	};
}

/** For the owner only: an entry as they wrote it, ready to edit. */
export function getEntryValues(db: DatabaseSync, id: number): EntryValues | null {
	const row = db.prepare(`${allEntries} WHERE id = ?`).get(id) as unknown as Row | undefined;
	if (!row) return null;
	return {
		title: row.title,
		body: row.body,
		startsOn: row.starts_on,
		endsOn: row.ends_on,
		dateLabel: row.date_label,
		geometry: JSON.parse(row.geometry),
		radius: row.radius,
		hidden: row.hidden === 1,
		tags: JSON.parse(row.tags),
		links: listLinks(db, id)
	};
}

/** For the owner only. Adds an entry, or changes the one with the given ID. Returns its ID. */
export function saveEntry(db: DatabaseSync, values: EntryValues, id: number | null = null): number {
	const columns = {
		title: values.title,
		body: values.body,
		startsOn: values.startsOn,
		endsOn: values.endsOn,
		dateLabel: values.dateLabel,
		// The only numbers in a geometry are its coordinates.
		geometry: JSON.stringify(values.geometry, (_, value) =>
			typeof value === 'number' ? roundCoordinate(value) : value
		),
		radius: values.radius,
		hidden: Number(values.hidden)
	};
	db.exec('BEGIN IMMEDIATE');
	try {
		if (id === null) {
			const result = db
				.prepare(
					`INSERT INTO entry (title, body, starts_on, ends_on, date_label, geometry, radius, hidden)
					VALUES (:title, :body, :startsOn, :endsOn, :dateLabel, :geometry, :radius, :hidden)`
				)
				.run(columns);
			id = Number(result.lastInsertRowid);
		} else {
			const result = db
				.prepare(
					`UPDATE entry SET title = :title, body = :body, starts_on = :startsOn, ends_on = :endsOn,
						date_label = :dateLabel, geometry = :geometry, radius = :radius, hidden = :hidden,
						updated_at = CURRENT_TIMESTAMP
					WHERE id = :id`
				)
				.run({ ...columns, id });
			if (result.changes === 0) throw new Error(`There is no entry ${id}`);
			db.prepare('DELETE FROM entry_link WHERE entry_id = ?').run(id);
			db.prepare('DELETE FROM entry_tag WHERE entry_id = ?').run(id);
		}
		const insertLink = db.prepare(
			'INSERT INTO entry_link (entry_id, position, url, image_url, caption) VALUES (?, ?, ?, ?, ?)'
		);
		values.links.forEach((link, i) => insertLink.run(id, i, link.url, link.imageUrl, link.caption));
		const insertTag = db.prepare('INSERT INTO entry_tag (entry_id, name) VALUES (?, ?)');
		for (const tag of values.tags) insertTag.run(id, tag);
		db.exec('COMMIT');
		return id;
	} catch (error) {
		db.exec('ROLLBACK');
		throw error;
	}
}

/** For the owner only. */
export function deleteEntry(db: DatabaseSync, id: number): void {
	db.prepare('DELETE FROM entry WHERE id = ?').run(id);
}
