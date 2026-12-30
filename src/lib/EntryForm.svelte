<script lang="ts">
	import { onDestroy, untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import { beforeNavigate } from '$app/navigation';
	import ChooseFile from './ChooseFile.svelte';
	import { useDraft } from './draft.svelte.ts';
	import type { Shape } from './shapes.ts';
	import type { EntryValues } from './types.ts';

	interface Props {
		/** What to start from: a saved entry, or what an imported file says. */
		initial?: Partial<EntryValues>;
		entryId?: number | null;
		action?: string;
		cancelHref: string;
		problem?: string;
	}
	let { initial = {}, entryId = null, action, cancelHref, problem }: Props = $props();

	// The form starts from these once. After that, the author's changes win.
	const start = untrack(() => initial);
	const startShape: Shape | null = start.geometry
		? { geometry: start.geometry, radius: start.radius ?? null }
		: null;

	const draft = useDraft();
	onDestroy(draft.begin(startShape, untrack(() => entryId)));

	// Bound to the form, because Svelte would put plain values back whenever something else changes.
	const fields = $state({
		title: start.title ?? '',
		startsOn: start.startsOn ?? '',
		endsOn: start.endsOn && start.endsOn !== start.startsOn ? start.endsOn : '',
		dateLabel: start.dateLabel ?? '',
		body: start.body ?? '',
		tags: (start.tags ?? []).join(', '),
		visibility: start.hidden ? 'hidden' : 'public'
	});
	let links = $state(
		(start.links ?? []).map((link) => ({ ...link, imageUrl: link.imageUrl ?? '' }))
	);
	// An imported place isn't saved yet either.
	let edited = $state(untrack(() => entryId) === null && startShape !== null);
	let saving = $state(false);
	const unsaved = $derived(edited || draft.shape !== startShape);

	beforeNavigate(({ cancel, type }) => {
		if (!unsaved || saving) return;
		// The browser asks for itself when the whole page is closing.
		if (type === 'leave' || !confirm('Leave without saving this entry?')) cancel();
	});

	const length = (meters: number) =>
		meters < 1000 ? `${Math.round(meters)} m` : `${Number((meters / 1000).toPrecision(3))} km`;

	const place = $derived.by(() => {
		if (!draft.shape) return 'Drop a GeoJSON, TCX, or GPX file on the map.';
		const { geometry, radius } = draft.shape;
		if (radius) return `Somewhere within ${length(radius)} of a point`;
		if (geometry.type === 'Point') return 'A pin';
		return geometry.type === 'Polygon' ? 'An area' : 'A route or line';
	});
</script>

<form
	method="POST"
	{action}
	oninput={() => (edited = true)}
	{@attach enhance(() => {
		saving = true;
		return async ({ result, update }) => {
			await update({ reset: false });
			if (result.type !== 'redirect') saving = false;
		};
	})}
>
	<input type="hidden" name="geometry" value={draft.shape ? JSON.stringify(draft.shape.geometry) : ''} />
	<input type="hidden" name="radius" value={draft.shape?.radius ?? ''} />

	<div class="field">
		<span class="label">Place</span>
		<p class="place">{place}</p>
		<ChooseFile label={draft.shape ? 'Use another file' : 'Choose a file'} class="text-button" />
	</div>

	<div class="field">
		<label for="title">Title <small>optional</small></label>
		<input id="title" name="title" bind:value={fields.title} />
	</div>

	<div class="dates">
		<div class="field">
			<label for="startsOn">Date</label>
			<input id="startsOn" name="startsOn" type="date" bind:value={fields.startsOn} required />
		</div>
		<div class="field">
			<label for="endsOn">Until <small>optional</small></label>
			<input id="endsOn" name="endsOn" type="date" bind:value={fields.endsOn} />
		</div>
	</div>
	<p class="help">Not sure of the day? Choose the earliest and latest it could have been.</p>

	<div class="field">
		<label for="dateLabel">Call the date <small>optional</small></label>
		<input
			id="dateLabel"
			name="dateLabel"
			bind:value={fields.dateLabel}
			placeholder="Summer 1994"
			aria-describedby="dateLabelHelp"
		/>
		<p class="help" id="dateLabelHelp">Shown instead of the dates.</p>
	</div>

	<div class="field">
		<label for="body">Story</label>
		<textarea id="body" name="body" rows="12" bind:value={fields.body} aria-describedby="bodyHelp"
		></textarea>
		<p class="help" id="bodyHelp">You can use Markdown, such as **bold** or [a link](https://…).</p>
	</div>

	<div class="field">
		<label for="tags">Tags <small>optional</small></label>
		<input
			id="tags"
			name="tags"
			bind:value={fields.tags}
			placeholder="japan, by train"
			autocapitalize="none"
			aria-describedby="tagsHelp"
		/>
		<p class="help" id="tagsHelp">Separate them with commas.</p>
	</div>

	<fieldset>
		<legend>Photos</legend>
		{#each links as link, i (link)}
			<div class="link">
				<label>
					Album or photo link
					<input name="linkUrl" type="url" placeholder="https://photos.app.goo.gl/…" bind:value={link.url} />
				</label>
				<label>
					Caption
					<input name="linkCaption" bind:value={link.caption} />
				</label>
				<label>
					<span>Image address to show here <small>optional</small></span>
					<input name="linkImageUrl" type="url" bind:value={link.imageUrl} />
				</label>
				<button
					type="button"
					class="text-button"
					onclick={() => {
						links.splice(i, 1);
						edited = true;
					}}>Remove this link</button
				>
			</div>
		{/each}
		<button
			type="button"
			class="text-button"
			onclick={() => links.push({ url: '', caption: '', imageUrl: '' })}
			>{links.length ? 'Add another link' : 'Add a link'}</button
		>
	</fieldset>

	<fieldset>
		<legend>Who can see it</legend>
		<label class="choice">
			<input type="radio" name="visibility" value="public" bind:group={fields.visibility} /> Everyone
		</label>
		<label class="choice">
			<input type="radio" name="visibility" value="hidden" bind:group={fields.visibility} /> Only me
		</label>
	</fieldset>

	{#if problem}<p class="problem" role="alert">{problem}</p>{/if}

	<div class="actions">
		<button class="button" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
		<a href={cancelHref}>Cancel</a>
	</div>
</form>

<style>
	.field,
	fieldset {
		margin: 0 0 1.25rem;
	}

	fieldset {
		padding: 0;
		border: 0;
	}

	legend {
		padding: 0;
		margin-bottom: 0.3rem;
	}

	.label,
	label {
		display: block;
	}

	.place {
		margin: 0;
		color: var(--muted);
	}

	.dates {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 0.75rem;
	}

	.dates .field {
		min-width: 0;
		margin-bottom: 0;
	}

	small,
	.help {
		color: var(--muted);
		font-size: 0.875rem;
	}

	.help {
		margin: 0.3rem 0 1.25rem;
	}

	.field .help {
		margin-bottom: 0;
	}

	.link {
		display: grid;
		gap: 0.6rem;
		margin-bottom: 1rem;
		padding-bottom: 1rem;
		border-bottom: 1px solid var(--rule);
	}

	.link .text-button {
		justify-self: start;
	}

	.choice {
		width: fit-content;
	}

	.actions {
		display: flex;
		gap: 1.25rem;
		align-items: center;
	}
</style>
