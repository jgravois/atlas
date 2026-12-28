<script lang="ts">
	import type { Map } from 'maplibre-gl';
	import { onMount } from 'svelte';
	import type { GeoJSONStoreFeatures, TerraDraw } from 'terra-draw';
	import { useDraft, type Tool } from './draft.svelte.ts';
	import { drawable, isReshapable, parseShape, polygonToCircle, type Shape } from './shapes.ts';

	let { map, lime, outline }: { map: Map; lime: `#${string}`; outline: `#${string}` } = $props();

	const draft = useDraft();

	const tools: { tool: Tool; label: string; mode: string; hint: string }[] = [
		{ tool: 'pin', label: 'Pin', mode: 'point', hint: 'Click the spot.' },
		{
			tool: 'line',
			label: 'Line',
			mode: 'linestring',
			hint: 'Click along the way. Click the last point again to finish.'
		},
		{
			tool: 'area',
			label: 'Area',
			mode: 'polygon',
			hint: 'Click around the edge. Click the first point again to finish.'
		},
		{
			tool: 'circle',
			label: 'Circle',
			mode: 'circle',
			hint: 'Click the middle, then click again to set the size.'
		}
	];
	const modes = tools.map(({ mode }) => mode);

	let tool = $state<Tool | null>(null);
	let draw = $state.raw<TerraDraw>();
	/** The shape Terra Draw already shows, to tell its own changes from ones made elsewhere. */
	let drawn: Shape | null = null;

	const hint = $derived.by(() => {
		if (tool) return tools.find((choice) => choice.tool === tool)!.hint;
		if (!draft.shape) return 'Choose a tool to mark where it happened.';
		if (!isReshapable(draft.shape)) return 'Choose a tool to replace this route.';
		if (draft.shape.radius) return 'Drag the edge to resize it, or the inside to move it.';
		return 'Drag to adjust it, or choose a tool to start over.';
	});

	const round = (value: number) => Math.round(value * 1e6) / 1e6;

	function toShape({ geometry, properties }: GeoJSONStoreFeatures): Shape | null {
		if (geometry.type === 'Polygon' && properties.mode === 'circle') return polygonToCircle(geometry);
		const rounded = JSON.parse(JSON.stringify(geometry), (_, value) =>
			typeof value === 'number' ? round(value) : value
		);
		return parseShape(rounded, null);
	}

	/** Shows a shape for adjusting, in place of whatever was there. */
	function show(shape: Shape | null) {
		if (!draw) return;
		drawn = shape;
		draw.setMode('select');
		draw.clear();
		if (!shape || !isReshapable(shape)) return;

		const geometry = drawable(shape);
		if (geometry.type === 'MultiLineString') return;
		const mode = shape.radius ? 'circle' : geometry.type.toLowerCase();
		const properties: Record<string, string | number> = { mode };
		if (shape.radius) properties.radiusKilometers = shape.radius / 1000;
		const [result] = draw.addFeatures([{ type: 'Feature', geometry, properties }]);
		if (result.valid && result.id !== undefined) draw.selectFeature(result.id);
		else console.error('The shape could not be shown for editing:', result.reason);
	}

	function choose(next: Tool) {
		if (!draw) return;
		tool = tool === next ? null : next;
		if (tool) draw.setMode(tools.find((choice) => choice.tool === tool)!.mode);
		else show(draft.shape);
	}

	onMount(() => {
		let stopped = false;
		let created: TerraDraw | undefined;
		map.doubleClickZoom.disable();

		async function start() {
			const [terra, { TerraDrawMapLibreGLAdapter }] = await Promise.all([
				import('terra-draw'),
				import('terra-draw-maplibre-gl-adapter')
			]);
			if (stopped) return;

			const point = {
				pointColor: lime,
				pointWidth: 8,
				pointOutlineColor: outline,
				pointOutlineWidth: 2
			};
			const line = { lineStringColor: lime, lineStringWidth: 5 };
			const area = {
				fillColor: lime,
				fillOpacity: 0.25,
				outlineColor: lime,
				outlineWidth: 4
			};
			const handles = {
				selectedPointColor: lime,
				selectedPointWidth: 10,
				selectedPointOutlineColor: outline,
				selectedPointOutlineWidth: 2,
				selectedLineStringColor: lime,
				selectedLineStringWidth: 5,
				selectedPolygonColor: lime,
				selectedPolygonFillOpacity: 0.25,
				selectedPolygonOutlineColor: lime,
				selectedPolygonOutlineWidth: 4,
				selectionPointColor: '#ffffff' as const,
				selectionPointWidth: 6,
				selectionPointOutlineColor: outline,
				selectionPointOutlineWidth: 2,
				midPointColor: lime,
				midPointWidth: 4,
				midPointOutlineColor: outline,
				midPointOutlineWidth: 1
			};
			const vertices = { midpoints: true, draggable: true, deletable: true };

			created = new terra.TerraDraw({
				adapter: new TerraDrawMapLibreGLAdapter({ map }),
				modes: [
					new terra.TerraDrawPointMode({ styles: point }),
					new terra.TerraDrawLineStringMode({ styles: line }),
					new terra.TerraDrawPolygonMode({ styles: area }),
					new terra.TerraDrawCircleMode({ styles: area, drawInteraction: 'click-move-or-drag' }),
					new terra.TerraDrawSelectMode({
						styles: handles,
						// Without this, Delete would remove the shape and leave the form without one.
						keyEvents: { deselect: null, delete: null, rotate: null, scale: null },
						flags: {
							point: { feature: { draggable: true } },
							linestring: { feature: { draggable: true, coordinates: vertices } },
							polygon: { feature: { draggable: true, coordinates: vertices } },
							circle: { feature: { draggable: true, coordinates: { resizable: 'center-fixed' } } }
						}
					})
				]
			});
			created.start();
			created.on('finish', (id) => {
				// Terra Draw is still busy with this event, so change things once it is done.
				setTimeout(() => {
					if (stopped || !created?.hasFeature(id)) return;
					const feature = created.getSnapshotFeature(id)!;
					if (!modes.includes(String(feature.properties.mode))) return;
					const shape = toShape(feature);
					if (!shape) return;
					draft.shape = shape;
					if (tool) {
						tool = null;
						show(shape);
					} else {
						drawn = shape;
					}
				});
			});
			draw = created;
			show(draft.shape);
		}

		start().catch((error) => console.error('The drawing tools could not start:', error));

		return () => {
			stopped = true;
			// The basemap may have been replaced, and Terra Draw's layers with it.
			try {
				created?.stop();
			} catch {
				// Nothing is left to clean up.
			}
			map.getCanvas().style.cursor = '';
			map.doubleClickZoom.enable();
		};
	});

	// Shows shapes that come from outside, such as an imported file.
	$effect(() => {
		if (draw && draft.shape !== drawn) {
			tool = null;
			show(draft.shape);
		}
	});
</script>

<div class="toolbar">
	<div role="group" aria-label="Drawing tools">
		{#each tools as choice (choice.tool)}
			<button
				type="button"
				aria-pressed={tool === choice.tool}
				disabled={!draw}
				onclick={() => choose(choice.tool)}>{choice.label}</button
			>
		{/each}
	</div>
	<p aria-live="polite">{hint}</p>
</div>

<style>
	.toolbar {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 2;
		max-width: calc(100% - 70px);
		padding: 0.5rem;
		border: 1px solid var(--rule);
		border-radius: 6px;
		background: var(--paper);
		font-size: 0.95rem;
	}

	div[role='group'] {
		display: flex;
		flex-wrap: wrap;
		gap: 0.35rem;
	}

	button {
		padding: 0.3rem 0.75rem;
		border: 1px solid var(--muted);
		border-radius: 4px;
		background: transparent;
		color: inherit;
		font: inherit;
		cursor: pointer;
	}

	button[aria-pressed='true'] {
		border-color: var(--accent);
		background: var(--accent);
		color: var(--paper);
	}

	p {
		margin: 0.4rem 0 0;
		color: var(--muted);
		line-height: 1.35;
	}
</style>
