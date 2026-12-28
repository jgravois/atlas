import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db.ts';
import { createSession, deleteSession, getSessionGithubId, SESSION_SECONDS } from './sessions.ts';

let db: DatabaseSync;
beforeEach(() => {
	db = openDb(':memory:');
});

test('a session identifies who signed in until it is deleted', () => {
	const token = createSession(db, 100);
	assert.equal(getSessionGithubId(db, token), 100);
	assert.equal(getSessionGithubId(db, 'made-up'), null);
	deleteSession(db, token);
	assert.equal(getSessionGithubId(db, token), null);
});

test('sessions expire', () => {
	const token = createSession(db, 100, 0);
	const end = SESSION_SECONDS * 1000;
	assert.equal(getSessionGithubId(db, token, end - 1), 100);
	assert.equal(getSessionGithubId(db, token, end), null);
});

test('the database never holds a usable token', () => {
	const token = createSession(db, 100);
	const { token_hash } = db.prepare('SELECT token_hash FROM session').get() as { token_hash: string };
	assert.notEqual(token_hash, token);
	assert.equal(getSessionGithubId(db, token_hash), null);
});
