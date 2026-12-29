<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import { useDraft } from '#lib/draft.svelte.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const draft = useDraft();
</script>

<svelte:head><title>{SITE_TITLE}</title></svelte:head>

<h1>{SITE_TITLE}</h1>

{#if data.isOwner}
	<div class="write">
		<a class="button" href="/entries/new">New entry</a>
		<label>
			Or drop a GeoJSON, TCX, or GPX file on the map, or
			<span class="text-button">choose one</span>
			<input
				type="file"
				accept=".geojson,.tcx,.gpx"
				onchange={({ currentTarget }) => {
					draft.importFiles([...(currentTarget.files ?? [])]);
					// Lets the same file be chosen again.
					currentTarget.value = '';
				}}
			/>
		</label>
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

	.write label {
		display: block;
		margin-top: 0.75rem;
		color: var(--muted);
		font-size: 0.95rem;
	}

	/* Hidden from sight, but still reachable by keyboard. */
	.write input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		padding: 0;
		opacity: 0;
	}

	.write label:focus-within span {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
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
