import { mkdirSync, writeFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { logger, Module, type ModuleMetadata } from "@scodi/common";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EnvironmentError } from "../../src/error/EnvironmentError.js";
import {
	checkEnv,
	initializeModules,
	loadFiles,
	loadModulesMetadata,
} from "../../src/module/ModuleLoader.js";
import type { PackageJsonModule } from "../../src/module/PackageJson.js";
import { cleanupTempDirs, createTempDir } from "../helpers.js";

afterEach(cleanupTempDirs);

// Keep the real @scodi/common exports (the fixture modules extend the real
// Module class, like the real scodi modules do) and mock only the logger:
// it avoids spawning a pino transport worker and allows asserting the logs.
vi.mock("@scodi/common", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@scodi/common")>();

	return {
		...actual,
		logger: {
			info: vi.fn(),
			error: vi.fn(),
		},
	};
});

describe("checkEnv", () => {
	/**
	 * checkEnv loads schemas with a dynamic import(), so test modules must exist
	 * on disk. They are created inside the OS temp directory and reference
	 * valibot through its resolved entry point, so the node_modules layout
	 * does not matter.
	 */
	const valibotUrl = import.meta.resolve("valibot");

	const schemaModule = (source: string) =>
		`import * as v from "${valibotUrl}";\n${source}\n`;

	const urlSchema = (variable: string) =>
		schemaModule(
			`export const envSchema = v.object({\n` +
				`\t${variable}: v.pipe(v.string(), v.url()),\n` +
				`});`,
		);

	let root: string;

	beforeEach(() => {
		root = createTempDir("scodi-checkenv-", false);
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		for (const name of Object.keys(process.env)) {
			if (name.startsWith("SCODI_TEST_")) {
				delete process.env[name];
			}
		}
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

	it("throws a plain Error when the schema file does not export envSchema", async () => {
		const modulePath = await makeModule("no-export", {
			"lib/envSchema.js": schemaModule("export const somethingElse = 1;"),
		});

		const error = await checkEnv([modulePath]).then(
			() => null,
			(caught: unknown) => caught,
		);

		expect(error).toBeInstanceOf(Error);
		expect(error).not.toBeInstanceOf(EnvironmentError);
		expect((error as Error).message).toContain(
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

	it("does not report the validation issues of a previous call", async () => {
		const modulePath = await makeModule("stale", {
			"lib/envSchema.js": urlSchema("SCODI_TEST_STALE"),
		});

		await expect(checkEnv([modulePath])).rejects.toBeInstanceOf(
			EnvironmentError,
		);

		// once the environment is fixed, the same call must resolve:
		// the issues of the previous call must not have been kept
		vi.stubEnv("SCODI_TEST_STALE", "https://www.ipcc.ch");
		await expect(checkEnv([modulePath])).resolves.toBeUndefined();
	});

	// Note: the cache-busting query parameter on the schema import cannot be
	// tested here: vitest's module runner ignores import query strings and
	// serves repeat imports from its own cache. The behavior was verified
	// against plain Node.js, where a rewritten schema is re-imported.
});

const fixturesModulesDir = fileURLToPath(
	new URL("../fixtures/modules/", import.meta.url),
);

function createListenerModulesMap(): Map<string, PackageJsonModule> {
	// note: the scodi metadata are inlined as object literals because the
	// PackageJsonModule type expects JsonValue compatible values, and
	// interfaces (unlike object literal types) have no implicit index signature
	return new Map<string, PackageJsonModule>([
		[
			`${fixturesModulesDir}first/`,
			{
				name: "@scodi/first",
				main: "index.js",
				scodi: {
					id: "first",
					type: "listener",
					name: "First module",
					service: { name: "First service" },
				},
			},
		],
		[
			`${fixturesModulesDir}second/`,
			{
				name: "@scodi/second",
				main: "index.js",
				scodi: {
					id: "second",
					type: "listener",
					name: "Second module",
					service: { name: "Second service" },
				},
			},
		],
	]);
}

beforeEach(() => {
	vi.clearAllMocks();
});

describe("loadFiles", () => {
	it("reads the existing files and skips the missing ones", async () => {
		const existingDir = createTempDir("scodi-loadfiles-");
		const missingDir = createTempDir("scodi-loadfiles-");
		writeFileSync(`${existingDir}package.json`, '{"name": "existing"}');

		const contents = await loadFiles([existingDir, missingDir], "package.json");

		expect(contents).toEqual(['{"name": "existing"}']);
	});

	it("reads multiple files in order", async () => {
		const firstDir = createTempDir("scodi-loadfiles-");
		const secondDir = createTempDir("scodi-loadfiles-");
		writeFileSync(`${firstDir}file.txt`, "first");
		writeFileSync(`${secondDir}file.txt`, "second");

		await expect(loadFiles([firstDir, secondDir], "file.txt")).resolves.toEqual(
			["first", "second"],
		);
	});

	it("returns an empty array when no file exists", async () => {
		const dir = createTempDir("scodi-loadfiles-");

		await expect(loadFiles([dir], "package.json")).resolves.toEqual([]);
	});
});

describe("initializeModules", () => {
	it("imports the modules and calls initialize with the scodi metadata and the log", async () => {
		const modules = await initializeModules(
			createListenerModulesMap(),
			"normal",
		);

		// the results are returned in the same order as the map entries,
		// and are genuine Module instances like the real scodi modules
		expect(modules).toHaveLength(2);
		for (const module of modules) {
			expect(module).toBeInstanceOf(Module);
		}
		expect(modules).toEqual([
			{
				id: "first",
				name: "First module",
				service: { name: "First service" },
				log: "normal",
			},
			{
				id: "second",
				name: "Second module",
				service: { name: "Second service" },
				log: "normal",
			},
		]);
		expect(logger.info).not.toHaveBeenCalled();
	});

	it("logs the imported modules and their initialization when the log is verbose", async () => {
		const modules = await initializeModules(
			createListenerModulesMap(),
			"verbose",
		);

		// ModuleLoader logs the import, and each module constructor logs
		// its own initialization (as the real scodi modules do)
		expect(logger.info).toHaveBeenCalledWith(
			"Importing modules first, second...",
		);
		expect(logger.info).toHaveBeenCalledWith("Modules first, second imported.");
		expect(logger.info).toHaveBeenCalledWith("First module initialized.");
		expect(logger.info).toHaveBeenCalledWith("Second module initialized.");
		expect(modules).toEqual([
			{
				id: "first",
				name: "First module",
				service: { name: "First service" },
				log: "verbose",
			},
			{
				id: "second",
				name: "Second module",
				service: { name: "Second service" },
				log: "verbose",
			},
		]);
	});
});

describe("loadModulesMetadata", () => {
	it("splits the @scodi/* modules by scodi type, excluding cli, common and foreign packages", async () => {
		const cwd = createTempDir("scodi-loadmodules-", false);

		writeFileSync(
			join(cwd, "package.json"),
			JSON.stringify({
				name: "fake-app",
				dependencies: {
					"@scodi/lighthouse": "1.0.0",
					"@scodi/observatory": "1.0.0",
					"@scodi/api": "1.0.0",
					"@scodi/cli": "0.2.0",
					"@scodi/common": "1.0.0",
					"left-pad": "1.0.0",
				},
				devDependencies: {
					"@scodi/mysql": "1.0.0",
					// duplicate of a dependency: must not be loaded twice
					"@scodi/lighthouse": "1.0.0",
				},
			}),
		);

		const writeModule = (
			name: string,
			id: string,
			type: ModuleMetadata["type"],
		) => {
			const moduleDir = join(cwd, "node_modules", name);
			mkdirSync(moduleDir, { recursive: true });
			writeFileSync(
				join(moduleDir, "package.json"),
				JSON.stringify({
					name,
					main: "index.js",
					scodi: {
						id,
						type,
						name: `Scodi ${id}`,
						service: { name: `${id} service` },
					},
				}),
			);
		};
		writeModule("@scodi/lighthouse", "lighthouse", "analysis");
		writeModule("@scodi/observatory", "observatory", "listener");
		writeModule("@scodi/mysql", "mysql", "listener:database");
		writeModule("@scodi/api", "api", "server");

		const [analysisModulesMap, listenerModulesMap, serverModulesMap] =
			await loadModulesMetadata(cwd);

		const lighthousePath = `${cwd}/node_modules/@scodi/lighthouse/`;
		const observatoryPath = `${cwd}/node_modules/@scodi/observatory/`;
		const mysqlPath = `${cwd}/node_modules/@scodi/mysql/`;
		const apiPath = `${cwd}/node_modules/@scodi/api/`;

		expect([...analysisModulesMap.keys()]).toEqual([lighthousePath]);
		expect([...listenerModulesMap.keys()]).toEqual([
			observatoryPath,
			mysqlPath,
		]);
		expect([...serverModulesMap.keys()]).toEqual([apiPath]);

		expect(analysisModulesMap.get(lighthousePath)?.scodi.id).toBe("lighthouse");
		expect(listenerModulesMap.get(observatoryPath)?.scodi.type).toBe(
			"listener",
		);
		expect(listenerModulesMap.get(mysqlPath)?.scodi.type).toBe(
			"listener:database",
		);
		expect(serverModulesMap.get(apiPath)?.scodi.id).toBe("api");
		expect(serverModulesMap.get(apiPath)?.main).toBe("index.js");
	});
});
