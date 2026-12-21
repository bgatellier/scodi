import { readFileSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import { cwd } from "node:process";

export function readFile(path: string): string {
	const realPath = isAbsolute(path) ? path : join(cwd(), path);

	return readFileSync(realPath, "utf8");
}
