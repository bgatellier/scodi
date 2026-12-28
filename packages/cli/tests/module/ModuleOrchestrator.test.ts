import type {
	Config,
	GenericReport,
	ModuleAnalysisInterface,
	ModuleListenerInterface,
	ModuleServerInterface,
	Result,
} from "@scodi/common";
import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
	notifyListenerModules,
	startAnalysis,
	startServer,
} from "../../src/module/ModuleOrchestrator.js";

const { oraMock, spinnerMock } = vi.hoisted(() => ({
	oraMock: vi.fn(),
	spinnerMock: {
		start: vi.fn(),
		succeed: vi.fn(),
		fail: vi.fn(),
	},
}));

vi.mock("ora", () => ({
	default: oraMock,
}));

/**
 * Build a complete GenericReport<Result> mock using a class so that
 * grade and normalizedGrade are real getters, matching the interface contract.
 */
class MockReport implements GenericReport<Result> {
	analyzedUrl = "https://www.ipcc.ch";
	date = new Date("2024-01-01T00:00:00.000Z");
	inputs = { config: {} };
	result: Result = {};
	service = { name: "Scodi CLI" };
	resultUrl?: string;

	private _grade = "B";
	private _normalizedGrade = 50;
	private _isThresholdReached: () => boolean | undefined = () => undefined;

	get grade(): string {
		return this._grade;
	}

	get normalizedGrade(): number {
		return this._normalizedGrade;
	}

	displayGrade(): string {
		return `${this._grade} (${this._normalizedGrade}/100)`;
	}

	isThresholdReached(): boolean | undefined {
		return this._isThresholdReached();
	}

	setThresholdReached(fn: () => boolean | undefined): this {
		this._isThresholdReached = fn;
		return this;
	}

	setResultUrl(url: string | undefined): this {
		this.resultUrl = url;
		return this;
	}
}

function createReport(): MockReport {
	return new MockReport();
}

function createAnalysisModule(
	startAnalysisImpl: ModuleAnalysisInterface<
		Config,
		GenericReport<Result>
	>["startAnalysis"],
): ModuleAnalysisInterface<Config, GenericReport<Result>> {
	return {
		id: "test-analysis-tool",
		name: "Scodi Test Analysis Tool",
		service: { name: "Test Analysis Tool" },
		verbose: false,
		startAnalysis: startAnalysisImpl,
	};
}

function createListenerModule(
	notifyAnalysisDone: ModuleListenerInterface["notifyAnalysisDone"],
): ModuleListenerInterface {
	return {
		id: "test-listener",
		name: "Scodi Test Listener",
		service: { name: "Test Listener" },
		verbose: false,
		notifyAnalysisDone,
	};
}

function createServerModule(
	fastifyInstance: FastifyInstance,
): ModuleServerInterface {
	return {
		id: "test-server",
		name: "Scodi Test Server",
		service: { name: "Test Server" },
		verbose: false,
		createServer: vi.fn().mockResolvedValue(fastifyInstance),
	};
}

/**
 * Create a minimal FastifyInstance mock with only the methods used by
 * startServer: listen() and log.error().
 *
 * FastifyInstance is an external library type with 70+ properties.
 * A double cast is unavoidable here: the mock intentionally implements
 * only the subset of the interface that startServer touches.
 */
function createFastifyMock(
	listenImpl: () => Promise<unknown>,
): FastifyInstance {
	return {
		listen: vi.fn(listenImpl),
		log: { error: vi.fn() },
	} as unknown as FastifyInstance;
}

beforeEach(() => {
	vi.clearAllMocks();
	oraMock.mockReturnValue(spinnerMock);
});

describe("notifyListenerModules", () => {
	it("notifies every listener module with the report and returns the results", async () => {
		const report = createReport();
		const firstListener = createListenerModule(
			vi.fn().mockResolvedValue("first-result"),
		);
		const secondListener = createListenerModule(
			vi.fn().mockResolvedValue("second-result"),
		);

		const results = await notifyListenerModules(
			[firstListener, secondListener],
			report,
		);

		expect(firstListener.notifyAnalysisDone).toHaveBeenCalledWith(report);
		expect(secondListener.notifyAnalysisDone).toHaveBeenCalledWith(report);
		expect(results).toEqual(["first-result", "second-result"]);
	});

	it("rejects when any listener fails, propagating the original error", async () => {
		const report = createReport();
		const error = new Error("listener failed");
		const failingListener = createListenerModule(
			vi.fn().mockRejectedValue(error),
		);
		const okListener = createListenerModule(vi.fn().mockResolvedValue("ok"));

		await expect(
			notifyListenerModules([okListener, failingListener], report),
		).rejects.toBe(error);
	});
});

