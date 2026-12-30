<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import { page } from '$app/state';
	import ChooseFile from '#lib/ChooseFile.svelte';
	import { tagFrom, withTag } from '#lib/tags.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const tag = $derived(tagFrom(page.url));
	const entries = $derived(withTag(data.entries, tag));
</script>

<svelte:head><title>{tag ? `${tag} · ${SITE_TITLE}` : SITE_TITLE}</title></svelte:head>

<h1>{SITE_TITLE}</h1>

{#if data.isOwner}
	<div class="write">
		<ChooseFile label="New entry" class="button" />
		<p>Choose a GeoJSON, TCX, or GPX file, or drop one on the map.</p>
	</div>
{/if}

{#if tag}
	<p class="filter">Tagged <strong>{tag}</strong> <a href="/">Show all</a></p>
{/if}

{#if entries.length}
	<ol>
		{#each entries as entry (entry.id)}
			<li>
				<a href="/entries/{entry.id}">{entry.title}</a>
				<span>{[entry.dateText, entry.hidden && 'hidden'].filter(Boolean).join(' · ')}</span>
			</li>
		{/each}
	</ol>
{:else}
	<p>{tag ? 'No entries have this tag.' : 'No entries yet.'}</p>
{/if}

{#if data.isOwner}
	<footer>
		<form method="POST" action="/logout"><button class="text-button">Sign out</button></form>
	</footer>
{/if}

<style>
	.write {
		margin: 1.25rem 0 0;
	}

	.write p {
		margin: 0.75rem 0 0;
		color: var(--muted);
		font-size: 0.95rem;
	}

	.filter {
		margin: 1.5rem 0 0;
		overflow-wrap: anywhere;
	}

	.filter a {
		margin-left: 0.75rem;
	}

	ol {
		margin: 1.5rem 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		padding: 0.75rem 0;
		border-top: 1px solid var(--rule);
	}

	li a {
		display: block;
		font-size: 1.15rem;
		line-height: 1.35;
	}

	span {
		color: var(--muted);
		font-size: 0.95rem;
	}

	footer {
		margin-top: 2rem;
		color: var(--muted);
		font-size: 0.95rem;
	}
</style>
