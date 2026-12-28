import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ownPackageJson from "../../../package.json" with { type: "json" };
import { start } from "../../../src/command/cli/CliCommand.js";
import { loadModulesMetadata } from "../../../src/module/ModuleLoader.js";
import type { PackageJsonModule } from "../../../src/module/PackageJson.js";
import { buildArgv } from "../../helpers.js";

vi.mock("../../../src/module/ModuleLoader.js", async (importOriginal) => {
	const actual =
		await importOriginal<
			typeof import("../../../src/module/ModuleLoader.js")
		>();

	return {
		...actual,
		loadModulesMetadata: vi.fn(),
	};
});

const analysisModule: PackageJsonModule = {
	name: "@scodi/lighthouse",
	main: "index.js",
	scodi: {
		id: "lighthouse",
		type: "analysis",
		name: "Scodi Lighthouse",
		service: { name: "Lighthouse" },
	},
};

const listenerModule: PackageJsonModule = {
	name: "@scodi/mysql",
	main: "index.js",
	scodi: {
		id: "mysql",
		type: "listener:database",
		name: "Scodi MySQL",
		service: { name: "MySQL" },
	},
};

const serverModule: PackageJsonModule = {
	name: "@scodi/api",
	main: "index.js",
	scodi: {
		id: "api",
		type: "server",
		name: "Scodi API",
		service: { name: "API" },
	},
};

const analysisModulePath = "/fake/cwd/node_modules/@scodi/lighthouse/";
const listenerModulePath = "/fake/cwd/node_modules/@scodi/mysql/";
const serverModulePath = "/fake/cwd/node_modules/@scodi/api/";

let consoleInfoSpy: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
	vi.mocked(loadModulesMetadata).mockResolvedValue([
		new Map([[analysisModulePath, analysisModule]]),
		new Map([[listenerModulePath, listenerModule]]),
		new Map([[serverModulePath, serverModule]]),
	]);

	// mute the help and version outputs of cac
	consoleInfoSpy = vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.mocked(loadModulesMetadata).mockReset();
});

describe("start", () => {
	it("creates the CLI with one subcommand per analysis and server module", async () => {
		const cli = await start("/fake/cwd", buildArgv([]));

		expect(loadModulesMetadata).toHaveBeenCalledWith("/fake/cwd");

		const commandNames = cli.commands.map((command) => command.name);
		expect(commandNames).toEqual(["lighthouse", "api"]);
		// listener modules do not get their own subcommand
		expect(commandNames).not.toContain("mysql");
	});

	it("sets the CLI version from the package.json", async () => {
		const cli = await start("/fake/cwd", buildArgv([]));

		expect(cli.globalCommand.versionNumber).toBe(ownPackageJson.version);
	});

	it("displays the global help when no command is given", async () => {
		await start("/fake/cwd", buildArgv([]));

		expect(consoleInfoSpy).toHaveBeenCalledWith(
			expect.stringContaining("Usage:"),
		);
	});

	it("throws when the command name is invalid", async () => {
		await expect(start("/fake/cwd", buildArgv(["unknown"]))).rejects.toThrow(
			"Invalid command name.",
		);
	});

	it("displays the version when --version is passed", async () => {
		await start("/fake/cwd", buildArgv(["--version"]));

		expect(consoleInfoSpy).toHaveBeenCalledWith(
			expect.stringContaining(ownPackageJson.version),
		);
	});

	it("displays the version when -V is passed (not -v, which is the verbose flag)", async () => {
		await start("/fake/cwd", buildArgv(["-V"]));

		expect(consoleInfoSpy).toHaveBeenCalledWith(
			expect.stringContaining(ownPackageJson.version),
		);
	});
});
