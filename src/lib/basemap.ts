import type { StyleSpecification } from 'maplibre-gl';

/**
 * Corrects mistakes in OpenFreeMap's styles that fill the console with warnings.
 * Once they are fixed upstream, this changes nothing and can be removed.
 */
export function repairBasemap(style: StyleSpecification): StyleSpecification {
	const layers = style.layers.map((layer) => {
		// The dark style's forest texture doesn't exist, so use the layer's plain color.
		if (layer.type === 'fill' && layer.paint?.['fill-pattern'] === 'wood-pattern') {
			const { 'fill-pattern': _, ...paint } = layer.paint;
			return { ...layer, paint };
		}
		if (layer.type !== 'symbol') return layer;

		let json = JSON.stringify(layer);
		// The dark style misspells the name of its town marker.
		json = json.replaceAll('"circle-11"', '"circle_11"');
		// Roads without a number have no length to compare. 99 leaves them out, as before.
		if (layer.filter) {
			const filter = JSON.stringify(layer.filter);
			json = json.replace(filter, () =>
				filter.replaceAll(
					/(?<!"coalesce",)\["get","ref_length"\]/g,
					'["coalesce",["get","ref_length"],99]'
				)
			);
		}
		return JSON.parse(json) as typeof layer;
	});
	return { ...style, layers };
}

/** Leaves out states and provinces when zoomed out, where the dark style crowds the map with them. */
export function quietBasemap(style: StyleSpecification): StyleSpecification {
	const layers = style.layers.map((layer) =>
		layer.id === 'place_state' ? { ...layer, minzoom: 4 } : layer
	);
	return { ...style, layers };
}
