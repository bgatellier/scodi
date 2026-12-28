import type { SpawnSyncReturns } from "node:child_process";
import { spawnSync } from "node:child_process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../../src/logger/logger.js";
import { getPuppeteerBrowserExecutablePath } from "../../src/utils/puppeteer.js";

vi.mock("node:child_process", async (importOriginal) => {
	const actual = await importOriginal<typeof import("node:child_process")>();
	return {
		...actual,
		spawnSync: vi.fn(),
	};
});

class CustomError extends Error {}

/**
 * Build a spawnSync result the way the real one behaves:
 * - error is only set when the process cannot be spawned at all
 *   (then status is null),
 * - a script failure shows up as a non-zero status with the stack
 *   trace in stderr, and no error field.
 */
const spawnResult = (
	stdout: string,
	options: { status?: number | null; stderr?: string; error?: Error } = {},
): SpawnSyncReturns<string> =>
	({
		pid: 42,
		output: [null, stdout, options.stderr ?? ""],
		stdout,
		stderr: options.stderr ?? "",
		status: options.error ? null : (options.status ?? 0),
		signal: null,
		...(options.error ? { error: options.error } : {}),
	}) as SpawnSyncReturns<string>;

afterEach(() => {
	vi.restoreAllMocks();
	vi.mocked(spawnSync).mockReset();
});

describe("getPuppeteerBrowserExecutablePath", () => {
	it("returns the trimmed stdout of the puppeteer executable path command", () => {
		vi.mocked(spawnSync).mockReturnValue(
			spawnResult("/cache/puppeteer/chrome/linux-120/chrome\n"),
		);

		const path = getPuppeteerBrowserExecutablePath(
			"/node/modules",
			CustomError,
			"normal",
		);

		expect(path).toBe("/cache/puppeteer/chrome/linux-120/chrome");
		expect(spawnSync).toHaveBeenCalledWith(
			process.execPath,
			["-e", "console.log(require('puppeteer').executablePath())"],
			{ cwd: "/node/modules", encoding: "utf-8" },
		);
	});

	it("logs the browser path when the log is verbose", () => {
		const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => {});
		vi.mocked(spawnSync).mockReturnValue(spawnResult("/cache/chrome\n"));

		getPuppeteerBrowserExecutablePath("/node/modules", CustomError, "verbose");

		expect(infoSpy).toHaveBeenCalledWith("Browser path: /cache/chrome");
	});

	it("does not log the browser path when the log is normal", () => {
		const infoSpy = vi.spyOn(logger, "info").mockImplementation(() => {});
		vi.mocked(spawnSync).mockReturnValue(spawnResult("/cache/chrome\n"));

		getPuppeteerBrowserExecutablePath("/node/modules", CustomError, "normal");

		expect(infoSpy).not.toHaveBeenCalled();
	});

	it("throws the given error class with the original cause when the process cannot be spawned", () => {
		const cause = new Error("root cause");
		vi.mocked(spawnSync).mockReturnValue(
			spawnResult("", { error: new Error("spawn failed", { cause }) }),
		);

		let thrown: unknown;
		try {
			getPuppeteerBrowserExecutablePath("/node/modules", CustomError, "normal");
		} catch (error) {
			thrown = error;
		}

		expect(thrown).toBeInstanceOf(CustomError);
		expect((thrown as Error).message).toBe("spawn failed");
		expect((thrown as Error).cause).toBe(cause);
	});

	it("throws the given error class with the stderr output when the command exits with a non-zero status", () => {
		// the realistic failure: the -e script throws because
		// require('puppeteer') cannot be resolved from nodeModulesCwd
		vi.mocked(spawnSync).mockReturnValue(
			spawnResult("", {
				status: 1,
				stderr: "Error: Cannot find module 'puppeteer'",
			}),
		);

		let thrown: unknown;
		try {
			getPuppeteerBrowserExecutablePath("/node/modules", CustomError, "normal");
		} catch (error) {
			thrown = error;
		}

		expect(thrown).toBeInstanceOf(CustomError);
		expect((thrown as Error).message).toContain(
			"Cannot find module 'puppeteer'",
		);
	});
});
