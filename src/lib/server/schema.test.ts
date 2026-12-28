import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { getEntry } from './entries.ts';
import { migrate } from './schema.ts';

test('dropping accounts keeps entries, links, and sessions', () => {
	const db = new DatabaseSync(':memory:');
	migrate(db, 2);
	db.exec(`
		INSERT INTO account (id, username, display_name, github_id)
			VALUES (1, 'sample', 'Sample', NULL), (2, 'ana', 'Ana', 100);
		INSERT INTO entry (id, account_id, title, starts_on, ends_on, geometry, hidden)
			VALUES (7, 1, 'Kept', '2020-01-01', '2020-01-02', '{"type":"Point","coordinates":[1,2]}', 1);
		INSERT INTO entry_link (entry_id, url) VALUES (7, 'https://example.com/');
		INSERT INTO session (token_hash, account_id, expires_at) VALUES ('hash', 2, 5);
	`);

	migrate(db, 3);

	const entry = db.prepare('SELECT title, hidden FROM entry WHERE id = 7').get();
	assert.deepEqual({ ...entry }, { title: 'Kept', hidden: 1 });
	assert.deepEqual({ ...db.prepare('SELECT * FROM session').get() }, {
		token_hash: 'hash',
		github_id: 100,
		expires_at: 5
	});

	migrate(db);
	assert.equal(getEntry(db, true, 7)?.links.length, 1);

	// Deleting an entry still takes its links with it.
	db.exec('DELETE FROM entry');
	assert.equal(db.prepare('SELECT 1 FROM entry_link').get(), undefined);
});
