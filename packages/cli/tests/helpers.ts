import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Option } from "commander";

/**
 * Call the argParser of a Commander Option directly, so that parse-time
 * errors are thrown to the test instead of being handled by Commander
 * (which would call process.exit).
 *
 * Commander's parseArg signature is `<T>(value: string, previous: T) => T`.
 * On a fresh parse, Commander passes `undefined` as the previous value.
 * The argParser callbacks in this codebase ignore the previous value,
 * so passing `undefined` is safe.
 */
export function parseArg<T = unknown>(option: Option, value: string): T {
	if (option.parseArg === undefined) {
		throw new Error("The option has no argParser");
	}

	return option.parseArg(value, undefined as T);
}

/** Temporary directories created by the tests, removed by cleanupTempDirs(). */
const createdTempDirs: string[] = [];

/**
 * Create a temporary directory which path ends with a separator,
 * as the ModuleLoader functions concatenate the path and the filename.
 *
 * The directory is NOT automatically removed. Call cleanupTempDirs()
 * in an afterEach hook to remove all directories created so far.
 */
export function createTempDir(
	prefix: string,
	trailingSeparator = true,
): string {
	const dir = mkdtempSync(join(tmpdir(), prefix));
	createdTempDirs.push(dir);

	return trailingSeparator ? `${dir}/` : dir;
}

/**
 * Remove all temporary directories created by createTempDir() so far.
 * Register this in an afterEach hook in each test file that uses createTempDir().
 */
export async function cleanupTempDirs(): Promise<void> {
	await Promise.all(
		createdTempDirs
			.splice(0)
			.map((dir) => rm(dir, { recursive: true, force: true })),
	);
}
