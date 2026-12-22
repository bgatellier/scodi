import * as v from "valibot";

/**
 * Possible grades of a scan
 * @see {@link https://developer.mozilla.org/en-US/observatory/docs/tests_and_scoring#grading_chart}
 */
export const ObservatoryScanGradeSchema = v.picklist([
	"A+",
	"A",
	"A-",
	"B+",
	"B",
	"B-",
	"C+",
	"C",
	"C-",
	"D+",
	"D",
	"D-",
	"F",
]);

export type ObservatoryScanGrade = v.InferOutput<
	typeof ObservatoryScanGradeSchema
>;
