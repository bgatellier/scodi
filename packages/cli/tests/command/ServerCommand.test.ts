import type { Log, ModuleMetadata } from "@scodi/common";
import { type CAC, cac } from "cac";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
	createServerSubcommand,
	createServerSubcommandCallback,
} from "../../src/command/server/ServerCommand.js";
import { InvalidArgumentError } from "../../src/error/InvalidArgumentError.js";
import { checkEnv, initializeModules } from "../../src/module/ModuleLoader.js";
import { startServer } from "../../src/module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../src/module/PackageJson.js";
import { buildArgv } from "../helpers.js";

vi.mock("../../src/module/ModuleLoader.js", () => ({
	checkEnv: vi.fn(),
	initializeModules: vi.fn(),
}));

vi.mock("../../src/module/ModuleOrchestrator.js", () => ({
	startServer: vi.fn(),
}));

// Single casts (not "as unknown as"): Mock<T> extends T, so the cast is safe.
const checkEnvMock = checkEnv as Mock<(paths: string[]) => Promise<void>>;
const initializeModulesMock = initializeModules as Mock<
	(map: Map<string, PackageJsonModule>, log: Log) => Promise<unknown[]>
>;
const startServerMock = startServer as Mock<
	(
		serverModule: unknown,
		analysisModules: unknown[],
		listenerModules: unknown[],
		port: number,
		cors?: unknown,
	) => Promise<void>
>;

const moduleMetadata: ModuleMetadata = {
	id: "test-server",
	type: "server",
	name: "Scodi Test Server",
	service: {
		name: "Test Server",
	},
};

function createCli(
	callback: (log: Log, port: number, cors: unknown) => Promise<void>,
): CAC {
	const cli = cac("scodi");
	createServerSubcommand(cli, moduleMetadata, callback);

	return cli;
}

it("Create a server command", () => {
	const optionCors = '{"origin":"http://127.0..0.1:8080/"}';
	const cli = createCli(() => Promise.resolve());

	cli.parse(
		buildArgv(["test-server", "--port", "3000", "--cors", optionCors]),
		{ run: false },
	);

	expect(cli.commands).toHaveLength(1);
	expect(cli.matchedCommand?.name).toBe(moduleMetadata.id);
	// cac applies the default value of the log option
	expect(cli.options.log).toBe("normal");
	// cac converts numeric-looking values to numbers while parsing
	expect(cli.options.port).toBe(3000);
	// the cors value is kept raw: it is parsed in the command action
	expect(cli.options.cors).toBe(optionCors);
});

describe("server subcommand action", () => {
	it("invokes the callback with the parsed and validated options", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"test-server",
				"--port",
				"8080",
				"--cors",
				'{"origin":"http://127.0.0.1:8080/"}',
				"--log",
				"verbose",
			]),
			{ run: false },
		);
		await cli.runMatchedCommand();

		expect(callback).toHaveBeenCalledWith("verbose", 8080, {
			origin: "http://127.0.0.1:8080/",
		});
	});

	it("uses the default port when the --port option is not provided", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(buildArgv(["test-server"]), { run: false });
		await cli.runMatchedCommand();

		expect(callback).toHaveBeenCalledWith("normal", 3000, undefined);
	});

	it("rejects with an InvalidArgumentError when the port is out of range", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(buildArgv(["test-server", "--port", "70000"]), { run: false });

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when the port is not a number", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(buildArgv(["test-server", "--port", "abc"]), { run: false });

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});
});

describe("createServerSubcommandCallback", () => {
	const serverModulePath = "/fake/cwd/node_modules/@scodi/api/";
	const serverPackageJsonModule: PackageJsonModule = {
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
	const analysisPackageJsonModule: PackageJsonModule = {
		name: "@scodi/lighthouse",
		main: "index.js",
		scodi: {
			id: "lighthouse",
			type: "analysis",
			name: "Scodi Lighthouse",
			service: { name: "Lighthouse" },
		},
	};
	const listenerModulePath = "/fake/cwd/node_modules/@scodi/mysql/";
	const listenerPackageJsonModule: PackageJsonModule = {
		name: "@scodi/mysql",
		main: "index.js",
		scodi: {
			id: "mysql",
			type: "listener:database",
			name: "Scodi MySQL",
			service: { name: "MySQL" },
		},
	};

	beforeEach(() => {
		checkEnvMock.mockReset().mockResolvedValue(undefined);
		initializeModulesMock.mockReset();
		startServerMock.mockReset().mockResolvedValue(undefined);
	});

	it("checks the environment, initializes all modules, and starts the server", async () => {
		const analysisMap = new Map([
			[analysisModulePath, analysisPackageJsonModule],
		]);
		const listenerMap = new Map([
			[listenerModulePath, listenerPackageJsonModule],
		]);
		const analysisModuleInstance = { id: "lighthouse" };
		const listenerModuleInstance = { id: "mysql" };
		const serverModuleInstance = { id: "api" };
		initializeModulesMock
			.mockResolvedValueOnce([analysisModuleInstance])
			.mockResolvedValueOnce([listenerModuleInstance])
			.mockResolvedValueOnce([serverModuleInstance]);

		const callback = createServerSubcommandCallback(
			serverPackageJsonModule,
			serverModulePath,
			analysisMap,
			listenerMap,
		);
		await callback("verbose", 3000, { origin: "http://127.0.0.1:8080/" });

		// the environment is checked for the server module and the analysis modules
		expect(checkEnvMock).toHaveBeenCalledWith([
			serverModulePath,
			analysisModulePath,
		]);

		// all three module groups are initialized
		expect(initializeModulesMock).toHaveBeenCalledWith(analysisMap, "verbose");
		expect(initializeModulesMock).toHaveBeenCalledWith(listenerMap, "verbose");
		expect(initializeModulesMock).toHaveBeenCalledWith(
			new Map([[serverModulePath, serverPackageJsonModule]]),
			"verbose",
		);

		// the server is started with all modules and the given options
		expect(startServerMock).toHaveBeenCalledWith(
			serverModuleInstance,
			[analysisModuleInstance],
			[listenerModuleInstance],
			3000,
			{ origin: "http://127.0.0.1:8080/" },
		);
	});

	it("passes an undefined cors option when none is provided", async () => {
		const serverModuleInstance = { id: "api" };
		initializeModulesMock
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce([serverModuleInstance]);

		const callback = createServerSubcommandCallback(
			serverPackageJsonModule,
			serverModulePath,
			new Map(),
			new Map(),
		);
		await callback("normal", 8080, undefined);

		expect(startServerMock).toHaveBeenCalledWith(
			serverModuleInstance,
			[],
			[],
			8080,
			undefined,
		);
	});
});
