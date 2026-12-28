import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { addAccount, findAccountByGithubId } from './accounts.ts';
import { openDb } from './db.ts';
import { createSession, deleteSession, getSessionAccount, SESSION_SECONDS } from './sessions.ts';

let db: DatabaseSync;
const ana = { id: 1, username: 'ana', displayName: 'Ana' };

beforeEach(() => {
	db = openDb(':memory:');
	addAccount(db, { githubId: 100, username: 'ana', displayName: 'Ana' });
});

test('accounts are found by GitHub ID, and each ID is used once', () => {
	assert.deepEqual(findAccountByGithubId(db, 100), ana);
	assert.equal(findAccountByGithubId(db, 101), null);
	assert.throws(() => addAccount(db, { githubId: 100, username: 'bo', displayName: 'Bo' }));
});

test('a session identifies its account until it is deleted', () => {
	const token = createSession(db, 1);
	assert.deepEqual(getSessionAccount(db, token), ana);
	assert.equal(getSessionAccount(db, 'made-up'), null);
	deleteSession(db, token);
	assert.equal(getSessionAccount(db, token), null);
});

test('sessions expire', () => {
	const token = createSession(db, 1, 0);
	const end = SESSION_SECONDS * 1000;
	assert.ok(getSessionAccount(db, token, end - 1));
	assert.equal(getSessionAccount(db, token, end), null);
});

test('the database never holds a usable token', () => {
	const token = createSession(db, 1);
	const { token_hash } = db.prepare('SELECT token_hash FROM session').get() as { token_hash: string };
	assert.notEqual(token_hash, token);
	assert.equal(getSessionAccount(db, token_hash), null);
});
