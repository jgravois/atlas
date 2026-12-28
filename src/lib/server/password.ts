import { createHash, timingSafeEqual } from 'node:crypto';

const MAX_FAILURES = 10;
const WINDOW_MS = 15 * 60 * 1000;

const digest = (text: string) => createHash('sha256').update(text).digest();

/** Checks passwords, and makes an address wait after too many wrong ones. */
export class PasswordGate {
	#failures = new Map<string, { count: number; until: number }>();

	check(
		address: string,
		attempt: string,
		password: string,
		now = Date.now()
	): 'ok' | 'wrong' | 'wait' {
		for (const [key, { until }] of this.#failures) {
			if (until <= now) this.#failures.delete(key);
		}
		const failures = this.#failures.get(address) ?? { count: 0, until: now + WINDOW_MS };
		if (failures.count >= MAX_FAILURES) return 'wait';

		// Comparing digests takes the same time however much of the password is right.
		if (timingSafeEqual(digest(attempt), digest(password))) {
			this.#failures.delete(address);
			return 'ok';
		}
		failures.count++;
		this.#failures.set(address, failures);
		return 'wrong';
	}
}
