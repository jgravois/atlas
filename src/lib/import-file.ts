import type { Feature, FeatureCollection, LineString, MultiLineString, Position } from 'geojson';
import { distance, parseShape } from './shapes.ts';
import type { EntryValues } from './types.ts';

/** Problems worth showing to the person importing a file. */
export class ImportError extends Error {}

const TOLERANCE_METERS = 5;
/** Pieces of a ride closer than this are joined, such as laps or a short pause. */
const JOIN_METERS = 100;

const round = (value: number) => Math.round(value * 1e5) / 1e5;

/** Drops the points that a line passes within the tolerance of anyway (Ramer–Douglas–Peucker). */
export function simplify(line: Position[], tolerance = TOLERANCE_METERS): Position[] {
	if (line.length < 3) return line;
	const metersPerDegree = 111_320;
	const shrink = Math.cos((line[0][1] * Math.PI) / 180);
	const flat = line.map(([lng, lat]) => [lng * metersPerDegree * shrink, lat * metersPerDegree]);

	const keep = new Set([0, line.length - 1]);
	const pending: [number, number][] = [[0, line.length - 1]];
	while (pending.length) {
		const [first, last] = pending.pop()!;
		const [ax, ay] = flat[first];
		const [dx, dy] = [flat[last][0] - ax, flat[last][1] - ay];
		const squared = dx * dx + dy * dy;
		let [farthest, most] = [-1, tolerance];
		for (let i = first + 1; i < last; i++) {
			const [px, py] = [flat[i][0] - ax, flat[i][1] - ay];
			const along = squared ? Math.max(0, Math.min(1, (px * dx + py * dy) / squared)) : 0;
			const away = Math.hypot(px - along * dx, py - along * dy);
			if (away > most) [farthest, most] = [i, away];
		}
		if (farthest !== -1) {
			keep.add(farthest);
			pending.push([first, farthest], [farthest, last]);
		}
	}
	return line.filter((_, i) => keep.has(i));
}

/**
 * Files record times in UTC, which can be a day off from the date where the ride happened.
 * Longitude gives the local time closely enough to get the date right, except near midnight.
 */
function localDate(time: string, longitude: number): string | null {
	const utc = Date.parse(time);
	if (Number.isNaN(utc)) return null;
	const hours = Math.round(longitude / 15);
	return new Date(utc + hours * 3_600_000).toISOString().slice(0, 10);
}

/** Turns recorded or drawn lines into the start of an entry. */
export function routeFrom(
	collection: FeatureCollection,
	joinMeters = JOIN_METERS
): Partial<EntryValues> {
	const lines: Position[][] = [];
	const times: string[] = [];
	let title = '';

	for (const { geometry, properties } of collection.features) {
		if (geometry?.type !== 'LineString' && geometry?.type !== 'MultiLineString') continue;
		const parts = geometry.type === 'LineString' ? [geometry.coordinates] : geometry.coordinates;
		for (const part of parts) {
			// Some devices write 0, 0 until they know where they are.
			const line = part
				.filter(([lng, lat]) => Number.isFinite(lng) && Number.isFinite(lat) && (lng || lat))
				.map(([lng, lat]) => [round(lng), round(lat)]);
			if (!line.length) continue;
			const previous = lines.at(-1);
			if (previous && distance(previous.at(-1)!, line[0]) < joinMeters) previous.push(...line);
			else lines.push(line);
		}
		title ||= typeof properties?.name === 'string' ? properties.name.trim() : '';
		times.push(...[properties?.coordinateProperties?.times ?? []].flat(2));
	}

	const paths = lines.map((line) => simplify(line)).filter((line) => line.length > 1);
	if (!paths.length) throw new ImportError("That file doesn't have a route in it.");
	const geometry: LineString | MultiLineString =
		paths.length === 1
			? { type: 'LineString', coordinates: paths[0] }
			: { type: 'MultiLineString', coordinates: paths };

	const start = localDate(times[0], paths[0][0][0]);
	const end = localDate(times.at(-1) ?? '', paths.at(-1)!.at(-1)![0]);
	return {
		geometry,
		radius: null,
		// TCX files, and some GPX files, only have a timestamp for a name.
		title: /^\d{4}-\d{2}-\d{2}T/.test(title) ? '' : title,
		...(start && { startsOn: start, endsOn: end && end > start ? end : start })
	};
}

type Json = Record<string, unknown>;
const listOf = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

/** Leaves out altitude, and more decimals than a map can show. */
const trim = (value: unknown): unknown => {
	if (!Array.isArray(value)) return value;
	return typeof value[0] === 'number'
		? value.slice(0, 2).map((number) => (typeof number === 'number' ? round(number) : number))
		: value.map(trim);
};

/** Finds the places in any kind of GeoJSON, splitting up collections of them. */
function placesIn(data: unknown, properties: unknown = null): Feature[] {
	if (typeof data !== 'object' || data === null) return [];
	const { type, ...rest } = data as Json;
	switch (type) {
		case 'FeatureCollection':
			return listOf(rest.features).flatMap((feature) => placesIn(feature));
		case 'Feature':
			return placesIn(rest.geometry, rest.properties);
		case 'GeometryCollection':
			return listOf(rest.geometries).flatMap((geometry) => placesIn(geometry, properties));
		case 'MultiPoint':
		case 'MultiPolygon':
			return listOf(rest.coordinates).flatMap((coordinates) =>
				placesIn({ type: type.slice('Multi'.length), coordinates }, properties)
			);
	}
	const shape = parseShape({ type, coordinates: trim(rest.coordinates) }, null);
	if (!shape) {
		throw new ImportError("That file isn't GeoJSON with longitudes and latitudes, so it can't be used.");
	}
	return [{ type: 'Feature', geometry: shape.geometry, properties: properties as Json | null }];
}

/** Turns a GeoJSON file's contents into the start of an entry. */
export function placeFrom(data: unknown): Partial<EntryValues> {
	const features = placesIn(data);
	if (!features.length) throw new ImportError("That file doesn't have a place in it.");
	// An entry can have several lines, but they are drawn as they are, without joining them.
	if (features.every(({ geometry }) => geometry.type.endsWith('LineString'))) {
		return routeFrom({ type: 'FeatureCollection', features }, 0);
	}
	if (features.length > 1) {
		throw new ImportError(
			`An entry can only have one pin or area, and that file has ${features.length} places.`
		);
	}
	const [{ geometry, properties }] = features;
	return {
		...parseShape(geometry, null)!,
		title: typeof properties?.name === 'string' ? properties.name.trim() : ''
	};
}

function parseJson(text: string): unknown {
	try {
		return JSON.parse(text);
	} catch {
		throw new ImportError("That file is damaged and can't be read.");
	}
}

/** Reads a GeoJSON, TCX, or GPX file. Nothing leaves the browser. */
export async function readFile(file: File): Promise<Partial<EntryValues>> {
	const kind = /\.(geojson|tcx|gpx)$/i.exec(file.name)?.[1].toLowerCase();
	if (!kind) throw new ImportError('Only GeoJSON, TCX, and GPX files can be used.');
	if (kind === 'geojson') return placeFrom(parseJson(await file.text()));

	const [convert, text] = await Promise.all([import('@tmcw/togeojson'), file.text()]);
	// Garmin's TCX files can start with spaces, which strict XML doesn't allow.
	const xml = new DOMParser().parseFromString(text.trim(), 'text/xml');
	if (xml.querySelector('parsererror')) throw new ImportError("That file is damaged and can't be read.");
	return routeFrom(kind === 'tcx' ? convert.tcx(xml) : convert.gpx(xml));
}
