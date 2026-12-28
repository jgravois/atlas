import { getContext, setContext } from 'svelte';
import { goto } from '$app/navigation';
import { ImportError, readRouteFile } from './import-route.ts';
import type { Shape } from './shapes.ts';
import type { EntryValues } from './types.ts';

export type Tool = 'pin' | 'line' | 'area' | 'circle';

/** The entry being written, shared by its form and the map. */
export class Draft {
	active = $state(false);
	/** The saved entry being changed, which the map leaves out in favor of the draft. */
	entryId = $state<number | null>(null);
	shape = $state.raw<Shape | null>(null);
	/** Set to make the map move to a shape. */
	focus = $state.raw<Shape | null>(null);
	/** Why the last file couldn't be imported. */
	importProblem = $state<string | null>(null);
	#imported: Partial<EntryValues> | undefined;
	#current = 0;

	/** Returns a function that ends this draft, unless another has begun since. */
	begin(shape: Shape | null, entryId: number | null = null): () => void {
		const id = ++this.#current;
		this.active = true;
		this.entryId = entryId;
		this.place(shape);
		return () => {
			if (id !== this.#current) return;
			this.active = false;
			this.entryId = null;
			this.shape = null;
			this.focus = null;
		};
	}

	/** Sets the shape and moves the map to it. */
	place(shape: Shape | null): void {
		this.shape = shape;
		this.focus = shape;
	}

	/** Starts an entry from a ride file, or gives its route to the entry being written. */
	async importFiles(files: Iterable<File>): Promise<void> {
		this.importProblem = null;
		try {
			const [file, ...others] = files;
			if (!file) return;
			if (others.length) throw new ImportError('Import one file at a time.');
			const values = await readRouteFile(file);
			if (this.active) {
				this.place({ geometry: values.geometry!, radius: null });
			} else {
				this.#imported = values;
				await goto('/entries/new');
			}
		} catch (error) {
			if (!(error instanceof ImportError)) console.error(error);
			this.importProblem =
				error instanceof ImportError ? error.message : "That file couldn't be imported.";
		}
	}

	/** Hands over what was imported, once. */
	takeImported(): Partial<EntryValues> | undefined {
		const values = this.#imported;
		this.#imported = undefined;
		return values;
	}
}

const key = Symbol('draft');
export const provideDraft = () => setContext(key, new Draft());
export const useDraft = () => getContext<Draft>(key);
