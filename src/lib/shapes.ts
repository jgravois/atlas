import type { Polygon, Position } from 'geojson';
import type { EntryGeometry } from './types.ts';

/** Where an entry is. A circle is a point with a radius in meters. */
export interface Shape {
	geometry: EntryGeometry;
	radius: number | null;
}

export type Bounds = [west: number, south: number, east: number, north: number];

const EARTH_METERS = 6_371_008.8;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const degrees = (radians: number) => (radians * 180) / Math.PI;
/** Six decimals is about 10 centimeters. */
const round = (value: number) => Math.round(value * 1e6) / 1e6;

export function distance([lng1, lat1]: Position, [lng2, lat2]: Position): number {
	const a =
		Math.sin(radians(lat2 - lat1) / 2) ** 2 +
		Math.cos(radians(lat1)) *
			Math.cos(radians(lat2)) *
			Math.sin(radians(lng2 - lng1) / 2) ** 2;
	return 2 * EARTH_METERS * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function circleToPolygon([lng, lat]: Position, radius: number, sides = 64): Polygon {
	const angle = radius / EARTH_METERS;
	const y = radians(lat);
	const ring = Array.from({ length: sides }, (_, i) => {
		const bearing = (-2 * Math.PI * i) / sides;
		const y2 = Math.asin(
			Math.sin(y) * Math.cos(angle) + Math.cos(y) * Math.sin(angle) * Math.cos(bearing)
		);
		const dx = Math.atan2(
			Math.sin(bearing) * Math.sin(angle) * Math.cos(y),
			Math.cos(angle) - Math.sin(y) * Math.sin(y2)
		);
		return [round(lng + degrees(dx)), round(degrees(y2))];
	});
	return { type: 'Polygon', coordinates: [[...ring, ring[0]]] };
}

/** Finds the circle that a drawn, many-sided polygon stands for. */
export function polygonToCircle(polygon: Polygon): Shape {
	const [west, south, east, north] = boundsOf(polygon.coordinates[0]);
	const middle = (west + east) / 2;
	// The top and bottom are equally far from the center, unlike in degrees across the map.
	const center = [round(middle), round((south + north) / 2)];
	const radius = distance([middle, south], [middle, north]) / 2;
	return { geometry: { type: 'Point', coordinates: center }, radius: Math.round(radius) };
}

export function positionsOf(geometry: EntryGeometry): Position[] {
	switch (geometry.type) {
		case 'Point':
			return [geometry.coordinates];
		case 'LineString':
			return geometry.coordinates;
		default:
			return geometry.coordinates.flat();
	}
}

/** What to draw on the map for a shape. */
export function drawable({ geometry, radius }: Shape): EntryGeometry {
	return geometry.type === 'Point' && radius
		? circleToPolygon(geometry.coordinates, radius)
		: geometry;
}

export function boundsOf(positions: Position[]): Bounds {
	const bounds: Bounds = [Infinity, Infinity, -Infinity, -Infinity];
	for (const [lng, lat] of positions) {
		bounds[0] = Math.min(bounds[0], lng);
		bounds[1] = Math.min(bounds[1], lat);
		bounds[2] = Math.max(bounds[2], lng);
		bounds[3] = Math.max(bounds[3], lat);
	}
	return bounds;
}

/** Where a shape's pin goes: the start of a route, or the middle of an area. */
export function pinPosition(geometry: EntryGeometry): Position {
	if (geometry.type !== 'Polygon') return positionsOf(geometry)[0];
	const [west, south, east, north] = boundsOf(geometry.coordinates[0]);
	return [(west + east) / 2, (south + north) / 2];
}
