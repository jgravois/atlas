<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import { useDraft } from '#lib/draft.svelte.ts';
	import EntryForm from '#lib/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { form }: PageProps = $props();
	const imported = useDraft().takeImported();
</script>

<svelte:head><title>New entry · {SITE_TITLE}</title></svelte:head>

<h1>New entry</h1>
<EntryForm initial={imported} cancelHref="/" problem={form?.problem} />

<style>
	h1 {
		margin-bottom: 1.5rem;
	}
</style>
