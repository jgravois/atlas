import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import type { DatabaseSync } from 'node:sqlite';
import { openDb } from './db.ts';
import { createSession, deleteSession, isSessionValid, SESSION_SECONDS } from './sessions.ts';

const password = 'correct horse battery';
let db: DatabaseSync;
beforeEach(() => {
	db = openDb(':memory:');
});

test('a session is valid until it is deleted', () => {
	const token = createSession(db, password);
	assert.equal(isSessionValid(db, password, token), true);
	assert.equal(isSessionValid(db, password, 'made-up'), false);
	deleteSession(db, password, token);
	assert.equal(isSessionValid(db, password, token), false);
});

test('changing the password ends sessions', () => {
	const token = createSession(db, password);
	assert.equal(isSessionValid(db, 'a different password', token), false);
});

test('sessions expire', () => {
	const token = createSession(db, password, 0);
	const end = SESSION_SECONDS * 1000;
	assert.equal(isSessionValid(db, password, token, end - 1), true);
	assert.equal(isSessionValid(db, password, token, end), false);
});

test('the database never holds a usable token', () => {
	const token = createSession(db, password);
	const { token_hash } = db.prepare('SELECT token_hash FROM session').get() as { token_hash: string };
	assert.notEqual(token_hash, token);
	assert.equal(isSessionValid(db, password, token_hash), false);
});
