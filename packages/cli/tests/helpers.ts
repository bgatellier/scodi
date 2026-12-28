import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Build a fake process.argv from CLI arguments, for cac's parse()
 * which expects the full argv (it slices the first 2 entries).
 */
export function buildArgv(args: string[]): string[] {
	return ["node", "scodi", ...args];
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
