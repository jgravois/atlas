import { getContext, setContext } from 'svelte';
import type { Shape } from './shapes.ts';

export type Tool = 'pin' | 'line' | 'area' | 'circle';

/** The entry being written, shared by its form and the map. */
export class Draft {
	active = $state(false);
	/** The saved entry being changed, which the map leaves out in favor of the draft. */
	entryId = $state<number | null>(null);
	shape = $state.raw<Shape | null>(null);
	/** Set to make the map move to a shape. */
	focus = $state.raw<Shape | null>(null);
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
}

const key = Symbol('draft');
export const provideDraft = () => setContext(key, new Draft());
export const useDraft = () => getContext<Draft>(key);
