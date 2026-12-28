<script lang="ts">
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { provideDraft } from '#lib/draft.svelte.ts';
	import Map from '#lib/Map.svelte';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	provideDraft();
	const selectedId = $derived(page.data.entry?.id ?? null);
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="shell">
	<div class="map"><Map entries={data.entries} {selectedId} /></div>
	{#key page.url.pathname}
		<main>{@render children()}</main>
	{/key}
</div>

<style>
	.shell {
		display: grid;
		grid-template: 'panel map' 100dvh / minmax(22rem, 30rem) 1fr;
	}

	.map {
		position: relative;
		grid-area: map;
		min-width: 0;
	}

	main {
		grid-area: panel;
		min-width: 0;
		overflow-y: auto;
		padding: 2rem;
		border-right: 1px solid var(--rule);
	}

	/* On phones the whole page scrolls, so the map makes way for the text. */
	@media (max-width: 48rem) {
		.shell {
			display: block;
		}

		.map {
			height: 45dvh;
		}

		main {
			overflow-y: visible;
			padding: 1.25rem;
			border-right: 0;
			border-top: 1px solid var(--rule);
		}
	}
</style>
