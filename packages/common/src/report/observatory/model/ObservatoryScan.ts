import * as v from "valibot";
import { ObservatoryScanGradeSchema } from "../enum/ObservatoryScanGrade.js";

/**
 * Validate a raw Observatory API scan response.
 *
 * Required fields are the ones Scodi consumes (grade and score for the
 * report, scanned_at and details_url for the module) plus the error
 * discriminator (null on success). The other documented fields are validated
 * when present. Unknown fields are preserved so additive API changes keep
 * flowing through.
 *
 * @see {@link https://github.com/mdn/mdn-http-observatory/tree/main?tab=readme-ov-file#result}
 */
export const ObservatoryScanSchema = v.looseObject({
	id: v.optional(v.number()),
	details_url: v.string(),
	algorithm_version: v.optional(v.number()),
	scanned_at: v.string(),
	error: v.null(),
	grade: ObservatoryScanGradeSchema,
	score: v.number(),
	status_code: v.optional(v.number()),
	tests_failed: v.optional(v.number()),
	tests_passed: v.optional(v.number()),
	tests_quantity: v.optional(v.number()),
});

export type ObservatoryScan = v.InferOutput<typeof ObservatoryScanSchema>;
