import type { Log, ModuleMetadata } from "@scodi/common";
import { type CAC, cac } from "cac";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";
import {
	createAnalysisSubcommand,
	createAnalysisSubcommandCallback,
} from "../../src/command/analysis/AnalysisCommand.js";
import { InvalidArgumentError } from "../../src/error/InvalidArgumentError.js";
import { checkEnv, initializeModules } from "../../src/module/ModuleLoader.js";
import { migrateListenerDatabase } from "../../src/module/ModuleMigration.js";
import {
	notifyListenerModules,
	startAnalysis,
} from "../../src/module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../src/module/PackageJson.js";
import { buildArgv } from "../helpers.js";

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
	(map: Map<string, PackageJsonModule>, log: Log) => Promise<unknown[]>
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

type SubcommandCallback = (
	log: Log,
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

function createCli(callback: SubcommandCallback): CAC {
	const cli = cac("scodi");
	createAnalysisSubcommand(
		cli,
		createAnalysisModuleMetadata(),
		createListenerModulesMetadataMap(),
		callback,
	);

	return cli;
}

let cli: CAC;

beforeEach(() => {
	cli = createCli(() => Promise.resolve());
});

it("Create an analysis command", () => {
	cli.parse(buildArgv(["analysis", "--config", optionConfigInline]), {
		run: false,
	});

	expect(cli.commands).toHaveLength(1);
	expect(cli.matchedCommand?.name).toBe("analysis");
	// cac applies the default value of the log option
	expect(cli.options.log).toBe("normal");
	// the config value is kept raw: it is parsed in the command action
	expect(cli.options.config).toBe(optionConfigInline);
});

it("Create an analysis command with the threshold option", () => {
	cli.parse(
		buildArgv([
			"analysis",
			"--config",
			optionConfigInline,
			"--threshold",
			"83",
		]),
		{ run: false },
	);

	expect(cli.matchedCommand?.name).toBe("analysis");
	expect(cli.options.log).toBe("normal");
	expect(cli.options.config).toBe(optionConfigInline);
	// cac converts numeric-looking values to numbers while parsing
	expect(cli.options.threshold).toBe(83);
});

it("Create an analysis command with the --except-listeners option", () => {
	cli.parse(
		buildArgv([
			"analysis",
			"--config",
			optionConfigInline,
			"--except-listeners",
			"listener1",
		]),
		{ run: false },
	);

	expect(cli.matchedCommand?.name).toBe("analysis");
	expect(cli.options.log).toBe("normal");
	expect(cli.options.exceptListeners).toBe("listener1");
});

it("Create an analysis command with the --only-listeners option", () => {
	cli.parse(
		buildArgv([
			"analysis",
			"--config",
			optionConfigInline,
			"--only-listeners",
			"listener1",
		]),
		{ run: false },
	);

	expect(cli.matchedCommand?.name).toBe("analysis");
	expect(cli.options.log).toBe("normal");
	expect(cli.options.onlyListeners).toBe("listener1");
});

describe("analysis subcommand action", () => {
	it("invokes the callback with the parsed and validated options", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--threshold",
				"83",
				"--log",
				"verbose",
			]),
			{ run: false },
		);
		await cli.runMatchedCommand();

		expect(callback).toHaveBeenCalledTimes(1);
		const [log, config, threshold, listenerMap] = callback.mock.calls[0];
		expect(log).toBe("verbose");
		expect(config).toEqual({ url: "https://www.ipcc.ch" });
		expect(threshold).toBe(83);
		expect([...listenerMap.keys()]).toEqual([
			"path/to/listener1",
			"path/to/listener2",
		]);
	});

	it("removes the excepted listeners from the map passed to the callback", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--except-listeners",
				"listener1",
			]),
			{ run: false },
		);
		await cli.runMatchedCommand();

		expect(callback).toHaveBeenCalledTimes(1);
		const listenerMap = callback.mock.calls[0][3];
		expect([...listenerMap.keys()]).toEqual(["path/to/listener2"]);
	});

	it("keeps only the selected listeners from the map passed to the callback", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--only-listeners",
				"listener1",
			]),
			{ run: false },
		);
		await cli.runMatchedCommand();

		expect(callback).toHaveBeenCalledTimes(1);
		const listenerMap = callback.mock.calls[0][3];
		expect([...listenerMap.keys()]).toEqual(["path/to/listener1"]);
	});

	it("rejects with an InvalidArgumentError when the threshold is out of range", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--threshold",
				"101",
			]),
			{ run: false },
		);

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when the config is missing", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(buildArgv(["analysis"]), { run: false });

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when the config is invalid", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(buildArgv(["analysis", "--config", "not-a-file-nor-json"]), {
			run: false,
		});

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when the log is invalid", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--log",
				"invalid",
			]),
			{ run: false },
		);

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when a listener id is unknown", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--except-listeners",
				"unknown",
			]),
			{ run: false },
		);

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
		expect(callback).not.toHaveBeenCalled();
	});

	it("rejects with an InvalidArgumentError when except-listeners and only-listeners are combined", async () => {
		const callback = vi.fn().mockResolvedValue(undefined);
		const cli = createCli(callback);

		cli.parse(
			buildArgv([
				"analysis",
				"--config",
				optionConfigInline,
				"--except-listeners",
				"listener1",
				"--only-listeners",
				"listener2",
			]),
			{ run: false },
		);

		await expect(cli.runMatchedCommand()).rejects.toBeInstanceOf(
			InvalidArgumentError,
		);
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
		await callback("verbose", { url: "https://www.ipcc.ch" }, 83, listenerMap);

		// environment is checked for all modules
		expect(checkEnvMock).toHaveBeenCalledWith([
			modulePath,
			"path/to/listener1",
			"path/to/listener2",
		]);

		// analysis module and listener modules are initialized
		expect(initializeModulesMock).toHaveBeenCalledWith(
			new Map([[modulePath, packageJsonModule]]),
			"verbose",
		);
		expect(initializeModulesMock).toHaveBeenCalledWith(listenerMap, "verbose");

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
			"normal",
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
