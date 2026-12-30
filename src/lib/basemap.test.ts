import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { quietBasemap, repairBasemap } from './basemap.ts';

function repair(layer: object) {
	const style: StyleSpecification = {
		version: 8,
		sources: {},
		layers: [{ id: 'a', source: 's', ...layer } as LayerSpecification]
	};
	return repairBasemap(style).layers[0];
}

test('the missing forest texture gives way to a plain color', () => {
	const wood = { type: 'fill', paint: { 'fill-color': '#222', 'fill-pattern': 'wood-pattern' } };
	assert.deepEqual(repair(wood), { id: 'a', source: 's', type: 'fill', paint: { 'fill-color': '#222' } });
});

test('the town marker gets its real name', () => {
	const town = { type: 'symbol', layout: { 'icon-image': ['step', ['zoom'], 'circle-11', 9, ''] } };
	assert.deepEqual(repair(town), {
		id: 'a',
		source: 's',
		type: 'symbol',
		layout: { 'icon-image': ['step', ['zoom'], 'circle_11', 9, ''] }
	});
});

test('road number filters allow for roads without one, and repairing twice is harmless', () => {
	const once = repair({ type: 'symbol', filter: ['<=', ['get', 'ref_length'], 6] });
	assert.deepEqual((once as { filter: unknown }).filter, [
		'<=',
		['coalesce', ['get', 'ref_length'], 99],
		6
	]);
	assert.deepEqual(repair(once), once);
});

test('only state names wait for a closer zoom', () => {
	const layers = [
		{ id: 'place_state', type: 'symbol', source: 's', maxzoom: 12 },
		{ id: 'place_city', type: 'symbol', source: 's' }
	] as LayerSpecification[];
	const [state, city] = quietBasemap({ version: 8, sources: {}, layers }).layers;
	assert.deepEqual(state, { ...layers[0], minzoom: 4 });
	assert.deepEqual(city, layers[1]);
});
