<script lang="ts">
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import { provideDraft } from '#lib/draft.svelte.ts';
	import Map from '#lib/Map.svelte';
	import { tagFrom, withTag } from '#lib/tags.ts';
	import '../app.css';
	import type { LayoutProps } from './$types';

	let { data, children }: LayoutProps = $props();
	const draft = provideDraft();
	const selectedId = $derived(page.data.entry?.id ?? null);
	const isHome = $derived(page.route.id === '/');
	const entries = $derived(withTag(data.entries, isHome ? tagFrom(page.url) : null));
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
</svelte:head>

<div class="shell">
	<div class="map"><Map {entries} {selectedId} {isHome} canImport={data.isOwner} /></div>
	{#key page.url.pathname}
		<main>
			{#if draft.importProblem}
				<p class="problem" role="alert">
					{draft.importProblem}
					<button class="text-button" onclick={() => (draft.importProblem = null)}>Dismiss</button>
				</p>
			{/if}
			{@render children()}
		</main>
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
