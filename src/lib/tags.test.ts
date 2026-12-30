import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTags } from './tags.ts';

test('tags are tidied, sorted, and never repeated', () => {
	assert.deepEqual(parseTags('Japan, #japan,  by   Train ,, # ,'), ['by train', 'japan']);
	assert.deepEqual(parseTags('Cafe\u0301, café'), ['café']);
	assert.deepEqual(parseTags(' '), []);
});
