import { describe, expect, it } from "vitest";
import { GreenITReport } from "../../../src/report/greenit/GreenITReport.js";
import type { GreenITResult } from "../../../src/report/greenit/GreenITResult.js";

const createResult = (grade: string, ecoIndex: number): GreenITResult => ({
	success: true,
	nbBestPracticesToCorrect: 0,
	date: "02/06/2025 06:25:48",
	pageInformations: {
		url: "https://www.website.test/",
		name: "Website",
	},
	tryNb: 1,
	tabId: 0,
	index: 0,
	url: "https://www.website.test/",
	ecoIndex,
	grade,
});

const createReport = (
	result: GreenITResult,
	threshold?: number,
): GreenITReport =>
	new GreenITReport({
		analyzedUrl: "https://www.website.test/",
		date: new Date("2024-08-12T08:20:18.926Z"),
		result,
		resultUrl: "https://greenit.example.test/reports/1",
		service: { name: "GreenIT Analysis CLI" },
		inputs: {
			config: { url: "https://www.website.test/" },
			threshold,
		},
	});

describe("GreenITReport", () => {
	it("exposes the constructor arguments through getters", () => {
		const result = createResult("B", 50);
		const report = createReport(result);

		expect(report.analyzedUrl).toBe("https://www.website.test/");
		expect(report.date).toEqual(new Date("2024-08-12T08:20:18.926Z"));
		expect(report.result).toBe(result);
		expect(report.resultUrl).toBe("https://greenit.example.test/reports/1");
		expect(report.service).toStrictEqual({ name: "GreenIT Analysis CLI" });
		expect(report.inputs).toStrictEqual({
			config: { url: "https://www.website.test/" },
			threshold: undefined,
		});
	});

	it("resultUrl is undefined when it is not provided", () => {
		const report = new GreenITReport({
			analyzedUrl: "https://www.website.test/",
			date: new Date("2024-08-12T08:20:18.926Z"),
			result: createResult("B", 50),
			service: { name: "GreenIT Analysis CLI" },
			inputs: { config: { url: "https://www.website.test/" } },
		});

		expect(report.resultUrl).toBeUndefined();
	});

	it("reads the grade and the normalized grade from the result", () => {
		const report = createReport(createResult("B", 50));

		expect(report.grade).toBe("B");
		expect(report.normalizedGrade).toBe(50);
	});

	it("displayGrade appends /100 when the grade is the normalized grade", () => {
		const report = createReport(createResult("50", 50));

		expect(report.displayGrade()).toBe("50/100");
	});

	it("displayGrade details the normalized grade when it differs from the grade", () => {
		const report = createReport(createResult("B", 50));

		expect(report.displayGrade()).toBe("B (50/100)");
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
