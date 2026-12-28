<script lang="ts">
	import { SITE_TITLE } from '$app/env/public';
	import EntryForm from '#lib/EntryForm.svelte';
	import type { PageProps } from './$types';

	let { data, form }: PageProps = $props();
</script>

<svelte:head><title>Edit entry · {SITE_TITLE}</title></svelte:head>

<h1>Edit entry</h1>
<EntryForm
	initial={data.values}
	entryId={data.id}
	action="?/save"
	cancelHref="/entries/{data.id}"
	problem={form?.problem}
/>

<form
	method="POST"
	action="?/delete"
	onsubmit={(event) => {
		if (!confirm("Delete this entry? You can't undo this.")) event.preventDefault();
	}}
>
	<button class="text-button">Delete this entry</button>
</form>

<style>
	h1 {
		margin-bottom: 1.5rem;
	}

	form {
		margin-top: 2rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--rule);
	}
</style>
