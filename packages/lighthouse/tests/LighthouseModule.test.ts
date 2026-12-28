import type { ModuleMetadata } from "@scodi/common";
import type { RunnerResult } from "lighthouse";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LighthouseError } from "../src/error/LighthouseError.js";
import { initialize } from "../src/index.js";
import { LighthouseModule } from "../src/LighthouseModule.js";
import {
	Conf,
	NoRequestedUrlRunnerResult,
	SuccessRunnerResult,
} from "./fixtures/index.js";

const lighthouseMock = vi.hoisted(() =>
	vi.fn((): Promise<RunnerResult | undefined> => Promise.resolve(undefined)),
);
vi.mock("lighthouse", () => ({
	default: lighthouseMock,
}));

const puppeteerMock = vi.hoisted(() => ({
	launch: vi.fn(),
	newPage: vi.fn(),
	close: vi.fn(),
}));
vi.mock("puppeteer-core", () => ({
	default: {
		launch: puppeteerMock.launch,
	},
}));

const getExecutablePathMock = vi.hoisted(() => vi.fn(() => "/fake/chrome"));
vi.mock("@scodi/common", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@scodi/common")>();
	return {
		...actual,
		getPuppeteerBrowserExecutablePath: getExecutablePathMock,
	};
});

const moduleMetadata: ModuleMetadata = {
	id: "lighthouse-test",
	type: "analysis",
	name: "Scodi Lighthouse Test",
	service: {
		name: "Lighthouse Test",
	},
};

describe("initialize", () => {
	it("should return a LighthouseModule instance", () => {
		const module = initialize(moduleMetadata, "normal");

		expect(module).toBeInstanceOf(LighthouseModule);
	});
});

describe("Starts an analysis", () => {
	beforeEach(() => {
		getExecutablePathMock.mockReturnValue("/fake/chrome");
		puppeteerMock.newPage.mockResolvedValue({});
		puppeteerMock.close.mockResolvedValue(undefined);
		puppeteerMock.launch.mockResolvedValue({
			newPage: puppeteerMock.newPage,
			close: puppeteerMock.close,
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should run an analysis with a valid configuration", async () => {
		lighthouseMock.mockResolvedValue(SuccessRunnerResult);

		const module = new LighthouseModule(moduleMetadata, "verbose");

		const report = await module.startAnalysis(Conf);

		expect(report.analyzedUrl).toStrictEqual(Conf.url);
		expect(report).toHaveProperty("date");
		expect(report).toHaveProperty("grade");
		expect(report).toHaveProperty("normalizedGrade");
	});

	it("should run an analysis with a non-verbose log", async () => {
		lighthouseMock.mockResolvedValue(SuccessRunnerResult);

		const module = new LighthouseModule(moduleMetadata, "normal");

		const report = await module.startAnalysis(Conf);

		expect(lighthouseMock).toHaveBeenCalledWith(
			Conf.url,
			{ output: "json", logLevel: undefined },
			Conf.config,
			expect.anything(),
		);
		expect(report.analyzedUrl).toStrictEqual(Conf.url);
	});

	it("should throw when Lighthouse returns no result", async () => {
		lighthouseMock.mockResolvedValue(undefined);

		const module = new LighthouseModule(moduleMetadata, "verbose");

		await expect(module.startAnalysis(Conf)).rejects.toThrow(LighthouseError);
	});

	it("should returns true status when results match thresholds objectives", async () => {
		lighthouseMock.mockResolvedValue(SuccessRunnerResult);

		const THRESHOLD = 80;
		const module = new LighthouseModule(moduleMetadata, "verbose");

		const report = await module.startAnalysis(Conf, THRESHOLD);

		expect(report.isThresholdReached()).toStrictEqual(true);
	});

	it("should default the analyzed URL when the result has no requestedUrl", async () => {
		lighthouseMock.mockResolvedValue(NoRequestedUrlRunnerResult);

		const module = new LighthouseModule(moduleMetadata, "normal");

		const report = await module.startAnalysis(Conf);

		expect(report.analyzedUrl).toStrictEqual("");
	});

	it("should wrap a string rejection into a LighthouseError", async () => {
		lighthouseMock.mockRejectedValue("Lighthouse crashed");

		const module = new LighthouseModule(moduleMetadata, "normal");

		const analysis = module.startAnalysis(Conf);

		await expect(analysis).rejects.toBeInstanceOf(LighthouseError);
		await expect(analysis).rejects.toThrow("Lighthouse crashed");
	});

	it("should rethrow non-Error rejections unchanged", async () => {
		const failure = { code: "UNEXPECTED" };
		lighthouseMock.mockRejectedValue(failure);

		const module = new LighthouseModule(moduleMetadata, "normal");

		await expect(module.startAnalysis(Conf)).rejects.toBe(failure);
	});
});
