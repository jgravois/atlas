import assert from 'node:assert/strict';
import { test } from 'node:test';
import { openDb } from './db.ts';
import { deleteEntry, getEntry, getEntryValues, saveEntry } from './entries.ts';
import { parseEntryForm } from './entry-form.ts';

const pin = '{"type":"Point","coordinates":[1,2]}';

function parse(fields: Record<string, string | string[]> = {}) {
	const form = new FormData();
	const all = { geometry: pin, startsOn: '2020-01-01', visibility: 'public', ...fields };
	for (const [name, value] of Object.entries(all)) {
		for (const item of [value].flat()) form.append(name, item);
	}
	return parseEntryForm(form);
}

test('a place and one date are enough', () => {
	assert.deepEqual(parse().values, {
		geometry: { type: 'Point', coordinates: [1, 2] },
		radius: null,
		title: '',
		body: '',
		startsOn: '2020-01-01',
		endsOn: '2020-01-01',
		dateLabel: null,
		hidden: false,
		tags: [],
		links: []
	});
});

test('problems are explained', () => {
	assert.match(parse({ geometry: '' }).problem!, /Add a file/);
	assert.match(parse({ geometry: '{' }).problem!, /Add a file/);
	assert.match(parse({ startsOn: '' }).problem!, /date/);
	assert.match(parse({ startsOn: '2021-02-30' }).problem!, /date/);
	assert.match(parse({ endsOn: '2019-12-31' }).problem!, /before/);
	assert.match(parse({ linkUrl: 'http://example.com' }).problem!, /https/);
	assert.match(parse({ linkUrl: 'javascript:alert(1)' }).problem!, /https/);
	assert.match(parse({ linkUrl: '', linkCaption: 'Lost link' }).problem!, /https/);
});

test('an entry is only public when the form says so', () => {
	assert.equal(parse({ visibility: 'hidden' }).values?.hidden, true);
	assert.equal(parse({ visibility: '' }).values?.hidden, true);
});

test('entries can be added, changed, and deleted', () => {
	const db = openDb(':memory:');
	const first = parse({
		title: 'Before',
		tags: 'Japan, by train',
		radius: '500',
		linkUrl: ['https://example.com/a', '', 'https://example.com/b'],
		linkImageUrl: ['', '', 'https://example.com/b.jpg'],
		linkCaption: ['A', '', 'B']
	}).values!;
	const id = saveEntry(db, first);
	assert.deepEqual(getEntryValues(db, id), first);
	assert.equal(first.links.length, 2);
	assert.deepEqual(first.tags, ['by train', 'japan']);

	const second = parse({ title: 'After', tags: 'japan', visibility: 'hidden' }).values!;
	assert.equal(saveEntry(db, second, id), id);
	assert.deepEqual(getEntryValues(db, id), second);
	assert.equal(getEntry(db, false, id), null);

	assert.throws(() => saveEntry(db, second, 999));
	deleteEntry(db, id);
	assert.equal(getEntryValues(db, id), null);
	assert.equal(db.prepare('SELECT 1 FROM entry_tag').get(), undefined);
});

test('coordinates are saved with at most six decimals', () => {
	const db = openDb(':memory:');
	const save = (geometry: object, id?: number) =>
		saveEntry(db, parse({ geometry: JSON.stringify(geometry) }).values!, id);

	const id = save({ type: 'Point', coordinates: [-122.123456789, 42.9] });
	assert.deepEqual(getEntryValues(db, id)?.geometry.coordinates, [-122.123457, 42.9]);

	const corner = [0.00000049, 1.9999999];
	save({ type: 'Polygon', coordinates: [[corner, [3.1234564, 2], [3, 4], corner]] }, id);
	assert.deepEqual(getEntryValues(db, id)?.geometry.coordinates, [
		[[0, 2], [3.123456, 2], [3, 4], [0, 2]]
	]);
});
