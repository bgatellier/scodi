import { mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function buildArgv(args: string[]): string[] {
	return ["node", "scodi", ...args];
}

const createdTempDirs: string[] = [];

export function createTempDir(
	prefix: string,
	trailingSeparator = true,
): string {
	const dir = mkdtempSync(join(tmpdir(), prefix));
	createdTempDirs.push(dir);

	return trailingSeparator ? `${dir}/` : dir;
}

export async function cleanupTempDirs(): Promise<void> {
	await Promise.all(
		createdTempDirs
			.splice(0)
			.map((dir) => rm(dir, { recursive: true, force: true })),
	);
}
