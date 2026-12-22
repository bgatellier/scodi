import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { ObservatoryScanSchema } from "../../../src/report/observatory/model/ObservatoryScan.js";

/**
 * Example success response from the Observatory API v2 documentation.
 * @see {@link https://github.com/mdn/mdn-http-observatory/tree/main?tab=readme-ov-file#result}
 */
const SUCCESS_RESPONSE = {
	id: 77666718,
	details_url:
		"https://developer.mozilla.org/en-US/observatory/analyze?host=mdn.dev",
	algorithm_version: 4,
	scanned_at: "2024-08-12T08:20:18.926Z",
	error: null,
	grade: "A+",
	score: 105,
	status_code: 200,
	tests_failed: 0,
	tests_passed: 10,
	tests_quantity: 10,
};

describe("ObservatoryScanSchema", () => {
	it("accepts the documented success response", () => {
		expect(v.safeParse(ObservatoryScanSchema, SUCCESS_RESPONSE).success).toBe(
			true,
		);
	});

	it("preserves unknown fields so additive API changes flow through", () => {
		const result = v.safeParse(ObservatoryScanSchema, {
			...SUCCESS_RESPONSE,
			newApiField: "new value",
		});

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.output.newApiField).toBe("new value");
		}
	});

	it("rejects an error response", () => {
		expect(
			v.safeParse(ObservatoryScanSchema, {
				error: "invalid-hostname-lookup",
				message: "some.invalid.hostname.dev cannot be resolved",
			}).success,
		).toBe(false);
	});

	it("rejects a response without grade or score", () => {
		expect(
			v.safeParse(ObservatoryScanSchema, {
				details_url: "https://example.test",
				scanned_at: "2024-08-12T08:20:18.926Z",
				error: null,
			}).success,
		).toBe(false);
	});

	it("rejects an unknown grade", () => {
		expect(
			v.safeParse(ObservatoryScanSchema, {
				...SUCCESS_RESPONSE,
				grade: "E",
			}).success,
		).toBe(false);
	});
});
