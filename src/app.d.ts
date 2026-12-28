declare global {
	namespace App {
		interface Locals {
			/** The logged-in account's id, or null for the public. */
			viewer: number | null;
		}
	}
}

export {};
