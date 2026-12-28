import type { ModuleMetadata } from "@scodi/common";
import { Command, InvalidArgumentError } from "commander";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
	createServerSubcommand,
	createServerSubcommandCallback,
} from "../../src/command/server/ServerCommand.js";
import { checkEnv, initializeModules } from "../../src/module/ModuleLoader.js";
import { startServer } from "../../src/module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../src/module/PackageJson.js";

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
	(map: Map<string, PackageJsonModule>, verbose: boolean) => Promise<unknown[]>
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

it("Create a server command", () => {
	const moduleMetadata: ModuleMetadata = {
		id: "test-server",
		type: "server",
		name: "Scodi Test Server",
		service: {
			name: "Test Server",
		},
	};

	const optionCors = '{"origin":"http://127.0..0.1:8080/"}';
	const optionPort = 3000;

	const program = new Command();

	const serverCommand = createServerSubcommand(moduleMetadata, () =>
		Promise.resolve(),
	);

	program.addCommand(serverCommand);
	program.parse(
		["test-server", "--port", optionPort.toString(), "--cors", optionCors],
		{ from: "user" },
	);

	expect(program.commands).toHaveLength(1);

	const command = program.commands[0];
	const options = command.opts();

	expect(command.name()).toBe(moduleMetadata.id);
	expect(Object.keys(options)).toHaveLength(3);
	expect(options).toHaveProperty("cors", JSON.parse(optionCors));
	expect(options).toHaveProperty("port", optionPort);
	expect(options).toHaveProperty("verbose", false);
});

describe("server subcommand action", () => {
	const moduleMetadata: ModuleMetadata = {
		id: "test-server",
		type: "server",
		name: "Scodi Test Server",
		service: {
			name: "Test Server",
		},
	};

	function createProgram(
		callback: (verbose: boolean, port: number, cors: unknown) => Promise<void>,
	): Command {
		const program = new Command();
		program.addCommand(createServerSubcommand(moduleMetadata, callback));

		return program;
	}

	it("invokes the callback with the parsed and validated options", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await program.parseAsync(
			[
				"test-server",
				"--port",
				"8080",
				"--cors",
				'{"origin":"http://127.0.0.1:8080/"}',
				"--verbose",
			],
			{ from: "user" },
		);

		expect(callback).toHaveBeenCalledWith(true, 8080, {
			origin: "http://127.0.0.1:8080/",
		});
	});

	it("uses the default port when the --port option is not provided", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await program.parseAsync(["test-server"], { from: "user" });

		expect(callback).toHaveBeenCalledWith(false, 3000, undefined);
	});

	it("rejects with an InvalidArgumentError when the port is out of range", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await expect(
			program.parseAsync(["test-server", "--port", "70000"], {
				from: "user",
			}),
		).rejects.toBeInstanceOf(InvalidArgumentError);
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
		await callback(true, 3000, { origin: "http://127.0.0.1:8080/" });

		// the environment is checked for the server module and the analysis modules
		expect(checkEnvMock).toHaveBeenCalledWith([
			serverModulePath,
			analysisModulePath,
		]);

		// all three module groups are initialized
		expect(initializeModulesMock).toHaveBeenCalledWith(analysisMap, true);
		expect(initializeModulesMock).toHaveBeenCalledWith(listenerMap, true);
		expect(initializeModulesMock).toHaveBeenCalledWith(
			new Map([[serverModulePath, serverPackageJsonModule]]),
			true,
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
		await callback(false, 8080, undefined);

		expect(startServerMock).toHaveBeenCalledWith(
			serverModuleInstance,
			[],
			[],
			8080,
			undefined,
		);
	});
});
