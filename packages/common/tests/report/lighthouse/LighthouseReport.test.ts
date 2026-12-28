import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "../../../src/logger/logger.js";
import { LighthouseReport } from "../../../src/report/lighthouse/LighthouseReport.js";
import type { LighthouseResult } from "../../../src/report/lighthouse/LighthouseResult.js";

/**
 * Minimal Lighthouse result: only the categories are read by the report.
 * The full lighthouse Result type is not built, hence the cast.
 */
const createResult = (
	categories: Record<string, { score: number | null }>,
): LighthouseResult => ({ categories }) as unknown as LighthouseResult;

const createReport = (
	result: LighthouseResult,
	threshold?: number,
): LighthouseReport =>
	new LighthouseReport({
		analyzedUrl: "https://www.website.test/",
		date: new Date("2024-08-12T08:20:18.926Z"),
		result,
		resultUrl: "https://lighthouse.example.test/reports/1",
		service: { name: "Lighthouse" },
		inputs: {
			config: { url: "https://www.website.test/" },
			threshold,
		},
	});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("LighthouseReport", () => {
	it("averages the category scores into the normalized grade", () => {
		const warnSpy = vi.spyOn(logger, "warn");
		const report = createReport(
			createResult({
				performance: { score: 1 },
				accessibility: { score: 0.5 },
			}),
		);

		expect(report.normalizedGrade).toBe(75);
		expect(report.grade).toBe("75");
		expect(warnSpy).not.toHaveBeenCalled();
	});

	it("rounds the normalized grade to an integer", () => {
		const report = createReport(
			createResult({
				performance: { score: 1 },
				accessibility: { score: 1 },
				"best-practices": { score: 0 },
			}),
		);

		// (1 + 1 + 0) / 3 = 0.666..., which normalizes to 66.666...
		// and is rounded to an integer
		expect(report.normalizedGrade).toBe(67);
		expect(report.grade).toBe("67");
	});

	it("warns about unscored categories and excludes them from the sum but not from the divisor", () => {
		const warnSpy = vi.spyOn(logger, "warn").mockImplementation(() => {});
		const report = createReport(
			createResult({
				performance: { score: 1 },
				accessibility: { score: null },
				"best-practices": { score: 0.5 },
			}),
		);

		expect(warnSpy).toHaveBeenCalledTimes(1);
		expect(warnSpy).toHaveBeenCalledWith(
			"Some Lighthouse categories does not have a score. Consequently, they will not be taken into account for the computation of the average score.",
		);
		// (1 + 0.5) / 3 categories = 0.5
		expect(report.normalizedGrade).toBe(50);
	});

	it("exposes the constructor arguments through getters", () => {
		const result = createResult({ performance: { score: 1 } });
		const report = createReport(result);

		expect(report.analyzedUrl).toBe("https://www.website.test/");
		expect(report.date).toEqual(new Date("2024-08-12T08:20:18.926Z"));
		expect(report.result).toBe(result);
		expect(report.resultUrl).toBe("https://lighthouse.example.test/reports/1");
		expect(report.service).toStrictEqual({ name: "Lighthouse" });
		expect(report.inputs).toStrictEqual({
			config: { url: "https://www.website.test/" },
			threshold: undefined,
		});
	});

	it("displayGrade appends /100 to the normalized grade", () => {
		const report = createReport(createResult({ performance: { score: 1 } }));

		expect(report.displayGrade()).toBe("100/100");
	});

	it("isThresholdReached returns undefined when no threshold is given", () => {
		expect(
			createReport(
				createResult({ performance: { score: 1 } }),
			).isThresholdReached(),
		).toBeUndefined();
	});

	it("isThresholdReached compares the normalized grade to the threshold", () => {
		const result = createResult({
			performance: { score: 1 },
			accessibility: { score: 0.5 },
		});

		expect(createReport(result, 70).isThresholdReached()).toBe(true);
		expect(createReport(result, 75).isThresholdReached()).toBe(true);
		expect(createReport(result, 80).isThresholdReached()).toBe(false);
	});
});
