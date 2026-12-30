<script lang="ts">
	import type { FeatureCollection, Position } from 'geojson';
	import type { ExpressionSpecification, GeoJSONSource, Map, MapOptions, PointLike } from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { onMount } from 'svelte';
	import { MediaQuery } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { useDraft } from './draft.svelte.ts';
	import { quietBasemap, repairBasemap } from './basemap.ts';
	import { boundsOf, drawable, pinPosition, positionsOf, type Shape } from './shapes.ts';
	import type { EntryGeometry, EntrySummary } from './types.ts';

	interface Props {
		entries: EntrySummary[];
		selectedId: number | null;
		/** Whether this is the landing page, which shows the whole globe. */
		isHome: boolean;
		/** Whether files can be dropped here. */
		canImport: boolean;
	}
	let { entries, selectedId, isHome, canImport }: Props = $props();

	const draft = useDraft();
	const DRAFT_ID = -1;
	/** What the map shows: while writing, the draft stands in for the entry being changed. */
	const shown = $derived.by((): EntrySummary[] => {
		if (!draft.active) return entries;
		const others = entries.filter((entry) => entry.id !== draft.entryId);
		if (!draft.shape) return others;
		return [...others, { ...draft.shape, id: DRAFT_ID, title: '', dateText: null, hidden: false, tags: [] }];
	});

	const darkMode = new MediaQuery('prefers-color-scheme: dark');
	const theme = $derived(darkMode.current ? 'dark' : 'positron');
	const styleUrl = $derived(`https://tiles.openfreemap.org/styles/${theme}`);
	// Lime needs a dark outline to stand out on the light basemap.
	const lime = '#a3e635';
	const outline = '#17302e';
	const clickable = ['pins', 'route-targets', 'areas'];

	let container: HTMLDivElement;
	let map = $state.raw<Map>();
	/** Goes up each time a basemap loads, because that clears the layers we added. */
	let styleLoads = $state(0);
	let failed = $state(false);
	let dropping = $state(false);

	const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files') ?? false;

	/** A file that misses the map would otherwise replace the page, and any unsaved writing. */
	function guard(event: DragEvent) {
		if (canImport && hasFiles(event)) event.preventDefault();
	}

	function drop(event: DragEvent) {
		dropping = false;
		if (canImport && hasFiles(event)) draft.importFiles(event.dataTransfer!.files);
	}

	/** How far to zoom in on a shape at most. A lone pin needs its surroundings to make sense. */
	const closest = (shape: Shape) => (drawable(shape).type === 'Point' ? 9 : 15);

	/** Each entry gets a pin, and lines and areas are drawn too. Pins are for finding them when zoomed out. */
	function features(list: EntrySummary[]): FeatureCollection {
		return {
			type: 'FeatureCollection',
			features: list.flatMap((entry) => {
				const geometry = drawable(entry);
				const properties = {
					id: entry.id,
					path: `/entries/${entry.id}`,
					pinUntil: pinUntil(geometry)
				};
				const pin = { type: 'Point' as const, coordinates: pinPosition(geometry) };
				return [
					...(geometry.type === 'Point' ? [] : [{ type: 'Feature' as const, properties, geometry }]),
					{ type: 'Feature' as const, properties, geometry: pin }
				];
			})
		};
	}

	const maxZoom = 24;
	/** The zoom at which a line or area is big enough to see without a pin. */
	function pinUntil(geometry: EntryGeometry): number {
		if (geometry.type === 'Point') return maxZoom;
		const [west, south, east, north] = boundsOf(positionsOf(geometry));
		// The map stretches north to south, more so farther from the equator.
		const height = (north - south) / Math.cos((((south + north) / 2) * Math.PI) / 180);
		const size = Math.max(east - west, height, 1e-9);
		return Math.min(maxZoom, Math.log2((40 * 360) / (512 * size)));
	}
	const pinOpacity = [
		'step',
		['zoom'],
		1,
		...Array.from({ length: maxZoom }, (_, zoom) => [
			zoom,
			['case', ['<', ['get', 'pinUntil'], zoom], 0, 1]
		]).flat()
	] as unknown as ExpressionSpecification;

	/** The whole globe, turned so that a place faces the front. */
	function globeView([lng, lat]: Position) {
		const diameter = 0.85 * Math.min(container.clientWidth, container.clientHeight);
		// At a given zoom, the globe is bigger the farther its center is from the equator.
		const zoom = Math.log2((diameter * Math.PI * Math.cos((lat * Math.PI) / 180)) / 512);
		return { center: [lng, lat] as [number, number], zoom };
	}

	/** Shows the selected entry, or else the globe with the newest entry in front. */
	function openingView(): Partial<MapOptions> {
		const selected = entries.find((entry) => entry.id === selectedId);
		if (!selected) {
			// The newest entry comes first.
			return globeView(entries.length ? pinPosition(drawable(entries[0])) : [0, 20]);
		}
		return {
			bounds: boundsOf(positionsOf(drawable(selected))),
			fitBoundsOptions: { padding: 60, maxZoom: closest(selected) }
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

			created = new maplibre.Map({
				container,
				style: styleUrl,
				// Also applies when the theme changes the style later.
				transformStyle: (_, next) => ({ ...quietBasemap(repairBasemap(next)), projection: { type: 'globe' } }),
				...openingView()
			});
			created.addControl(new maplibre.NavigationControl({ showCompass: false }));
			const loading = created;
			shownStyle = styleUrl;
			wasHome = isHome;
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
		map.addSource('entries', { type: 'geojson', data: features(shown) });
		map.addLayer({
			id: 'areas',
			type: 'fill',
			source: 'entries',
			filter: ['==', ['geometry-type'], 'Polygon'],
			paint: { 'fill-color': lime, 'fill-opacity': 0.2 }
		});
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
				'circle-stroke-width': 2,
				'circle-opacity': pinOpacity,
				'circle-stroke-opacity': pinOpacity
			}
		});
	}

	function addPointer(map: Map) {
		const entryAt = (point: PointLike) => {
			// The layers are missing for a moment while a basemap loads.
			const layers = clickable.filter((id) => map.getLayer(id));
			return layers.length ? map.queryRenderedFeatures(point, { layers })[0] : undefined;
		};
		map.on('click', (event) => {
			if (draft.active) return;
			const hit = entryAt(event.point);
			if (hit) goto(hit.properties.path);
		});
		map.on('mousemove', (event) => {
			if (draft.active) return;
			map.getCanvas().style.cursor = entryAt(event.point) ? 'pointer' : '';
		});
	}

	$effect(() => {
		map?.getSource<GeoJSONSource>('entries')?.setData(features(shown));
	});

	$effect(() => {
		if (!map || !styleLoads || !map.getLayer('pins')) return;
		const selected: ExpressionSpecification = ['==', ['get', 'id'], draft.active ? DRAFT_ID : (selectedId ?? 0)];
		map.setPaintProperty('pins', 'circle-radius', ['case', selected, 10, 7]);
		map.setPaintProperty('routes', 'line-width', ['case', selected, 5, 3]);
		map.setPaintProperty('route-outlines', 'line-width', ['case', selected, 8, 6]);
	});

	function fit(shape: Shape) {
		map!.fitBounds(boundsOf(positionsOf(drawable(shape))), {
			animate: false,
			padding: 60,
			maxZoom: Math.max(map!.getZoom(), closest(shape))
		});
	}

	$effect(() => {
		if (map && draft.shape) fit(draft.shape);
	});

	let wasHome: boolean;
	$effect(() => {
		if (!map) return;
		if (isHome && !wasHome) map.jumpTo(globeView(map.getCenter().toArray()));
		wasHome = isHome;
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
		// Routes and areas zoom to fit. Pins stay wide enough to show where in the world they are.
		fit(entry);
	});
</script>

<svelte:window ondragover={guard} ondrop={guard} />

<div
	class="map"
	bind:this={container}
	role="region"
	aria-label="Map of entries"
	ondragover={(event) => (dropping = canImport && hasFiles(event))}
	ondragleave={() => (dropping = false)}
	ondrop={drop}
></div>
{#if dropping}
	<div class="drop">
		<span>{draft.active ? 'Drop to use this place' : 'Drop to start a new entry'}</span>
	</div>
{/if}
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

	.drop {
		position: absolute;
		inset: 0;
		z-index: 3;
		display: grid;
		place-items: center;
		border: 4px dashed var(--accent);
		/* Lets the file land on the map underneath. */
		pointer-events: none;
	}

	.drop span {
		padding: 0.6rem 1rem;
		border-radius: 6px;
		background: var(--paper);
	}

	p {
		position: absolute;
		top: 0;
		margin: 1rem;
	}
</style>
