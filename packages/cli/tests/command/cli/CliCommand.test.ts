import type { EventEmitter } from "node:events";
import { Command } from "commander";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ownPackageJson from "../../../package.json" with { type: "json" };
import { start } from "../../../src/command/cli/CliCommand.js";
import { loadModulesMetadata } from "../../../src/module/ModuleLoader.js";
import type { PackageJsonModule } from "../../../src/module/PackageJson.js";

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

/**
 * Spy on Command.prototype.parseAsync so that the real process.argv is
 * never parsed, and capture the Command instance it is called on.
 */
function spyOnParseAsync(): { getParsedCommand: () => Command | undefined } {
	let parsedCommand: Command | undefined;

	vi.spyOn(Command.prototype, "parseAsync").mockImplementation(function (
		this: Command,
	) {
		parsedCommand = this;

		return Promise.resolve(this);
	});

	return {
		getParsedCommand: () => parsedCommand,
	};
}

beforeEach(() => {
	vi.mocked(loadModulesMetadata).mockResolvedValue([
		new Map([[analysisModulePath, analysisModule]]),
		new Map([[listenerModulePath, listenerModule]]),
		new Map([[serverModulePath, serverModule]]),
	]);
});

afterEach(() => {
	vi.restoreAllMocks();
	vi.mocked(loadModulesMetadata).mockReset();
});

describe("start", () => {
	it("creates the root command with one subcommand per analysis and server module", async () => {
		const { getParsedCommand } = spyOnParseAsync();

		const cmd = await start("/fake/cwd");

		expect(loadModulesMetadata).toHaveBeenCalledWith("/fake/cwd");
		expect(Command.prototype.parseAsync).toHaveBeenCalledTimes(1);
		expect(cmd).toBe(getParsedCommand());
		expect(cmd.version()).toBe(ownPackageJson.version);

		const commandNames = cmd.commands.map((command) => command.name());
		expect(commandNames).toEqual(["lighthouse", "api"]);
		// listener modules do not get their own subcommand
		expect(commandNames).not.toContain("mysql");
	});

	it("registers a command:* handler that errors on invalid command names", async () => {
		spyOnParseAsync();

		const cmd = await start("/fake/cwd");

		// prevent a real process.exit if the handler calls cmd.error()
		const errorSpy = vi.spyOn(cmd, "error").mockImplementation(() => {
			throw new Error("exit suppressed");
		});

		// Command extends EventEmitter at runtime, but its typings do not
		// expose the EventEmitter methods
		expect(() =>
			(cmd as unknown as EventEmitter).emit("command:*", ["unknown"], []),
		).toThrow("exit suppressed");
		expect(errorSpy).toHaveBeenCalledWith("Invalid command name.");
	});
});
