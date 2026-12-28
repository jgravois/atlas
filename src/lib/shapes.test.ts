import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Polygon } from 'geojson';
import {
	circleToPolygon,
	distance,
	drawable,
	parseShape,
	pinPosition,
	polygonToCircle
} from './shapes.ts';

test('every point on a circle is the radius away from its center', () => {
	for (const center of [[0, 0], [-122.1, 42.9], [25, 69]]) {
		const [ring] = circleToPolygon(center, 5000).coordinates;
		for (const point of ring) assert.ok(Math.abs(distance(center, point) - 5000) < 1);
		assert.deepEqual(ring[0], ring.at(-1));
	}
});

test('a circle survives being drawn and read back', () => {
	for (const [center, radius] of [[[-122.1, 42.9], 250], [[139.7, 35.7], 40_000]] as const) {
		const circle = polygonToCircle(circleToPolygon([...center], radius));
		assert.ok(circle.geometry.type === 'Point' && circle.radius);
		assert.ok(Math.abs(circle.radius - radius) / radius < 0.005);
		assert.ok(distance(circle.geometry.coordinates, [...center]) / radius < 0.01);
	}
});

test('only points with a radius are drawn as circles', () => {
	const pin = { type: 'Point' as const, coordinates: [1, 2] };
	assert.equal(drawable({ geometry: pin, radius: null }), pin);
	assert.equal(drawable({ geometry: pin, radius: 10 }).type, 'Polygon');
});

test('pins go at the start of a route and the middle of an area', () => {
	const line = { type: 'LineString' as const, coordinates: [[1, 2], [3, 4]] };
	const area: Polygon = { type: 'Polygon', coordinates: [[[0, 0], [4, 0], [4, 2], [0, 2], [0, 0]]] };
	assert.deepEqual(pinPosition(line), [1, 2]);
	assert.deepEqual(pinPosition(area), [2, 1]);
});

test('only well-formed shapes are accepted', () => {
	const pin = { type: 'Point', coordinates: [1, 2] };
	assert.deepEqual(parseShape({ ...pin, extra: 1 }, 500), { geometry: pin, radius: 500 });
	assert.ok(parseShape({ type: 'LineString', coordinates: [[0, 0], [1, 1]] }, null));
	assert.ok(parseShape({ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [0, 0]]] }, null));

	for (const [geometry, radius] of [
		[null, null],
		['Point', null],
		[{ type: 'Point', coordinates: [1, 200] }, null],
		[{ type: 'Point', coordinates: ['1', 2] }, null],
		[pin, 0],
		[pin, NaN],
		[pin, '5'],
		[{ type: 'LineString', coordinates: [[0, 0]] }, null],
		[{ type: 'LineString', coordinates: [[0, 0], [1, 1]] }, 5],
		[{ type: 'Polygon', coordinates: [[[0, 0], [1, 0], [1, 1], [2, 2]]] }, null],
		[{ type: 'MultiLineString', coordinates: [] }, null],
		[{ type: 'GeometryCollection', coordinates: [] }, null]
	]) {
		assert.equal(parseShape(geometry, radius), null, JSON.stringify([geometry, radius]));
	}
});
