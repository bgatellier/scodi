import { env } from "node:process";
import type { ObservatoryConfig } from "@scodi/common";
import { Request } from "@scodi/common";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Client } from "../../src/api/Client.js";
import { ObservatoryError } from "../../src/error/ObservatoryError.js";
import { generateMockResult } from "../data/Result.js";

const API_URL = "www.observatory.mozilla/api";

const MOCK_CONF: ObservatoryConfig = { host: "www.website.test" };
const MOCK_RESULT = generateMockResult(MOCK_CONF);

describe("Client", () => {
	beforeAll(() => {
		env.SCODI_OBSERVATORY_API_URL = API_URL;
		vi.spyOn(Request, "post").mockImplementation(() =>
			Promise.resolve(MOCK_RESULT),
		);
	});

	afterAll(() => {
		vi.restoreAllMocks();
	});

	env.SCODI_OBSERVATORY_API_URL = API_URL;

	it("Analyze with valid configuration", async () => {
		const client = new Client();

		const scan = await client.requestResult(MOCK_CONF);

		expect(scan).toStrictEqual(MOCK_RESULT);
	});

	it("Analyze with invalid configuration", async () => {
		const CONF = {} as ObservatoryConfig;

		const client = new Client();

		try {
			await client.requestResult(CONF);
		} catch (e) {
			expect(e).toHaveProperty("error");
		}
	});

	it("Analyze with an API error response", async () => {
		vi.mocked(Request.post).mockResolvedValueOnce({
			error: "invalid-hostname-lookup",
			message: "www.website.test cannot be resolved",
		});

		const client = new Client();
		const promise = client.requestResult(MOCK_CONF);

		await expect(promise).rejects.toThrow(ObservatoryError);
		await expect(promise).rejects.toThrow("invalid-hostname-lookup");
	});

	it("Analyze with a response that does not match the expected schema", async () => {
		vi.mocked(Request.post).mockResolvedValueOnce({
			error: null,
			// grade, score, scanned_at and details_url are missing
		});

		const client = new Client();
		const promise = client.requestResult(MOCK_CONF);

		await expect(promise).rejects.toThrow(ObservatoryError);
		await expect(promise).rejects.toThrow(
			"Unexpected response from the Observatory API",
		);
	});
});
