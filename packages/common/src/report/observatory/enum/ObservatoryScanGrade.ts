import * as v from "valibot";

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
