<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import EntryLinks from '#lib/EntryLinks.svelte';
	import { tagHref } from '#lib/tags.ts';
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
	{#if entry.tags.length}
		<ul aria-label="Tags">
			{#each entry.tags as tag (tag)}<li><a href={tagHref(tag)}>{tag}</a></li>{/each}
		</ul>
	{/if}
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

	ul {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 2rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.95rem;
	}

	li a {
		display: block;
		padding: 0.1rem 0.7rem;
		border: 1px solid var(--rule);
		border-radius: 1rem;
		overflow-wrap: anywhere;
		text-decoration: none;
	}

	li a:hover {
		border-color: currentColor;
	}
</style>
