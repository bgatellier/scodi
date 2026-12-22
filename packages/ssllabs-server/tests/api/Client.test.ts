import type { SsllabsServerConfig } from "@scodi/common";
import { SsllabsServerStatus } from "@scodi/common";
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	type Mock,
	vi,
} from "vitest";
import { Client } from "../../src/api/Client.js";
import { SsllabsServerError } from "../../src/error/SsllabsServerError.js";
import {
	generateMockErrorResult,
	generateMockPendingResult,
	generateMockResult,
} from "../data/Result.js";

const MOCK_CONF: SsllabsServerConfig = { host: "www.website.test" };

const jsonResponse = (body: unknown): Response =>
	new Response(JSON.stringify(body), {
		headers: { "Content-Type": "application/json" },
	});

describe("Client", () => {
	let fetchSpy: Mock<typeof fetch>;

	// parse the requested URL instead of comparing raw strings, so the
	// assertions do not depend on the query parameter ordering
	const requestedUrl = (call: number): URL =>
		new URL(fetchSpy.mock.calls[call][0] as string);

	const requestedParams = (call: number): Record<string, string> => {
		const params: Record<string, string> = {};
		requestedUrl(call).searchParams.forEach((value, key) => {
			params[key] = value;
		});
		return params;
	};

	beforeAll(() => {
		fetchSpy = vi.spyOn(globalThis, "fetch");
	});

	beforeEach(() => {
		fetchSpy.mockReset();
		// Fail loudly if a test requests the API more times than expected
		fetchSpy.mockRejectedValue(new Error("No mock API response queued"));
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	const queueApiResponses = (...bodies: unknown[]): void => {
		for (const body of bodies) {
			fetchSpy.mockResolvedValueOnce(jsonResponse(body));
		}
	};

	it("launchAnalysis returns the result of a ready analysis", async () => {
		const MOCK_RESULT = generateMockResult(MOCK_CONF);
		queueApiResponses(MOCK_RESULT);

		const client = new Client();
		const result = await client.launchAnalysis(MOCK_CONF);

		expect(result).toStrictEqual(MOCK_RESULT);
		expect(fetchSpy).toHaveBeenCalledTimes(1);
		expect(requestedUrl(0).origin + requestedUrl(0).pathname).toBe(
			"https://api.ssllabs.com/api/v3/analyze",
		);
		// undefined options are omitted from the query string
		expect(requestedParams(0)).toStrictEqual({
			host: "www.website.test",
		});
		expect(fetchSpy.mock.calls[0][1]?.method).toBe("GET");
	});

	it("launchAnalysis forwards every configuration option to the API", async () => {
		const CONF_WITH_OPTIONS: SsllabsServerConfig = {
			host: "www.website.test",
			publish: "on",
			startNew: "on",
			fromCache: "off",
			maxAge: 24,
			all: "done",
			ignoreMismatch: "on",
		};
		queueApiResponses(generateMockResult(CONF_WITH_OPTIONS));

		const client = new Client();
		await client.launchAnalysis(CONF_WITH_OPTIONS);

		expect(requestedParams(0)).toStrictEqual({
			host: "www.website.test",
			publish: "on",
			startNew: "on",
			fromCache: "off",
			maxAge: "24",
			all: "done",
			ignoreMismatch: "on",
		});
	});

	it("launchAnalysis throws an error when the API returns an error report", async () => {
		queueApiResponses({
			errors: [
				{ field: "host", message: "Invalid hostname" },
				{ field: "port", message: "Invalid port" },
			],
		});

		const client = new Client();
		const promise = client.launchAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow(
			"error in field host: Invalid hostname\nerror in field port: Invalid port",
		);
	});

	it("launchAnalysis throws an error when the host status is ERROR", async () => {
		queueApiResponses(
			generateMockErrorResult(MOCK_CONF, "Unable to resolve domain name"),
		);

		const client = new Client();
		const promise = client.launchAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow("Unable to resolve domain name");
	});

	it("launchAnalysis throws an error when the API response does not match the expected schema", async () => {
		queueApiResponses({
			host: "www.website.test",
			status: SsllabsServerStatus.READY,
			// startTime and endpoints are missing
		});

		const client = new Client();
		const promise = client.launchAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow(
			"Unexpected response from the SSL Labs API",
		);
		// the validation issues are formatted in the error message
		await expect(promise).rejects.toThrow("startTime");
		await expect(promise).rejects.toThrow("endpoints");
	});

	it("getResult does not request a new analysis", async () => {
		const CONF_WITH_START_NEW: SsllabsServerConfig = {
			host: "www.website.test",
			startNew: "on",
		};
		const IN_PROGRESS_RESULT = generateMockPendingResult(
			CONF_WITH_START_NEW,
			SsllabsServerStatus.IN_PROGRESS,
		);
		const READY_RESULT = generateMockResult(CONF_WITH_START_NEW);
		queueApiResponses(IN_PROGRESS_RESULT, READY_RESULT);

		const client = new Client();
		await client.launchAnalysis(CONF_WITH_START_NEW);
		const result = await client.getResult();

		expect(result).toStrictEqual(READY_RESULT);
		expect(fetchSpy).toHaveBeenCalledTimes(2);
		expect(requestedParams(0).startNew).toBe("on");
		// startNew is removed from the configuration, so the API is not asked
		// to start a new analysis (the parameter is omitted)
		expect(requestedParams(1)).toStrictEqual({
			host: "www.website.test",
		});
	});

	it("exposes the analyzed host and the result URL", async () => {
		queueApiResponses(generateMockResult(MOCK_CONF));

		const client = new Client();
		await client.launchAnalysis(MOCK_CONF);

		expect(client.getProjectUrl()).toBe(MOCK_CONF.host);
		expect(client.getAnalyzeUrl()).toBe(
			`https://www.ssllabs.com/ssltest/analyze.html?d=${MOCK_CONF.host}`,
		);
	});
});
