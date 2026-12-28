import type { ModuleMetadata } from "@scodi/common";
import { Command, InvalidArgumentError } from "commander";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
	createAnalysisSubcommand,
	createAnalysisSubcommandCallback,
} from "../../src/command/analysis/AnalysisCommand.js";
import { checkEnv, initializeModules } from "../../src/module/ModuleLoader.js";
import { migrateListenerDatabase } from "../../src/module/ModuleMigration.js";
import {
	notifyListenerModules,
	startAnalysis,
} from "../../src/module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../src/module/PackageJson.js";

vi.mock("../../src/module/ModuleLoader.js", () => ({
	checkEnv: vi.fn(),
	initializeModules: vi.fn(),
}));

vi.mock("../../src/module/ModuleMigration.js", () => ({
	migrateListenerDatabase: vi.fn(),
}));

vi.mock("../../src/module/ModuleOrchestrator.js", () => ({
	notifyListenerModules: vi.fn(),
	startAnalysis: vi.fn(),
}));

// Single casts (not "as unknown as"): Mock<T> extends T, so the cast is safe.
// The explicit type parameters document the expected call signatures.
const checkEnvMock = checkEnv as Mock<(paths: string[]) => Promise<void>>;
const initializeModulesMock = initializeModules as Mock<
	(map: Map<string, PackageJsonModule>, verbose: boolean) => Promise<unknown[]>
>;
const migrateListenerDatabaseMock = migrateListenerDatabase as Mock<
	(modules: unknown[]) => Promise<void>
>;
const startAnalysisMock = startAnalysis as Mock<
	(module: unknown, config: unknown, threshold?: number) => Promise<unknown>
>;
const notifyListenerModulesMock = notifyListenerModules as Mock<
	(modules: unknown[], report: unknown) => Promise<unknown[]>
>;

const optionConfigInline = '{"url": "https://www.ipcc.ch"}';
let program: Command;

type SubcommandCallback = (
	verbose: boolean,
	config: unknown,
	threshold: number | undefined,
	listenerModulesMetadataMap: Map<string, PackageJsonModule>,
) => Promise<void>;

function createAnalysisModuleMetadata(): ModuleMetadata {
	return {
		id: "analysis",
		type: "analysis",
		name: "Scodi Test Analysis Tool",
		service: {
			name: "Test Analysis Tool",
		},
	};
}

function createListenerModulesMetadataMap(): Map<string, PackageJsonModule> {
	return new Map<string, PackageJsonModule>([
		[
			"path/to/listener1",
			{
				name: "",
				main: "",
				scodi: {
					id: "listener1",
					name: "Listener 1",
					type: "listener",
					service: { name: "Listener 1 service" },
				},
			},
		],
		[
			"path/to/listener2",
			{
				name: "",
				main: "",
				scodi: {
					id: "listener2",
					name: "Listener 2",
					type: "listener",
					service: { name: "Listener 2 service" },
				},
			},
		],
	]);
}

function createProgram(callback: SubcommandCallback): Command {
	const program = new Command();
	const analysisCommand = createAnalysisSubcommand(
		createAnalysisModuleMetadata(),
		createListenerModulesMetadataMap(),
		callback,
	);

	program.addCommand(analysisCommand);

	return program;
}

beforeEach(() => {
	program = createProgram(() => Promise.resolve());
});

it("Create an analysis command", () => {
	program.parse(["analysis", "--config", optionConfigInline], { from: "user" });

	expect(program.commands).toHaveLength(1);

	const command = program.commands[0];
	const options = command.opts();

	expect(command.name()).toBe("analysis");
	expect(Object.keys(options)).toHaveLength(2);
	expect(options).toHaveProperty("config", JSON.parse(optionConfigInline));
	expect(options).toHaveProperty("verbose", false);
});

it("Create an analysis command with the listener option", () => {
	program.parse(
		["analysis", "--config", optionConfigInline, "--threshold", "83"],
		{
			from: "user",
		},
	);

	expect(program.commands).toHaveLength(1);

	const command = program.commands[0];
	const options = command.opts();

	expect(command.name()).toBe("analysis");
	expect(Object.keys(options)).toHaveLength(3);
	expect(options).toHaveProperty("config", JSON.parse(optionConfigInline));
	expect(options).toHaveProperty("verbose", false);
	expect(options).toHaveProperty("threshold", 83);
});

