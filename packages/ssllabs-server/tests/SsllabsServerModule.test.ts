import type { Mock } from "bun:test";
import {
	afterAll,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
	mock,
	spyOn,
} from "bun:test";
import type { ModuleMetadata, SsllabsServerConfig } from "@scodi/common";
import {
	Helper,
	SsllabsServerReport,
	SsllabsServerStatus,
} from "@scodi/common";
import { SsllabsServerError } from "../src/error/SsllabsServerError.js";
import { SsllabsServerModule } from "../src/SsllabsServerModule.js";
import { generateMockResult } from "./data/Result.js";

const MOCK_CONF: SsllabsServerConfig = { host: "www.website.test" };

const MODULE_METADATA: ModuleMetadata = {
	id: "ssllabs-server-test",
	type: "analysis",
	name: "Scodi SSLLabs Server Test",
	service: {
		name: "SSLLabs Server Test",
	},
};

const jsonResponse = (body: unknown): Response =>
	new Response(JSON.stringify(body), {
		headers: { "Content-Type": "application/json" },
	});

describe("SsllabsServerModule", () => {
	let fetchSpy: Mock<typeof fetch>;
	let waitSpy: Mock<typeof Helper.wait>;

	beforeAll(() => {
		fetchSpy = spyOn(globalThis, "fetch");
		waitSpy = spyOn(Helper, "wait").mockResolvedValue(undefined);
	});

	beforeEach(() => {
		fetchSpy.mockReset();
		// Fail loudly if a test requests the API more times than expected
		fetchSpy.mockRejectedValue(new Error("No mock API response queued"));
		waitSpy.mockClear();
	});

	afterAll(() => {
		mock.restore();
	});

	const createModule = (): SsllabsServerModule =>
		new SsllabsServerModule(MODULE_METADATA, false);

	// startAnalysis() requests the API a first time to launch the analysis
	// (this response is discarded), then polls getResult() until the report
	// is ready. The first queued response is therefore the launch one.
	const queueApiResponses = (...pollResponses: unknown[]): void => {
		for (const body of [generateMockResult(MOCK_CONF), ...pollResponses]) {
			fetchSpy.mockResolvedValueOnce(jsonResponse(body));
		}
	};

	it("returns a report when the analysis is ready", async () => {
		const MOCK_RESULT = generateMockResult(MOCK_CONF);
		queueApiResponses(MOCK_RESULT);

		const report = await createModule().startAnalysis(MOCK_CONF);

		expect(report).toBeInstanceOf(SsllabsServerReport);
		expect(report.analyzedUrl).toBe(MOCK_CONF.host);
		expect(report.resultUrl).toBe(
			`https://www.ssllabs.com/ssltest/analyze.html?d=${MOCK_CONF.host}`,
		);
		expect(report.date).toEqual(new Date(MOCK_RESULT.startTime));
		expect(report.result).toStrictEqual(MOCK_RESULT);
		expect(report.service).toEqual(MODULE_METADATA.service);
		expect(report.inputs).toStrictEqual({
			config: MOCK_CONF,
			threshold: undefined,
		});
		expect(waitSpy).not.toHaveBeenCalled();
		expect(fetchSpy).toHaveBeenCalledTimes(2);
	});

	it("waits and retries while the analysis is in progress", async () => {
		queueApiResponses(
			generateMockResult(
				MOCK_CONF,
				SsllabsServerStatus.IN_PROGRESS,
				"Assessment in progress",
			),
			generateMockResult(
				MOCK_CONF,
				SsllabsServerStatus.IN_PROGRESS,
				"Assessment in progress",
			),
			generateMockResult(MOCK_CONF),
		);

		const report = await createModule().startAnalysis(MOCK_CONF);

		expect(report.result.status).toBe(SsllabsServerStatus.READY);
		expect(waitSpy).toHaveBeenCalledTimes(2);
		expect(waitSpy).toHaveBeenCalledWith(10000);
		expect(fetchSpy).toHaveBeenCalledTimes(4);
	});

	it("waits and retries while the DNS resolution is in progress", async () => {
		queueApiResponses(
			generateMockResult(
				MOCK_CONF,
				SsllabsServerStatus.DNS,
				"DNS resolution in progress",
			),
			generateMockResult(MOCK_CONF),
		);

		const report = await createModule().startAnalysis(MOCK_CONF);

		expect(report.result.status).toBe(SsllabsServerStatus.READY);
		expect(waitSpy).toHaveBeenCalledTimes(1);
		expect(fetchSpy).toHaveBeenCalledTimes(3);
	});

	it("propagates the client error when the API reports a failed host", async () => {
		queueApiResponses(
			generateMockResult(
				MOCK_CONF,
				SsllabsServerStatus.ERROR,
				"Assessment failed",
			),
		);

		const promise = createModule().startAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow("Assessment failed");
	});

	it("throws an error when the status is unknown", async () => {
		queueApiResponses(
			generateMockResult(
				MOCK_CONF,
				SsllabsServerStatus.IN_PROGRESS,
				"Assessment in progress",
			),
			{
				...generateMockResult(MOCK_CONF),
				status: "MISSING",
				statusMessage: "Unknown status",
			},
		);

		const promise = createModule().startAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow("Unknown status");
	});

	it("throws an error when the maximum number of tries is reached", async () => {
		// 1 launch request + 100 result polls, all still in progress
		for (let tryQty = 0; tryQty <= 100; tryQty++) {
			fetchSpy.mockResolvedValueOnce(
				jsonResponse(
					generateMockResult(
						MOCK_CONF,
						SsllabsServerStatus.IN_PROGRESS,
						"Assessment in progress",
					),
				),
			);
		}

		const promise = createModule().startAnalysis(MOCK_CONF);

		await expect(promise).rejects.toThrow(SsllabsServerError);
		await expect(promise).rejects.toThrow(
			"The maximum number of tries (100) to retrieve the report has been reached.",
		);
		expect(fetchSpy).toHaveBeenCalledTimes(101);
		expect(waitSpy).toHaveBeenCalledTimes(100);
	});

	it("forwards the threshold to the report inputs", async () => {
		queueApiResponses(generateMockResult(MOCK_CONF));

		const report = await createModule().startAnalysis(MOCK_CONF, 80);

		expect(report.inputs).toStrictEqual({
			config: MOCK_CONF,
			threshold: 80,
		});
	});
});
