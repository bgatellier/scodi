import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { SsllabsServerStatus } from "../../../src/report/ssllabs-server/enum/SsllabsServerStatus.js";
import { SsllabsServerResultSchema } from "../../../src/report/ssllabs-server/model/SsllabsServerResult.js";

/**
 * Real responses captured from https://api.ssllabs.com/api/v3/analyze, one
 * per status shape the API produces. They guard the schema against drifting
 * away from the actual API.
 */
const REAL_RESPONSES: [string, unknown][] = [
	[
		"DNS",
		{
			host: "www.ssllabs.com",
			port: 443,
			protocol: "http",
			isPublic: false,
			status: "DNS",
			statusMessage: "Resolving domain names",
			startTime: 1797940713879,
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
		},
	],
	[
		"IN_PROGRESS",
		{
			host: "www.ssllabs.com",
			port: 443,
			protocol: "http",
			isPublic: false,
			status: "IN_PROGRESS",
			startTime: 1797940713879,
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
			endpoints: [
				{
					ipAddress: "69.67.183.100",
					statusMessage: "In progress",
					statusDetails: "TESTING_SUITES",
					statusDetailsMessage: "Determining available cipher suites",
					progress: 63,
					eta: 7,
					delegation: 2,
				},
			],
		},
	],
	[
		"READY",
		{
			host: "www.ssllabs.com",
			port: 443,
			protocol: "http",
			isPublic: false,
			status: "READY",
			startTime: 1797940713879,
			testTime: 1797940761674,
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
			endpoints: [
				{
					ipAddress: "69.67.183.100",
					statusMessage: "Ready",
					grade: "A+",
					gradeTrustIgnored: "A+",
					hasWarnings: false,
					isExceptional: true,
					progress: 100,
					duration: 47663,
					delegation: 2,
				},
			],
		},
	],
	[
		"READY with a serverName",
		{
			host: "github.com",
			port: 443,
			protocol: "http",
			isPublic: false,
			status: "READY",
			startTime: 1797938817712,
			testTime: 1797938913090,
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
			endpoints: [
				{
					ipAddress: "140.82.114.4",
					serverName: "lb-140-82-114-4-iad.github.com",
					statusMessage: "Ready",
					grade: "A+",
					gradeTrustIgnored: "A+",
					hasWarnings: false,
					isExceptional: true,
					progress: 100,
					duration: 95259,
					delegation: 1,
				},
			],
		},
	],
	[
		"ERROR (unresolvable host)",
		{
			host: "nonexistent-host-scodi-check.invalid",
			port: 443,
			protocol: "http",
			isPublic: false,
			status: "ERROR",
			statusMessage: "Unable to resolve domain name",
			startTime: 1797940495978,
			testTime: 1797940495995,
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
			cacheExpiryTime: 1797940555995,
		},
	],
	[
		"ERROR (blacklisted host)",
		{
			host: "example.com",
			port: 443,
			protocol: "http",
			status: "ERROR",
			statusMessage: "Hostname blacklisted",
			engineVersion: "2.4.3",
			criteriaVersion: "2009q",
		},
	],
];

describe("SsllabsServerResultSchema", () => {
	it.each(REAL_RESPONSES)("accepts a real %s response", (_name, body) => {
		expect(v.safeParse(SsllabsServerResultSchema, body).success).toBe(true);
	});

	it("preserves unknown fields so additive API changes flow through", () => {
		const result = v.safeParse(SsllabsServerResultSchema, {
			status: "READY",
			startTime: 1797940713879,
			endpoints: [],
			newApiField: "new value",
		});

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.output.newApiField).toBe("new value");
		}
	});

	it("rejects an unknown status", () => {
		expect(
			v.safeParse(SsllabsServerResultSchema, { status: "MISSING" }).success,
		).toBe(false);
	});

	it("rejects a READY response without endpoints", () => {
		expect(
			v.safeParse(SsllabsServerResultSchema, {
				status: "READY",
				startTime: 1797940713879,
			}).success,
		).toBe(false);
	});

	it("rejects a READY endpoint without grade", () => {
		expect(
			v.safeParse(SsllabsServerResultSchema, {
				status: "READY",
				startTime: 1797940713879,
				endpoints: [{ ipAddress: "192.0.2.1" }],
			}).success,
		).toBe(false);
	});

	it("rejects an ERROR response without statusMessage", () => {
		expect(
			v.safeParse(SsllabsServerResultSchema, { status: "ERROR" }).success,
		).toBe(false);
	});

	it("rejects a field with an unexpected type", () => {
		expect(
			v.safeParse(SsllabsServerResultSchema, {
				status: "READY",
				startTime: "2024-08-12T08:20:18.926Z",
				endpoints: [],
			}).success,
		).toBe(false);
	});

	it("narrows the output type on the status", () => {
		const result = v.safeParse(SsllabsServerResultSchema, {
			status: "ERROR",
			statusMessage: "Unable to resolve domain name",
		});

		expect(result.success).toBe(true);
		if (result.success && result.output.status === SsllabsServerStatus.ERROR) {
			expect(result.output.statusMessage).toBe("Unable to resolve domain name");
		}
	});
});