it("Create an analysis command with only 1 listener modules using the --except-listeners option", () => {
	program.parse(
		[
			"analysis",
			"--config",
			optionConfigInline,
			"--except-listeners",
			"listener1",
		],
		{
			from: "user",
		},
	);

	expect(program.commands).toHaveLength(1);

	const command = program.commands[0];
	const options = command.opts();

	expect(command.name()).toBe("analysis");
	expect(Object.keys(options)).toHaveLength(3);
	expect(options).toHaveProperty("config", JSON.parse(optionConfigInline));
	expect(options).toHaveProperty("verbose", false);
	expect(options).toHaveProperty("exceptListeners", ["listener1"]);
});

it("Create an analysis command with only 1 listener modules using the --only-listeners option", () => {
	program.parse(
		[
			"analysis",
			"--config",
			optionConfigInline,
			"--only-listeners",
			"listener1",
		],
		{
			from: "user",
		},
	);

	expect(program.commands).toHaveLength(1);

	const command = program.commands[0];
	const options = command.opts();

	expect(command.name()).toBe("analysis");
	expect(Object.keys(options)).toHaveLength(3);
	expect(options).toHaveProperty("config", JSON.parse(optionConfigInline));
	expect(options).toHaveProperty("verbose", false);
	expect(options).toHaveProperty("onlyListeners", ["listener1"]);
});

describe("analysis subcommand action", () => {
	it("invokes the callback with the parsed and validated options", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await program.parseAsync(
			[
				"analysis",
				"--config",
				optionConfigInline,
				"--threshold",
				"83",
				"--verbose",
			],
			{ from: "user" },
		);

		expect(callback).toHaveBeenCalledTimes(1);
		const [verbose, config, threshold, listenerMap] = callback.mock.calls[0];
		expect(verbose).toBe(true);
		expect(config).toEqual({ url: "https://www.ipcc.ch" });
		expect(threshold).toBe(83);
		expect([...listenerMap.keys()]).toEqual([
			"path/to/listener1",
			"path/to/listener2",
		]);
	});

	it("removes the excepted listeners from the map passed to the callback", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await program.parseAsync(
			[
				"analysis",
				"--config",
				optionConfigInline,
				"--except-listeners",
				"listener1",
			],
			{ from: "user" },
		);

		expect(callback).toHaveBeenCalledTimes(1);
		const listenerMap = callback.mock.calls[0][3];
		expect([...listenerMap.keys()]).toEqual(["path/to/listener2"]);
	});

	it("keeps only the selected listeners from the map passed to the callback", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await program.parseAsync(
			[
				"analysis",
				"--config",
				optionConfigInline,
				"--only-listeners",
				"listener1",
			],
			{ from: "user" },
		);

		expect(callback).toHaveBeenCalledTimes(1);
		const listenerMap = callback.mock.calls[0][3];
		expect([...listenerMap.keys()]).toEqual(["path/to/listener1"]);
	});

	it("rejects with an InvalidArgumentError when the threshold is out of range", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await expect(
			program.parseAsync(
				["analysis", "--config", optionConfigInline, "--threshold", "101"],
				{ from: "user" },
			),
		).rejects.toBeInstanceOf(InvalidArgumentError);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when the config is missing", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await expect(
			program.parseAsync(["analysis"], { from: "user" }),
		).rejects.toBeInstanceOf(InvalidArgumentError);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when a listener id is unknown", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await expect(
			program.parseAsync(
				[
					"analysis",
					"--config",
					optionConfigInline,
					"--except-listeners",
					"unknown",
				],
				{ from: "user" },
			),
		).rejects.toBeInstanceOf(InvalidArgumentError);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when except-listeners and only-listeners are combined", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const program = createProgram(callback);

		await expect(
			program.parseAsync(
				[
					"analysis",
					"--config",
					optionConfigInline,
					"--except-listeners",
					"listener1",
					"--only-listeners",
					"listener2",
				],
				{ from: "user" },
			),
		).rejects.toBeInstanceOf(InvalidArgumentError);
		expect(callback).not.toHaveBeenCalled();
	});
});

