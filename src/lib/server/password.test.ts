import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PasswordGate } from './password.ts';

const password = 'correct horse battery';

test('only the exact password is accepted', () => {
	const gate = new PasswordGate();
	assert.equal(gate.check('a', password, password), 'ok');
	for (const wrong of ['', 'correct', `${password} `, password.toUpperCase()]) {
		assert.equal(gate.check('a', wrong, password), 'wrong');
	}
});

test('an address must wait after ten wrong passwords, but others need not', () => {
	const gate = new PasswordGate();
	for (let i = 0; i < 10; i++) assert.equal(gate.check('a', 'no', password, 0), 'wrong');
	assert.equal(gate.check('a', password, password, 1), 'wait');
	assert.equal(gate.check('b', password, password, 1), 'ok');
	assert.equal(gate.check('a', password, password, 15 * 60 * 1000), 'ok');
});

test('signing in clears earlier mistakes', () => {
	const gate = new PasswordGate();
	for (let i = 0; i < 9; i++) gate.check('a', 'no', password);
	assert.equal(gate.check('a', password, password), 'ok');
	assert.equal(gate.check('a', 'no', password), 'wrong');
	assert.equal(gate.check('a', password, password), 'ok');
});
