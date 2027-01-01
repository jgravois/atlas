import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Feature, Position } from 'geojson';
import { ImportError, placeFrom, routeFrom, simplify } from './import-file.ts';

function route(coordinates: Position[], times: string[] = [], name?: string): Feature {
	return {
		type: 'Feature',
		properties: { name, coordinateProperties: { times, heartRates: coordinates.map(() => 150) } },
		geometry: { type: 'LineString', coordinates }
	};
}
const read = (...features: Feature[]) => routeFrom({ type: 'FeatureCollection', features });

test('simplifying keeps corners and drops points along the way', () => {
	const line = [[0, 0], [0.001, 0.00001], [0.002, 0], [0.002, 0.001], [0.002, 0.002]];
	assert.deepEqual(simplify(line), [[0, 0], [0.002, 0], [0.002, 0.002]]);
	// A loop starts and ends in the same place.
	const loop = [[0, 0], [0.01, 0], [0.01, 0.01], [0, 0]];
	assert.deepEqual(simplify(loop), loop);
});

test('laps become one line, and only the route, dates, and name are kept', () => {
	const values = read(
		route([[1, 1, 30], [1.01, 1, 31]], ['2015-07-04T09:00:00Z', '2015-07-04T09:30:00Z'], 'Coast'),
		route([[1.01, 1, 31], [1.02, 1.01, 32]], ['2015-07-04T09:30:01Z', '2015-07-04T10:00:00Z'])
	);
	assert.deepEqual(values, {
		geometry: { type: 'LineString', coordinates: [[1, 1], [1.01, 1], [1.02, 1.01]] },
		radius: null,
		title: 'Coast',
		startsOn: '2015-07-04',
		endsOn: '2015-07-04'
	});
});

test('distant pieces stay apart', () => {
	const { geometry } = read(route([[1, 1], [1.01, 1]]), route([[2, 1], [2.01, 1]]));
	assert.equal(geometry?.type, 'MultiLineString');
});

test('the date is the one where the ride happened', () => {
	const evening = ['2015-07-05T02:00:00Z', '2015-07-05T03:00:00Z'];
	assert.equal(read(route([[-122, 43], [-122.1, 43]], evening)).startsOn, '2015-07-04');
	assert.equal(read(route([[2, 48], [2.1, 48]], evening)).startsOn, '2015-07-05');
});

test('missing times, timestamp names, and lost signals are handled', () => {
	const values = read(route([[0, 0], [1, 1], [1.01, 1]], [], '2015-07-04T09:00:00Z'));
	assert.equal(values.title, '');
	assert.equal(read(route([[1, 1], [2, 1]], [], 'Day 2')).title, 'Day 2');
	assert.equal(values.startsOn, undefined);
	assert.deepEqual(values.geometry?.coordinates, [[1, 1], [1.01, 1]]);
});

test('files without a route are refused', () => {
	assert.throws(() => read(), ImportError);
	assert.throws(() => read(route([[1, 1]])), ImportError);
});

const point = { type: 'Point', coordinates: [-122.123456789, 42.9, 1800] };
const ring = [[0, 0], [1, 0], [1, 1], [0, 0]];
const line = (...coordinates: Position[]) => ({ type: 'LineString', coordinates });
const feature = (geometry: unknown, properties: unknown = null) => ({
	type: 'Feature',
	geometry,
	properties
});
const collection = (...features: unknown[]) => ({ type: 'FeatureCollection', features });

test('a place can be a collection, a feature, or a bare geometry', () => {
	const pin = { type: 'Point', coordinates: [-122.123457, 42.9] };
	const named = feature(point, { name: ' Crater Lake ', color: 'red' });
	assert.deepEqual(placeFrom(point), { geometry: pin, radius: null, title: '' });
	for (const data of [named, collection(named), collection(feature(null), named)]) {
		assert.deepEqual(placeFrom(data), { geometry: pin, radius: null, title: 'Crater Lake' });
	}
	assert.equal(placeFrom({ type: 'Polygon', coordinates: [ring] }).geometry?.type, 'Polygon');
	assert.equal(placeFrom({ type: 'MultiPolygon', coordinates: [[ring]] }).geometry?.type, 'Polygon');
});

test('separate lines in GeoJSON are kept, and never joined up', () => {
	const near = collection(
		feature(line([1, 1], [1.01, 1]), { name: 'Walk' }),
		feature(line([1.0101, 1], [1.02, 1]))
	);
	const { geometry, title } = placeFrom(near);
	assert.deepEqual(geometry, {
		type: 'MultiLineString',
		coordinates: [[[1, 1], [1.01, 1]], [[1.0101, 1], [1.02, 1]]]
	});
	assert.equal(title, 'Walk');
});

test('GeoJSON without exactly one usable place is refused', () => {
	for (const data of [
		null,
		[],
		{ name: 'package.json' },
		collection(),
		collection(feature(point), feature(point)),
		collection(feature(point), feature(line([0, 0], [1, 1]))),
		{ type: 'Point' },
		{ type: 'Point', coordinates: [500000, 4649776] },
		{ type: 'Point', coordinates: ['1', '2'] },
		{ type: 'Polygon', coordinates: [[[0, 0], [1, 1]]] }
	]) {
		assert.throws(() => placeFrom(data), ImportError, JSON.stringify(data));
	}
});
