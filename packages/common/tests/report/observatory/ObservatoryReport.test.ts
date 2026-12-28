import { describe, expect, it } from "vitest";
import type { ObservatoryScanGrade } from "../../../src/report/observatory/enum/ObservatoryScanGrade.js";
import { ObservatoryReport } from "../../../src/report/observatory/ObservatoryReport.js";
import type { ObservatoryResult } from "../../../src/report/observatory/ObservatoryResult.js";

const createResult = (
	grade: ObservatoryScanGrade,
	score: number,
): ObservatoryResult => ({
	details_url:
		"https://observatory.mozilla.org/analyze/www.website.test?third-party=false",
	scanned_at: "Mon, 12 Aug 2024 08:20:18 GMT",
	error: null,
	grade,
	score,
});

const createReport = (
	result: ObservatoryResult,
	threshold?: number,
): ObservatoryReport =>
	new ObservatoryReport({
		analyzedUrl: "https://www.website.test/",
		date: new Date("2024-08-12T08:20:18.926Z"),
		result,
		resultUrl: result.details_url,
		service: { name: "Mozilla Observatory" },
		inputs: {
			config: { host: "www.website.test" },
			threshold,
		},
	});

describe("ObservatoryReport", () => {
	it("exposes the constructor arguments through getters", () => {
		const result = createResult("B", 50);
		const report = createReport(result);

		expect(report.analyzedUrl).toBe("https://www.website.test/");
		expect(report.date).toEqual(new Date("2024-08-12T08:20:18.926Z"));
		expect(report.result).toBe(result);
		expect(report.resultUrl).toBe(result.details_url);
		expect(report.service).toStrictEqual({ name: "Mozilla Observatory" });
		expect(report.inputs).toStrictEqual({
			config: { host: "www.website.test" },
			threshold: undefined,
		});
	});

	it("reads the grade and the normalized grade from the result", () => {
		const report = createReport(createResult("B", 50));

		expect(report.grade).toBe("B");
		expect(report.normalizedGrade).toBe(50);
	});

	it("displayGrade details the normalized grade when it differs from the grade", () => {
		const report = createReport(createResult("B", 50));

		expect(report.displayGrade()).toBe("B (50/100)");
	});

	it("displayGrade appends /100 when the grade is the normalized grade", () => {
		// The Observatory scan schema only allows letter grades, so a numeric
		// grade cannot come from a validated scan: cast it to reach this branch.
		const report = createReport(
			createResult("50" as unknown as ObservatoryScanGrade, 50),
		);

		expect(report.displayGrade()).toBe("50/100");
	});

	it("isThresholdReached returns undefined when no threshold is given", () => {
		expect(
			createReport(createResult("B", 50)).isThresholdReached(),
		).toBeUndefined();
	});

	it("isThresholdReached compares the normalized grade to the threshold", () => {
		expect(createReport(createResult("B", 50), 40).isThresholdReached()).toBe(
			true,
		);
		expect(createReport(createResult("B", 50), 50).isThresholdReached()).toBe(
			true,
		);
		expect(createReport(createResult("B", 50), 60).isThresholdReached()).toBe(
			false,
		);
	});
});
