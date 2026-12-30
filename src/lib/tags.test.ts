import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseTags, tagFrom, tagHref, withTag } from './tags.ts';

test('tags are tidied, sorted, and never repeated', () => {
	assert.deepEqual(parseTags('Japan, #japan,  by   Train ,, # ,'), ['by train', 'japan']);
	assert.deepEqual(parseTags('Cafe\u0301, café'), ['café']);
	assert.deepEqual(parseTags(' '), []);
});

test('a tag survives being put in an address, whatever is in it', () => {
	const read = (href: string) => tagFrom(new URL(href, 'https://example.com'));
	for (const tag of ['japan', 'by train', 'r&b = 100% #1?', '日本']) assert.equal(read(tagHref(tag)), tag);
	assert.equal(read('/?tag=Japan'), 'japan');
	assert.equal(read('/?tag='), null);
	assert.equal(read('/'), null);
});

test('filtering keeps only entries with exactly that tag', () => {
	const entries = [{ tags: ['japan', 'train'] }, { tags: ['japanese food'] }, { tags: [] }];
	assert.deepEqual(withTag(entries, 'japan'), [entries[0]]);
	assert.deepEqual(withTag(entries, null), entries);
});
