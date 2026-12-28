declare global {
	namespace App {
		interface Locals {
			/** Whether the journal's owner is signed in. Everyone else is the public. */
			isOwner: boolean;
		}
	}
}

export {};
