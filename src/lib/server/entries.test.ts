import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db.ts';
import { getEntry, listEntries } from './entries.ts';
import { migrate } from './schema.ts';

let db: DatabaseSync;

function addEntry(values: Record<string, string | number | null> = {}) {
	const row = {
		account_id: 1,
		title: 'Title',
		body: '',
		starts_on: '2020-01-01',
		ends_on: '2020-01-01',
		date_label: null,
		geometry: '{"type":"Point","coordinates":[1,2]}',
		hidden: 0,
		...values
	};
	const result = db
		.prepare(
			`INSERT INTO entry (account_id, title, body, starts_on, ends_on, date_label, geometry, hidden)
			VALUES (:account_id, :title, :body, :starts_on, :ends_on, :date_label, :geometry, :hidden)`
		)
		.run(row);
	return Number(result.lastInsertRowid);
}

beforeEach(() => {
	db = openDb(':memory:');
	db.exec(`INSERT INTO account (id, username, display_name) VALUES (1, 'ana', 'Ana'), (2, 'bo', 'Bo')`);
});

test('hidden entries reach only their owner', () => {
	const shown = addEntry();
	const hidden = addEntry({ hidden: 1 });

	for (const viewer of [null, 2]) {
		assert.deepEqual(listEntries(db, viewer).map((e) => e.id), [shown]);
		assert.equal(getEntry(db, viewer, 'ana', hidden), null);
	}
	assert.deepEqual(listEntries(db, 1).map((e) => e.id), [hidden, shown]);
	assert.equal(getEntry(db, 1, 'ana', hidden)?.hidden, true);
});

test('an entry is only found under its own username', () => {
	const id = addEntry();
	assert.ok(getEntry(db, null, 'ana', id));
	assert.equal(getEntry(db, null, 'bo', id), null);
});

test('entries are listed newest first', () => {
	const old = addEntry({ starts_on: '1994-06-01', ends_on: '1994-08-31' });
	const recent = addEntry({ starts_on: '2021-01-01', ends_on: '2021-01-01' });
	assert.deepEqual(listEntries(db, null).map((e) => e.id), [recent, old]);
});

test('dates can be exact, a range, or approximate', () => {
	addEntry({ starts_on: '2003-01-01', ends_on: '2003-01-01' });
	addEntry({ starts_on: '2002-05-02', ends_on: '2002-05-09' });
	addEntry({ starts_on: '1994-06-01', ends_on: '1994-08-31', date_label: 'Summer 1994' });
	const [exact, range, approximate] = listEntries(db, null).map((e) => e.dateText);
	assert.equal(exact, 'January 1, 2003');
	assert.match(range, /^May 2\s*–\s*9, 2002$/);
	assert.equal(approximate, 'Summer 1994');
});

test('markdown is rendered without raw HTML or script links', () => {
	const id = addEntry({ body: '**bold** <img src=x onerror=alert(1)> [x](javascript:alert(1))' });
	const html = getEntry(db, null, 'ana', id)!.html;
	assert.match(html, /<strong>bold<\/strong>/);
	assert.doesNotMatch(html, /<img|href/);
});

test('invalid dates, geometry, and links are rejected', () => {
	assert.throws(() => addEntry({ starts_on: '2020-02-30' }));
	assert.throws(() => addEntry({ starts_on: '2020-01-02' }));
	assert.throws(() => addEntry({ geometry: '{"type":"Polygon","coordinates":[]}' }));
	const id = addEntry();
	assert.throws(() =>
		db.prepare('INSERT INTO entry_link (entry_id, url) VALUES (?, ?)').run(id, 'javascript:alert(1)')
	);
});

test('migrating twice changes nothing', () => {
	const id = addEntry();
	migrate(db);
	assert.ok(getEntry(db, null, 'ana', id));
});