describe("startAnalysis", () => {
	beforeEach(() => {
		vi.spyOn(console, "info").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("displays the full report URL when the report has a resultUrl", async () => {
		const report = createReport().setResultUrl(
			"https://reports.example.com/42",
		);
		const module = createAnalysisModule(vi.fn().mockResolvedValue(report));

		const result = await startAnalysis(module, {});

		expect(result).toBe(report);
		expect(module.startAnalysis).toHaveBeenCalledWith({}, undefined);
		expect(spinnerMock.start).toHaveBeenCalledWith(
			expect.stringContaining("Analysis in progress"),
		);
		expect(spinnerMock.succeed).toHaveBeenCalledWith(
			expect.stringContaining("Analysis completed"),
		);
		// verify the key information is conveyed, not the exact formatting
		expect(console.info).toHaveBeenCalledWith(
			expect.stringContaining("https://www.ipcc.ch"),
		);
		expect(console.info).toHaveBeenCalledWith(
			expect.stringContaining("B (50/100)"),
		);
		expect(console.info).toHaveBeenCalledWith(
			expect.stringContaining("https://reports.example.com/42"),
		);
	});

	it("displays that the threshold is reached", async () => {
		const report = createReport().setThresholdReached(() => true);
		const module = createAnalysisModule(vi.fn().mockResolvedValue(report));

		await startAnalysis(module, {}, 40);

		expect(module.startAnalysis).toHaveBeenCalledWith({}, 40);
		expect(console.info).toHaveBeenCalledWith(
			expect.stringContaining("threshold is reached"),
		);
	});

	it("displays that the threshold is not reached", async () => {
		const report = createReport().setThresholdReached(() => false);
		const module = createAnalysisModule(vi.fn().mockResolvedValue(report));

		await startAnalysis(module, {}, 80);

		expect(console.info).toHaveBeenCalledWith(
			expect.stringContaining("threshold is not reached"),
		);
	});

	it("displays no threshold message when isThresholdReached returns undefined", async () => {
		// Simulates a real report where no threshold was provided:
		// the report's isThresholdReached() returns undefined.
		const report = createReport().setThresholdReached(() => undefined);
		const module = createAnalysisModule(vi.fn().mockResolvedValue(report));

		await startAnalysis(module, {});

		expect(module.startAnalysis).toHaveBeenCalledWith({}, undefined);
		// no threshold-related message should appear
		const calls = vi.mocked(console.info).mock.calls;
		expect(calls).toHaveLength(1);
		expect(calls[0][0]).not.toContain("threshold");
		expect(calls[0][0]).toContain("https://www.ipcc.ch");
		expect(calls[0][0]).toContain("B (50/100)");
	});

	it("fails the spinner with the reason and rethrows the original string when the analysis rejects with a string", async () => {
		const module = createAnalysisModule(vi.fn().mockRejectedValue("boom"));

		await expect(startAnalysis(module, {})).rejects.toBe("boom");
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("Analysis failed"),
		);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("boom"),
		);
		expect(spinnerMock.succeed).not.toHaveBeenCalled();
	});

	it("fails the spinner with the error message and rethrows the original Error when the analysis rejects with an Error", async () => {
		const originalError = new Error("network error");
		const module = createAnalysisModule(
			vi.fn().mockRejectedValue(originalError),
		);

		await expect(startAnalysis(module, {})).rejects.toBe(originalError);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("Analysis failed"),
		);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("network error"),
		);
	});

	it("fails the spinner without reason and rethrows the original value when the analysis rejects with a non-Error value", async () => {
		const module = createAnalysisModule(vi.fn().mockRejectedValue(42));

		await expect(startAnalysis(module, {})).rejects.toBe(42);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("Analysis failed"),
		);
		// no reason should be included for non-Error non-string values
		const failCalls = spinnerMock.fail.mock.calls;
		expect(failCalls[0][0]).not.toContain("Reason");
	});

	it("preserves the original error stack trace and custom properties", async () => {
		class CustomError extends Error {
			constructor(
				message: string,
				public readonly code: string,
			) {
				super(message);
				this.name = "CustomError";
			}
		}
		const originalError = new CustomError("something broke", "ERR_CUSTOM");
		const module = createAnalysisModule(
			vi.fn().mockRejectedValue(originalError),
		);

		const caught = await startAnalysis(module, {}).then(
			() => null,
			(e: unknown) => e,
		);

		expect(caught).toBe(originalError);
		expect(caught).toBeInstanceOf(CustomError);
		expect((caught as CustomError).code).toBe("ERR_CUSTOM");
		expect((caught as Error).stack).toBe(originalError.stack);
	});
});

describe("startServer", () => {
	beforeEach(() => {
		vi.spyOn(console, "info").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("starts the server and logs the listening port", async () => {
		const fastifyInstance = createFastifyMock(() => Promise.resolve(undefined));
		const serverModule = createServerModule(fastifyInstance);
		const analysisModules = [createAnalysisModule(vi.fn())];
		const listenerModules = [createListenerModule(vi.fn())];
		const cors = { origin: "http://127.0.0.1:8080/" };

		await startServer(
			serverModule,
			analysisModules,
			listenerModules,
			3000,
			cors,
		);

		expect(serverModule.createServer).toHaveBeenCalledWith(
			analysisModules,
			listenerModules,
			cors,
		);
		expect(fastifyInstance.listen).toHaveBeenCalledWith({ port: 3000 });
		expect(console.info).toHaveBeenCalledWith(expect.stringContaining("3000"));
	});

	it("logs the error and rethrows when the server fails to listen", async () => {
		const error = new Error("listen failed");
		const fastifyInstance = createFastifyMock(() => Promise.reject(error));
		const serverModule = createServerModule(fastifyInstance);

		await expect(startServer(serverModule, [], [], 8080)).rejects.toBe(error);

		expect(serverModule.createServer).toHaveBeenCalledWith([], [], undefined);
		expect(fastifyInstance.log.error).toHaveBeenCalledWith(error);
		expect(console.info).not.toHaveBeenCalled();
	});
});
