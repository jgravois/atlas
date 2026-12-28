import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Feature, Position } from 'geojson';
import { ImportError, routeFrom, simplify } from './import-route.ts';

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
