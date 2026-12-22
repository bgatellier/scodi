import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { formatValidationIssues } from "../../src/validation/formatValidationIssues.js";

describe("formatValidationIssues", () => {
	it("formats issues with their path", () => {
		const schema = v.looseObject({
			host: v.string(),
			endpoints: v.array(v.looseObject({ grade: v.string() })),
		});
		const result = v.safeParse(schema, {
			host: 42,
			endpoints: [{ grade: 1 }],
		});

		if (result.success) {
			throw new Error("Expected the parsing to fail");
		}

		const formatted = formatValidationIssues(result.issues);

		expect(formatted).toContain("host:");
		expect(formatted).toContain("endpoints.0.grade:");
	});

	it("formats root issues", () => {
		const result = v.safeParse(v.string(), 42);

		if (result.success) {
			throw new Error("Expected the parsing to fail");
		}

		expect(formatValidationIssues(result.issues)).toContain("Expected string");
	});
});
