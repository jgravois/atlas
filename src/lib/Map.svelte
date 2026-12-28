<script lang="ts">
	import type { FeatureCollection, Position } from 'geojson';
	import type { ExpressionSpecification, GeoJSONSource, LngLatBoundsLike, Map, PointLike } from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { repairBasemap } from './basemap.ts';
	import type { EntryGeometry, EntrySummary } from './types.ts';

	let { entries, selectedId }: { entries: EntrySummary[]; selectedId: number | null } = $props();

	const darkMode = new MediaQuery('prefers-color-scheme: dark');
	const theme = $derived(
		darkMode.current
			? { style: 'dark', ink: '#dce6e3', halo: '#121a19' }
			: { style: 'positron', ink: '#17302e', halo: '#fff' }
	);
	const styleUrl = $derived(`https://tiles.openfreemap.org/styles/${theme.style}`);
	// Lime needs a dark outline to stand out on the light basemap.
	const lime = '#a3e635';
	const outline = '#17302e';
	const clickable = ['pins', 'titles', 'route-targets'];

	let container: HTMLDivElement;
	let map = $state.raw<Map>();
	/** Goes up each time a basemap loads, because that clears the layers we added. */
	let styleLoads = $state(0);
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
				style: styleUrl,
				// Also applies when the theme changes the style later.
				transformStyle: (_, next) => repairBasemap(next),
				bounds: bounds(selected.length ? selected : entries),
				fitBoundsOptions: { padding: 60, maxZoom: 12 }
			});
			created.addControl(new maplibre.NavigationControl({ showCompass: false }));
			const loading = created;
			shownStyle = styleUrl;
			loading.on('style.load', () => {
				addLayers(loading);
				map = loading;
				styleLoads++;
			});
			addPointer(loading);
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

	let shownStyle: string;
	$effect(() => {
		if (!map || styleUrl === shownStyle) return;
		shownStyle = styleUrl;
		map.setStyle(styleUrl, { diff: false });
	});

	function addLayers(map: Map) {
		map.addSource('entries', { type: 'geojson', data: features(entries) });
		map.addLayer({
			id: 'route-outlines',
			type: 'line',
			source: 'entries',
			filter: ['!=', ['geometry-type'], 'Point'],
			layout: { 'line-join': 'round', 'line-cap': 'round' },
			paint: { 'line-color': outline, 'line-width': 6 }
		});
		map.addLayer({
			id: 'routes',
			type: 'line',
			source: 'entries',
			filter: ['!=', ['geometry-type'], 'Point'],
			layout: { 'line-join': 'round', 'line-cap': 'round' },
			paint: { 'line-color': lime, 'line-width': 3 }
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
			paint: {
				'circle-color': lime,
				'circle-stroke-color': outline,
				'circle-stroke-width': 2
			}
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
			paint: { 'text-color': theme.ink, 'text-halo-color': theme.halo, 'text-halo-width': 1.5 }
		});
	}

	function addPointer(map: Map) {
		const entryAt = (point: PointLike) => {
			// The layers are missing for a moment while a basemap loads.
			const layers = clickable.filter((id) => map.getLayer(id));
			return layers.length ? map.queryRenderedFeatures(point, { layers })[0] : undefined;
		};
		map.on('click', (event) => {
			const hit = entryAt(event.point);
			if (hit) goto(hit.properties.path);
		});
		map.on('mousemove', (event) => {
			map.getCanvas().style.cursor = entryAt(event.point) ? 'pointer' : '';
		});
	}

	$effect(() => {
		map?.getSource<GeoJSONSource>('entries')?.setData(features(entries));
	});

	$effect(() => {
		if (!map || !styleLoads || !map.getLayer('pins')) return;
		const selected: ExpressionSpecification = ['==', ['get', 'id'], selectedId ?? -1];
		map.setPaintProperty('pins', 'circle-radius', ['case', selected, 10, 7]);
		map.setPaintProperty('routes', 'line-width', ['case', selected, 5, 3]);
		map.setPaintProperty('route-outlines', 'line-width', ['case', selected, 8, 6]);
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

	/* MapLibre's controls only come in light colors. */
	@media (prefers-color-scheme: dark) {
		.map :global(.maplibregl-ctrl-group),
		.map :global(.maplibregl-ctrl-attrib) {
			color: var(--ink);
			background: var(--paper);
		}

		.map :global(.maplibregl-ctrl-group button + button) {
			border-color: var(--rule);
		}

		.map :global(.maplibregl-ctrl-attrib a) {
			color: inherit;
		}

		.map :global(.maplibregl-ctrl-icon),
		.map :global(.maplibregl-ctrl-attrib-button) {
			filter: invert(1);
		}
	}

	p {
		position: absolute;
		top: 0;
		margin: 1rem;
	}
</style>