describe("createAnalysisSubcommandCallback", () => {
	const modulePath = "/fake/cwd/node_modules/@scodi/lighthouse/";
	const packageJsonModule: PackageJsonModule = {
		name: "@scodi/lighthouse",
		main: "index.js",
		scodi: {
			id: "lighthouse",
			type: "analysis",
			name: "Scodi Lighthouse",
			service: { name: "Lighthouse" },
		},
	};

	beforeEach(() => {
		checkEnvMock.mockReset().mockResolvedValue(undefined);
		initializeModulesMock.mockReset();
		migrateListenerDatabaseMock.mockReset().mockResolvedValue(undefined);
		startAnalysisMock.mockReset();
		notifyListenerModulesMock.mockReset().mockResolvedValue([]);
	});

	it("checks the environment, initializes modules, runs analysis, and notifies listeners", async () => {
		const listenerMap = createListenerModulesMetadataMap();
		const analysisModuleInstance = { id: "lighthouse" };
		const listenerModuleInstances = [
			{ id: "listener1", notifyAnalysisDone: vi.fn() },
			{ id: "listener2", notifyAnalysisDone: vi.fn() },
		];
		const report = { analyzedUrl: "https://www.ipcc.ch" };
		initializeModulesMock
			.mockResolvedValueOnce([analysisModuleInstance])
			.mockResolvedValueOnce(listenerModuleInstances);
		startAnalysisMock.mockResolvedValue(report);

		const callback = createAnalysisSubcommandCallback(
			packageJsonModule,
			modulePath,
		);
		await callback(true, { url: "https://www.ipcc.ch" }, 83, listenerMap);

		// environment is checked for all modules
		expect(checkEnvMock).toHaveBeenCalledWith([
			modulePath,
			"path/to/listener1",
			"path/to/listener2",
		]);

		// analysis module and listener modules are initialized
		expect(initializeModulesMock).toHaveBeenCalledWith(
			new Map([[modulePath, packageJsonModule]]),
			true,
		);
		expect(initializeModulesMock).toHaveBeenCalledWith(listenerMap, true);

		// no listener module is a database listener, so no migration
		expect(migrateListenerDatabaseMock).not.toHaveBeenCalled();

		// analysis is started with the config and threshold
		expect(startAnalysisMock).toHaveBeenCalledWith(
			analysisModuleInstance,
			{ url: "https://www.ipcc.ch" },
			83,
		);

		// all listener modules are notified with the report
		expect(notifyListenerModulesMock).toHaveBeenCalledWith(
			listenerModuleInstances,
			report,
		);
	});

	it("runs database migrations when a listener module is a database listener", async () => {
		const listenerMap = createListenerModulesMetadataMap();
		const analysisModuleInstance = { id: "lighthouse" };
		const plainListener = { id: "listener1", notifyAnalysisDone: vi.fn() };
		const databaseListener = {
			id: "listener2",
			notifyAnalysisDone: vi.fn(),
			hasPendingMigrations: vi.fn(),
			runPendingMigrations: vi.fn(),
		};
		const report = { analyzedUrl: "https://www.ipcc.ch" };
		initializeModulesMock
			.mockResolvedValueOnce([analysisModuleInstance])
			.mockResolvedValueOnce([plainListener, databaseListener]);
		startAnalysisMock.mockResolvedValue(report);

		const callback = createAnalysisSubcommandCallback(
			packageJsonModule,
			modulePath,
		);
		await callback(
			false,
			{ url: "https://www.ipcc.ch" },
			undefined,
			listenerMap,
		);

		// only the database listener is migrated
		expect(migrateListenerDatabaseMock).toHaveBeenCalledWith([
			databaseListener,
		]);

		// analysis runs without a threshold
		expect(startAnalysisMock).toHaveBeenCalledWith(
			analysisModuleInstance,
			{ url: "https://www.ipcc.ch" },
			undefined,
		);

		// every listener module is notified, not only the database ones
		expect(notifyListenerModulesMock).toHaveBeenCalledWith(
			[plainListener, databaseListener],
			report,
		);
	});
});
