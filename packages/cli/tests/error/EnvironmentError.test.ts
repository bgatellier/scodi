import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { EnvironmentError } from "../../src/error/EnvironmentError.js";

const schema = v.object({
	SCODI_TEST_URL: v.message(
		v.pipe(v.string(), v.url()),
		"SCODI_TEST_URL must be a valid URL",
	),
	SCODI_TEST_NAME: v.pipe(v.string(), v.nonEmpty()),
});

describe("EnvironmentError", () => {
	it("rewords missing keys as missing environment variables", () => {
		const result = v.safeParse(schema, {});
		expect(result.success).toBe(false);
		if (result.success) return;

		const error = new EnvironmentError(result.issues);

		expect(error).toBeInstanceOf(Error);
		expect(error.message).toContain(
			"Missing environment variable: SCODI_TEST_URL",
		);
		expect(error.message).toContain(
			"Missing environment variable: SCODI_TEST_NAME",
		);
		expect(error.message).not.toContain("Invalid key");
	});

	it("keeps the original message of present-but-invalid values", () => {
		const result = v.safeParse(schema, {
			SCODI_TEST_URL: "not-a-url",
			SCODI_TEST_NAME: "scodi",
		});
		expect(result.success).toBe(false);
		if (result.success) return;

		const error = new EnvironmentError(result.issues);

		expect(error.message).toContain("SCODI_TEST_URL must be a valid URL");
		expect(error.message).not.toContain("Missing environment variable");
	});

	it("mixes reworded and original messages in a single report", () => {
		const result = v.safeParse(schema, { SCODI_TEST_URL: "not-a-url" });
		expect(result.success).toBe(false);
		if (result.success) return;

		const error = new EnvironmentError(result.issues);

		expect(error.message).toContain(
			"Missing environment variable: SCODI_TEST_NAME",
		);
		expect(error.message).toContain("SCODI_TEST_URL must be a valid URL");
	});

	it("keeps the original message of issues without a path", () => {
		const issue = {
			kind: "validation",
			type: "custom",
			input: null,
			expected: null,
			received: "null",
			message: "Something went wrong",
		} as v.BaseIssue<unknown>;

		const error = new EnvironmentError([issue]);

		expect(error.message).toContain("Something went wrong");
	});

	it("keeps the original message of issues on non-object path items", () => {
		const issue = {
			kind: "validation",
			type: "custom",
			input: null,
			expected: null,
			received: "null",
			message: "Something went wrong",
			path: [
				{ type: "array", origin: "value", input: [], key: 0, value: null },
			],
		} as unknown as v.BaseIssue<unknown>;

		const error = new EnvironmentError([issue]);

		expect(error.message).toContain("Something went wrong");
		expect(error.message).not.toContain("Missing environment variable");
	});

	it("formats each issue on its own line", () => {
		const result = v.safeParse(schema, {});
		expect(result.success).toBe(false);
		if (result.success) return;

		const error = new EnvironmentError(result.issues);
		const lines = error.message.split("\n");

		expect(lines[0]).toBe(
			"Something is wrong with your environment variables:",
		);
		expect(lines).toHaveLength(1 + result.issues.length);
		for (const line of lines.slice(1)) {
			expect(line.startsWith("- ")).toBe(true);
		}
	});
});
