import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db.ts';
import { getEntry, listEntries } from './entries.ts';
import { migrate } from './schema.ts';

let db: DatabaseSync;

function addEntry(values: Record<string, string | number | null> = {}) {
	const row = {
		title: 'Title',
		body: '',
		starts_on: '2020-01-01',
		ends_on: '2020-01-01',
		date_label: null,
		geometry: '{"type":"Point","coordinates":[1,2]}',
		radius: null,
		hidden: 0,
		...values
	};
	const result = db
		.prepare(
			`INSERT INTO entry (title, body, starts_on, ends_on, date_label, geometry, radius, hidden)
			VALUES (:title, :body, :starts_on, :ends_on, :date_label, :geometry, :radius, :hidden)`
		)
		.run(row);
	return Number(result.lastInsertRowid);
}

beforeEach(() => {
	db = openDb(':memory:');
});

test('hidden entries reach only the owner', () => {
	const shown = addEntry();
	const hidden = addEntry({ hidden: 1 });

	assert.deepEqual(listEntries(db, false).map((e) => e.id), [shown]);
	assert.equal(getEntry(db, false, hidden), null);
	assert.deepEqual(listEntries(db, true).map((e) => e.id), [hidden, shown]);
	assert.equal(getEntry(db, true, hidden)?.hidden, true);
});

test('tags come with an entry, and those on hidden entries reach only the owner', () => {
	const tag = (id: number, name: string) =>
		db.prepare('INSERT INTO entry_tag (entry_id, name) VALUES (?, ?)').run(id, name);
	const shown = addEntry();
	tag(shown, 'train');
	tag(shown, 'japan');
	tag(addEntry({ hidden: 1 }), 'secret');
	assert.deepEqual(listEntries(db, false).map((e) => e.tags), [['japan', 'train']]);
	assert.deepEqual(listEntries(db, true).map((e) => e.tags), [['secret'], ['japan', 'train']]);
	assert.deepEqual(getEntry(db, false, addEntry())?.tags, []);
});

test('entries are listed newest first', () => {
	const old = addEntry({ starts_on: '1994-06-01', ends_on: '1994-08-31' });
	const recent = addEntry({ starts_on: '2021-01-01', ends_on: '2021-01-01' });
	assert.deepEqual(listEntries(db, false).map((e) => e.id), [recent, old]);
});

test('dates can be exact, a range, or approximate', () => {
	addEntry({ starts_on: '2003-01-01', ends_on: '2003-01-01' });
	addEntry({ starts_on: '2002-05-02', ends_on: '2002-05-09' });
	addEntry({ starts_on: '1994-06-01', ends_on: '1994-08-31', date_label: 'Summer 1994' });
	const [exact, range, approximate] = listEntries(db, false).map((e) => e.dateText);
	assert.equal(exact, 'January 1, 2003');
	assert.match(range!, /^May 2\s*–\s*9, 2002$/);
	assert.equal(approximate, 'Summer 1994');
});

test('an untitled entry goes by its date label, or else its dates', () => {
	const names = (values: Record<string, string>) => {
		const entry = getEntry(db, false, addEntry(values))!;
		return [entry.title, entry.dateText];
	};
	const summer = { date_label: 'Summer 1994' };
	assert.deepEqual(names({ title: 'Lisbon', ...summer }), ['Lisbon', 'Summer 1994']);
	assert.deepEqual(names({ title: '', ...summer }), ['Summer 1994', null]);
	assert.deepEqual(names({ title: '' }), ['January 1, 2020', null]);
});

test('markdown is rendered without raw HTML or script links', () => {
	const id = addEntry({ body: '**bold** <img src=x onerror=alert(1)> [x](javascript:alert(1))' });
	const html = getEntry(db, false, id)!.html;
	assert.match(html, /<strong>bold<\/strong>/);
	assert.doesNotMatch(html, /<img|href/);
});

test('every kind of shape can be saved', () => {
	const line = '{"type":"LineString","coordinates":[[1,2],[3,4]]}';
	const area = '{"type":"Polygon","coordinates":[[[0,0],[1,0],[1,1],[0,0]]]}';
	assert.equal(getEntry(db, false, addEntry({ geometry: line }))?.radius, null);
	assert.equal(getEntry(db, false, addEntry({ geometry: area }))?.geometry.type, 'Polygon');
	assert.equal(getEntry(db, false, addEntry({ radius: 500 }))?.radius, 500);
});

test('invalid dates, geometry, and links are rejected', () => {
	assert.throws(() => addEntry({ starts_on: '2020-02-30' }));
	assert.throws(() => addEntry({ starts_on: '2020-01-02' }));
	assert.throws(() => addEntry({ geometry: '{"type":"Feature"}' }));
	assert.throws(() => addEntry({ radius: 0 }));
	assert.throws(() => addEntry({ radius: 5, geometry: '{"type":"LineString","coordinates":[]}' }));
	const id = addEntry();
	assert.throws(() =>
		db.prepare('INSERT INTO entry_link (entry_id, url) VALUES (?, ?)').run(id, 'javascript:alert(1)')
	);
});

test('migrating twice changes nothing', () => {
	const id = addEntry();
	migrate(db);
	assert.ok(getEntry(db, false, id));
});
