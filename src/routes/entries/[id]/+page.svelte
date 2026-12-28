<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import EntryLinks from '#lib/EntryLinks.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const entry = $derived(data.entry);
</script>

<svelte:head><title>{entry.title} · {SITE_TITLE}</title></svelte:head>

<nav>
	<a href="/">All entries</a>
	{#if data.isOwner}<a href="/entries/{entry.id}/edit">Edit</a>{/if}
</nav>

<article>
	<header>
		<h1>{entry.title}</h1>
		<p>{[entry.dateText, entry.hidden && 'hidden'].filter(Boolean).join(' · ')}</p>
	</header>
	<div class="body">{@html entry.html}</div>
	<EntryLinks links={entry.links} />
</article>

<style>
	nav {
		display: flex;
		justify-content: space-between;
		margin-bottom: 1.5rem;
	}

	header p {
		margin: 0.4rem 0 1.5rem;
		color: var(--muted);
	}

	.body {
		overflow-wrap: anywhere;
	}

	.body :global(img) {
		max-width: 100%;
	}

	.body :global(pre) {
		overflow-x: auto;
	}

	.body :global(blockquote) {
		margin-inline: 1.5rem;
		font-style: italic;
	}
</style>
