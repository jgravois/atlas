<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import type { EntryLink } from './types.ts';

	let { links }: { links: EntryLink[] } = $props();

	// Image URLs on other sites can stop working, so a broken one leaves just the link.
	const broken = new SvelteSet<string>();

	function watchImage(url: string) {
		return (img: HTMLImageElement) => {
			const fail = () => broken.add(url);
			// The image may have failed before this code ran.
			if (img.complete && img.naturalWidth === 0) fail();
			img.addEventListener('error', fail);
			return () => img.removeEventListener('error', fail);
		};
	}
</script>

{#each links as link}
	<p>
		<a href={link.url} rel="noopener">
			{#if link.imageUrl && !broken.has(link.imageUrl)}
				<img
					src={link.imageUrl}
					alt=""
					referrerpolicy="no-referrer"
					{@attach watchImage(link.imageUrl)}
				/>
			{/if}
			{link.caption || link.url}
		</a>
	</p>
{/each}

<style>
	p {
		margin: 1.5rem 0 0;
		overflow-wrap: anywhere;
	}

	img {
		display: block;
		width: 100%;
		margin-bottom: 0.4rem;
	}
</style>
