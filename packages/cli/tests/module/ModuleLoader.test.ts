import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnvironmentError } from "../../src/error/EnvironmentError.js";
import { checkEnv } from "../../src/module/ModuleLoader.js";

/**
 * checkEnv loads schemas with a dynamic import(), so test modules must exist
 * on disk. They are created inside the OS temp directory and reference
 * valibot through an absolute file URL, computed once from this package.
 */
const valibotUrl = new URL(
	"../../node_modules/valibot/dist/index.mjs",
	import.meta.url,
).href;

const schemaModule = (source: string) =>
	`import * as v from "${valibotUrl}";\n${source}\n`;

const urlSchema = (variable: string) =>
	schemaModule(
		`export const envSchema = v.object({\n` +
			`\t${variable}: v.pipe(v.string(), v.url()),\n` +
			`});`,
	);

let root: string;

beforeEach(async () => {
	root = await mkdtemp(join(tmpdir(), "scodi-checkenv-"));
});

afterEach(async () => {
	vi.unstubAllEnvs();
	for (const name of Object.keys(process.env)) {
		if (name.startsWith("SCODI_TEST_")) {
			delete process.env[name];
		}
	}
	await rm(root, { recursive: true, force: true });
});

async function makeModule(
	name: string,
	files: Record<string, string>,
): Promise<string> {
	const modulePath = `${join(root, name)}/`;
	for (const [relativePath, content] of Object.entries(files)) {
		const absolutePath = join(modulePath, relativePath);
		await mkdir(dirname(absolutePath), { recursive: true });
		await writeFile(absolutePath, content);
	}
	return modulePath;
}

describe("checkEnv", () => {
	it("resolves when no module is given", async () => {
		await expect(checkEnv([])).resolves.toBeUndefined();
	});

	it("skips modules without an env schema file", async () => {
		const modulePath = await makeModule("empty", {});

		await expect(checkEnv([modulePath])).resolves.toBeUndefined();
	});

	it("resolves when required variables are valid", async () => {
		vi.stubEnv("SCODI_TEST_URL", "https://www.ipcc.ch");
		const modulePath = await makeModule("valid", {
			"lib/envSchema.js": urlSchema("SCODI_TEST_URL"),
		});

		await expect(checkEnv([modulePath])).resolves.toBeUndefined();
	});

	it("throws an EnvironmentError when a required variable is missing", async () => {
		const modulePath = await makeModule("missing", {
			"lib/envSchema.js": urlSchema("SCODI_TEST_URL"),
		});

		const promise = checkEnv([modulePath]);

		await expect(promise).rejects.toBeInstanceOf(EnvironmentError);
		await expect(promise).rejects.toThrow(
			"Missing environment variable: SCODI_TEST_URL",
		);
	});

	it("throws when the schema file does not export envSchema", async () => {
		const modulePath = await makeModule("no-export", {
			"lib/envSchema.js": schemaModule("export const somethingElse = 1;"),
		});

		await expect(checkEnv([modulePath])).rejects.toThrow(
			"must export a valibot schema named `envSchema`",
		);
	});

	it("loads default values from .env.default before validating", async () => {
		const modulePath = await makeModule("defaults", {
			".env.default": "SCODI_TEST_URL=https://www.ipcc.ch\n",
			"lib/envSchema.js": urlSchema("SCODI_TEST_URL"),
		});

		await expect(checkEnv([modulePath])).resolves.toBeUndefined();
		expect(process.env.SCODI_TEST_URL).toBe("https://www.ipcc.ch");
	});

	it("validates every module against its own schema", async () => {
		vi.stubEnv("SCODI_TEST_URL", "https://www.ipcc.ch");
		const validPath = await makeModule("valid", {
			"lib/envSchema.js": urlSchema("SCODI_TEST_URL"),
		});
		const invalidPath = await makeModule("invalid", {
			"lib/envSchema.js": urlSchema("SCODI_TEST_OTHER"),
		});

		await expect(checkEnv([validPath, invalidPath])).rejects.toThrow(
			"Missing environment variable: SCODI_TEST_OTHER",
		);
	});

	// Note: the cache-busting query parameter on the schema import cannot be
	// tested here: vitest's module runner ignores import query strings and
	// serves repeat imports from its own cache. The behavior was verified
	// against plain Node.js, where a rewritten schema is re-imported.
});
