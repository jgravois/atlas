<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import ChooseFile from '#lib/ChooseFile.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>{SITE_TITLE}</title></svelte:head>

<h1>{SITE_TITLE}</h1>

{#if data.isOwner}
	<div class="write">
		<ChooseFile label="New entry" class="button" />
		<p>Choose a GeoJSON, TCX, or GPX file, or drop one on the map.</p>
	</div>
{/if}

{#if data.entries.length}
	<ol>
		{#each data.entries as entry (entry.id)}
			<li>
				<a href="/entries/{entry.id}">{entry.title}</a>
				<span>{[entry.dateText, entry.hidden && 'hidden'].filter(Boolean).join(' · ')}</span>
			</li>
		{/each}
	</ol>
{:else}
	<p>No entries yet.</p>
{/if}

<footer>
	{#if data.isOwner}
		<form method="POST" action="/logout"><button class="text-button">Sign out</button></form>
	{:else}
		<a href="/login">Sign in</a>
	{/if}
</footer>

<style>
	.write {
		margin: 1.25rem 0 0;
	}

	.write p {
		margin: 0.75rem 0 0;
		color: var(--muted);
		font-size: 0.95rem;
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
