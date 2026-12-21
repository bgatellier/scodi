import { describe, expect, it } from "bun:test";
import { SsllabsServerGrade } from "../../../src/report/ssllabs-server/enum/SsllabsServerGrade.js";
import { SsllabsServerStatus } from "../../../src/report/ssllabs-server/enum/SsllabsServerStatus.js";
import type { SsllabsServerEndpoint } from "../../../src/report/ssllabs-server/model/SsllabsServerEndpoint.js";
import type { SsllabsServerResult } from "../../../src/report/ssllabs-server/model/SsllabsServerResult.js";
import { SsllabsServerReport } from "../../../src/report/ssllabs-server/SsllabsServerReport.js";

const generateMockEndpoint = (
	grade: SsllabsServerGrade,
): SsllabsServerEndpoint => {
	return {
		ipAddress: "192.0.2.1",
		serverName: "www.website.test",
		statusMessage: "Ready",
		statusDetails: "HTTP",
		statusDetailsMessage: "HTTP_2",
		grade,
		futureGrade: null,
		hasWarnings: "false",
		progress: 100,
		duration: 1000,
		eta: 0,
		delegation: 1,
	};
};

const generateMockResult = (
	endpoints: SsllabsServerEndpoint[],
): SsllabsServerResult => {
	return {
		host: "www.website.test",
		port: 443,
		protocol: "TLSv1.3",
		isPublic: true,
		status: SsllabsServerStatus.READY,
		statusMessage: "Ready",
		startTime: "2024-08-12T08:20:18.926Z",
		testTime: "2024-08-12T08:25:18.926Z",
		engineVersion: "1.35.4",
		criteriaVersion: "2009a",
		endpoints,
	};
};

const createReport = (
	endpoints: SsllabsServerEndpoint[],
	threshold?: number,
): SsllabsServerReport =>
	new SsllabsServerReport({
		analyzedUrl: "www.website.test",
		date: new Date("2024-08-12T08:20:18.926Z"),
		result: generateMockResult(endpoints),
		resultUrl:
			"https://www.ssllabs.com/ssltest/analyze.html?d=www.website.test",
		service: { name: "SSLLabs Server Test" },
		inputs: {
			config: { host: "www.website.test" },
			threshold: threshold,
		},
	});

describe("SsllabsServerReport", () => {
	it("transforms each grade into its normalized percentage", () => {
		const cases: [SsllabsServerGrade, number][] = [
			[SsllabsServerGrade["A+"], 95],
			[SsllabsServerGrade.A, 90],
			[SsllabsServerGrade["A-"], 85],
			[SsllabsServerGrade.B, 72.5],
			[SsllabsServerGrade.C, 57.5],
			[SsllabsServerGrade.D, 42.5],
			[SsllabsServerGrade.E, 27.5],
			[SsllabsServerGrade.F, 10],
			[SsllabsServerGrade.T, 0],
			[SsllabsServerGrade.M, 0],
		];

		for (const [grade, expected] of cases) {
			expect(createReport([generateMockEndpoint(grade)]).normalizedGrade).toBe(
				expected,
			);
		}
	});

	it("averages the normalized grades of multiple endpoints", () => {
		const report = createReport([
			generateMockEndpoint(SsllabsServerGrade["A+"]),
			generateMockEndpoint(SsllabsServerGrade.B),
		]);

		expect(report.normalizedGrade).toBe((95 + 72.5) / 2);
	});

	it("normalizes to 0 when the result holds no endpoint", () => {
		expect(createReport([]).normalizedGrade).toBe(0);
	});

	it("exposes the normalized grade as grade and display grade", () => {
		const report = createReport([generateMockEndpoint(SsllabsServerGrade.A)]);

		expect(report.grade).toBe("90");
		expect(report.displayGrade()).toBe("90/100");
	});

	it("isThresholdReached returns undefined when no threshold is given", () => {
		expect(
			createReport([
				generateMockEndpoint(SsllabsServerGrade.A),
			]).isThresholdReached(),
		).toBeUndefined();
	});

	it("isThresholdReached compares the normalized grade to the threshold", () => {
		expect(
			createReport(
				[generateMockEndpoint(SsllabsServerGrade.A)],
				80,
			).isThresholdReached(),
		).toBe(true);
		expect(
			createReport(
				[generateMockEndpoint(SsllabsServerGrade.A)],
				95,
			).isThresholdReached(),
		).toBe(false);
	});
});
