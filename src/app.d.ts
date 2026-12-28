import type { Account } from '#lib/types.ts';

declare global {
	namespace App {
		interface Locals {
			/** Who is signed in, or null for the public. */
			account: Account | null;
		}
	}
}

export {};
