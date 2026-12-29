<script lang="ts">
	import { useDraft } from './draft.svelte.ts';

	/** The class sets whether it looks like a button or a link. */
	let { label, class: look }: { label: string; class: 'button' | 'text-button' } = $props();

	const draft = useDraft();
</script>

<label>
	<span class={look}>{label}</span>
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

<style>
	label {
		position: relative;
	}

	/* Hidden from sight, but still reachable by keyboard. */
	input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		padding: 0;
		opacity: 0;
	}

	label:focus-within span {
		outline: 2px solid var(--accent);
		outline-offset: 3px;
	}
</style>
