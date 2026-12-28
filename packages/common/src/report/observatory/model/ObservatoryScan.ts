import * as v from "valibot";
import { ObservatoryScanGradeSchema } from "../enum/ObservatoryScanGrade.js";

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
