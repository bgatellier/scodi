import type { ModuleMetadata } from "@scodi/common";
import type { createJsonReports } from "greenit-analysis-cli/src/cli-core/analysis.js";
import { vol } from "memfs";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { GreenITError } from "../src/error/GreenITError.js";
import { GreenITModule } from "../src/GreenITModule.js";
import { Conf, ErrorReport, SuccessReport } from "./data.js";

const createJsonReportsMock = vi.hoisted(() =>
	vi.fn<typeof createJsonReports>(),
);

vi.mock("greenit-analysis-cli/src/cli-core/analysis.js", () => ({
	createJsonReports: createJsonReportsMock,
}));

// Redirect only readFileSync to the in-memory fs: other fs functions must keep
// hitting the real fs (e.g. puppeteer checks the browser binary with existsSync)
vi.mock("node:fs", async (importOriginal) => {
	const realFs = await importOriginal<typeof import("node:fs")>();
	const { fs: memfsFs } = await import("memfs");
	return {
		...realFs,
		readFileSync: memfsFs.readFileSync,
	};
});

describe("Run GreenIT analysis", () => {
	beforeAll(() => {
		// mock the file system and put on it these 2 mocked reports
		vol.fromJSON({
			"./ErrorReport.json": JSON.stringify(ErrorReport),
			"./SuccessReport.json": JSON.stringify(SuccessReport),
		});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("should run a successful analysis without thresholds", async () => {
		createJsonReportsMock.mockResolvedValue([
			{
				path: "./SuccessReport.json",
				name: "SuccessReport.json",
			},
		]);

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		const module = new GreenITModule(moduleMetadata, "verbose");
		const analysisReport = await module.startAnalysis(Conf);

		expect(analysisReport).toHaveProperty("analyzedUrl", SuccessReport.url);
		// SuccessReport.date is "09/02/2023 23:32:57", a fr date (DD/MM/YYYY):
		// the 9th of February 2023, not September 2nd as new Date() would read it
		expect(analysisReport).toHaveProperty(
			"date",
			new Date(2023, 1, 9, 23, 32, 57),
		);
		expect(analysisReport).toHaveProperty(
			"grade",
			SuccessReport.pages[0].actions[0].grade,
		);
		expect(analysisReport).toHaveProperty(
			"normalizedGrade",
			SuccessReport.pages[0].actions[0].ecoIndex,
		);
		expect(analysisReport).toHaveProperty("service", moduleMetadata.service);
		expect(analysisReport).toHaveProperty("inputs", { config: Conf });
	});

	it("should be able to handle a failed analysis", async () => {
		createJsonReportsMock.mockResolvedValue([
			{
				path: "./ErrorReport.json",
				name: "ErrorReport.json",
			},
		]);

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		const module = new GreenITModule(moduleMetadata, "verbose");

		await expect(module.startAnalysis(Conf)).rejects.toThrow(
			"Error during GreenIT analysis. Increasing the timeout can be a solution",
		);
	});

	it("should run a successful analysis with thresholds", async () => {
		createJsonReportsMock.mockResolvedValue([
			{
				path: "./SuccessReport.json",
				name: "SuccessReport.json",
			},
		]);

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		const THRESHOLD = 30;

		const module = new GreenITModule(moduleMetadata, "verbose");
		const analysisReport = await module.startAnalysis(Conf, THRESHOLD);

		expect(analysisReport).toHaveProperty("analyzedUrl", SuccessReport.url);
		expect(analysisReport).toHaveProperty("date");
		expect(analysisReport).toHaveProperty(
			"grade",
			SuccessReport.pages[0].actions[0].grade,
		);
		expect(analysisReport).toHaveProperty(
			"normalizedGrade",
			SuccessReport.pages[0].actions[0].ecoIndex,
		);
		expect(analysisReport).toHaveProperty("service", moduleMetadata.service);
		expect(analysisReport).toHaveProperty("inputs", {
			config: Conf,
			threshold: THRESHOLD,
		});
	});

	it("should returns false when results do not match thresholds objectives", async () => {
		createJsonReportsMock.mockResolvedValue([
			{
				path: "./SuccessReport.json",
				name: "SuccessReport.json",
			},
		]);

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		const THRESHOLD = 30;

		const module = new GreenITModule(moduleMetadata, "verbose");
		const analysisReport = await module.startAnalysis(Conf, THRESHOLD);

		expect(analysisReport).toHaveProperty("analyzedUrl", SuccessReport.url);
		expect(analysisReport).toHaveProperty("date");
		expect(analysisReport).toHaveProperty(
			"grade",
			SuccessReport.pages[0].actions[0].grade,
		);
		expect(analysisReport).toHaveProperty(
			"normalizedGrade",
			SuccessReport.pages[0].actions[0].ecoIndex,
		);
		expect(analysisReport).toHaveProperty("service", moduleMetadata.service);
		expect(analysisReport).toHaveProperty("inputs", {
			config: Conf,
			threshold: THRESHOLD,
		});
		expect(analysisReport.isThresholdReached()).toStrictEqual(false);
	});

	it("should throw a clear error when the report structure is unexpected", async () => {
		vol.fromJSON({
			"./NoPagesReport.json": JSON.stringify({ success: true }),
			"./GarbageReport.json": JSON.stringify({ foo: "bar" }),
		});

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		for (const [path, issuePath] of [
			["./NoPagesReport.json", "pages"],
			["./GarbageReport.json", "success"],
		] as const) {
			createJsonReportsMock.mockResolvedValue([{ path, name: path }]);

			const module = new GreenITModule(moduleMetadata, "verbose");
			const promise = module.startAnalysis(Conf);

			await expect(promise).rejects.toThrow(GreenITError);
			await expect(promise).rejects.toThrow(
				"Unexpected GreenIT report structure",
			);
			// the validation issues are formatted in the error message
			await expect(promise).rejects.toThrow(issuePath);
		}
	});

	it("should throw a clear error when the report does not match the result contract", async () => {
		vol.fromJSON({
			"./NoGradeReport.json": JSON.stringify({
				success: true,
				pages: [{ actions: [{ ecoIndex: 70 }] }],
			}),
		});
		createJsonReportsMock.mockResolvedValue([
			{ path: "./NoGradeReport.json", name: "NoGradeReport.json" },
		]);

		const moduleMetadata: ModuleMetadata = {
			id: "1234",
			type: "analysis",
			name: "Green IT",
			service: {
				name: "Green IT",
			},
		};

		const module = new GreenITModule(moduleMetadata, "verbose");
		const promise = module.startAnalysis(Conf);

		await expect(promise).rejects.toThrow(GreenITError);
		await expect(promise).rejects.toThrow("Unexpected GreenIT result");
	});
});
