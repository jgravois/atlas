<script lang="ts">
	import type { FeatureCollection, Position } from 'geojson';
	import type { ExpressionSpecification, GeoJSONSource, LngLatBoundsLike, Map } from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import type { EntryGeometry, EntrySummary } from './types.ts';

	let { entries, selectedId }: { entries: EntrySummary[]; selectedId: number | null } = $props();

	const style = 'https://tiles.openfreemap.org/styles/positron';
	const overprint = '#a3195b';
	const ink = '#17302e';

	let container: HTMLDivElement;
	let map = $state.raw<Map>();
	let failed = $state(false);

	function positions(geometry: EntryGeometry): Position[] {
		if (geometry.type === 'Point') return [geometry.coordinates];
		return geometry.type === 'LineString' ? geometry.coordinates : geometry.coordinates.flat();
	}

	function bounds(shown: EntrySummary[]): LngLatBoundsLike | undefined {
		let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
		for (const [lng, lat] of shown.flatMap((entry) => positions(entry.geometry))) {
			west = Math.min(west, lng);
			south = Math.min(south, lat);
			east = Math.max(east, lng);
			north = Math.max(north, lat);
		}
		return west === Infinity ? undefined : [west, south, east, north];
	}

	/** Each entry gets a pin, and routes get a line too, so they can be found when zoomed out. */
	function features(shown: EntrySummary[]): FeatureCollection {
		return {
			type: 'FeatureCollection',
			features: shown.flatMap(({ id, username, title, geometry }) => {
				const properties = { id, title, path: `/${username}/${id}` };
				const pin = { type: 'Point' as const, coordinates: positions(geometry)[0] };
				return [
					...(geometry.type === 'Point' ? [] : [{ type: 'Feature' as const, properties, geometry }]),
					{ type: 'Feature' as const, properties, geometry: pin }
				];
			})
		};
	}

	onMount(() => {
		let removed = false;
		let created: Map | undefined;

		async function start() {
			const [maplibre, worker] = await Promise.all([
				import('maplibre-gl'),
				import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url')
			]);
			if (removed) return;
			maplibre.setWorkerUrl(worker.default);

			const selected = entries.filter((entry) => entry.id === selectedId);
			created = new maplibre.Map({
				container,
				style,
				bounds: bounds(selected.length ? selected : entries),
				fitBoundsOptions: { padding: 60, maxZoom: 12 }
			});
			created.addControl(new maplibre.NavigationControl({ showCompass: false }));
			const loading = created;
			loading.once('style.load', () => {
				addLayers(loading);
				map = loading;
			});
		}

		start().catch((error) => {
			console.error(error);
			failed = true;
		});

		return () => {
			removed = true;
			created?.remove();
		};
	});

	function addLayers(map: Map) {
		map.addSource('entries', { type: 'geojson', data: features(entries) });
		map.addLayer({
			id: 'routes',
			type: 'line',
			source: 'entries',
			filter: ['!=', ['geometry-type'], 'Point'],
			layout: { 'line-join': 'round', 'line-cap': 'round' },
			paint: { 'line-color': overprint, 'line-width': 3 }
		});
		// A wide, invisible line that is easier to click than the visible one.
		map.addLayer({
			id: 'route-targets',
			type: 'line',
			source: 'entries',
			filter: ['!=', ['geometry-type'], 'Point'],
			paint: { 'line-width': 18, 'line-opacity': 0 }
		});
		map.addLayer({
			id: 'pins',
			type: 'circle',
			source: 'entries',
			filter: ['==', ['geometry-type'], 'Point'],
			paint: { 'circle-color': overprint, 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 }
		});
		map.addLayer({
			id: 'titles',
			type: 'symbol',
			source: 'entries',
			filter: ['==', ['geometry-type'], 'Point'],
			layout: {
				'text-field': ['get', 'title'],
				'text-font': ['Noto Sans Regular'],
				'text-size': 13,
				'text-variable-anchor': ['left', 'right', 'top', 'bottom'],
				'text-radial-offset': 1,
				'text-justify': 'auto'
			},
			paint: { 'text-color': ink, 'text-halo-color': '#fff', 'text-halo-width': 1.5 }
		});

		const layers = ['pins', 'titles', 'route-targets'];
		map.on('click', (event) => {
			const [hit] = map.queryRenderedFeatures(event.point, { layers });
			if (hit) goto(hit.properties.path);
		});
		map.on('mousemove', (event) => {
			const hit = map.queryRenderedFeatures(event.point, { layers }).length > 0;
			map.getCanvas().style.cursor = hit ? 'pointer' : '';
		});
	}

	$effect(() => {
		map?.getSource<GeoJSONSource>('entries')?.setData(features(entries));
	});

	$effect(() => {
		if (!map) return;
		const selected: ExpressionSpecification = ['==', ['get', 'id'], selectedId ?? -1];
		map.setPaintProperty('pins', 'circle-radius', ['case', selected, 10, 7]);
		map.setPaintProperty('routes', 'line-width', ['case', selected, 5, 3]);
	});

	let shownId: number | null | undefined;
	$effect(() => {
		if (!map) return;
		const previous = shownId;
		shownId = selectedId;
		// The map already opens in the right place, so only move for later changes.
		if (previous === undefined || selectedId === null || previous === selectedId) return;

		const entry = entries.find((entry) => entry.id === selectedId);
		if (!entry) return;
		// Routes zoom to fit. Pins stay wide enough to show where in the world they are.
		const maxZoom = Math.max(map.getZoom(), entry.geometry.type === 'Point' ? 9 : 12);
		// MapLibre skips the animation for people who prefer reduced motion.
		map.fitBounds(bounds([entry])!, { padding: 60, maxZoom });
	});
</script>

<div class="map" bind:this={container} role="region" aria-label="Map of entries"></div>
{#if failed}
	<p>The map couldn't load. You can still open entries from the list.</p>
{/if}

<style>
	.map {
		width: 100%;
		height: 100%;
	}

	p {
		position: absolute;
		top: 0;
		margin: 1rem;
	}
</style>
