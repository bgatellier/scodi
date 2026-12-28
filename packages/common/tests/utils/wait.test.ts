import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wait } from "../../src/utils/wait.js";

describe("wait", () => {
	beforeEach(() => {
		vi.useFakeTimers();
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it("resolves after the given duration", async () => {
		const promise = wait(30);

		// the promise should not be resolved yet
		let resolved = false;
		promise.then(() => {
			resolved = true;
		});

		await vi.advanceTimersByTimeAsync(29);
		expect(resolved).toBe(false);

		await vi.advanceTimersByTimeAsync(1);
		expect(resolved).toBe(true);
	});

	it("calls setTimeout with the given duration", async () => {
		const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");

		const promise = wait(30);
		await vi.advanceTimersByTimeAsync(30);
		await promise;

		expect(setTimeoutSpy).toHaveBeenCalledTimes(1);
		expect(setTimeoutSpy).toHaveBeenCalledWith(expect.any(Function), 30);
	});

	it("resolves immediately when duration is 0", async () => {
		const promise = wait(0);

		await vi.advanceTimersByTimeAsync(0);

		await expect(promise).resolves.toBeUndefined();
	});
});
