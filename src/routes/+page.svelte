<script lang="ts">
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>atlas</title></svelte:head>

<h1>atlas</h1>

{#if data.entries.length}
	<ol>
		{#each data.entries as entry (entry.id)}
			<li>
				<a href="/{entry.username}/{entry.id}">{entry.title}</a>
				<span>{entry.dateText}</span>
			</li>
		{/each}
	</ol>
{:else}
	<p>No entries yet.</p>
{/if}

<style>
	ol {
		margin: 1.5rem 0 0;
		padding: 0;
		list-style: none;
	}

	li {
		padding: 0.75rem 0;
		border-top: 1px solid var(--rule);
	}

	a {
		display: block;
		font-size: 1.15rem;
		line-height: 1.35;
	}

	span {
		color: var(--muted);
		font-size: 0.95rem;
	}
</style>
