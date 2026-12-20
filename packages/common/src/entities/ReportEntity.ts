import { Cascade, EntitySchema } from "@mikro-orm/core";
import type Report from "../report/Report.js";
import type { GenericReport } from "../report/Report.js";
import type { ServiceEntity } from "./ServiceEntity.js";
import { ServiceEntitySchema } from "./ServiceEntity.js";

export class ReportEntity<Result> {
	id!: number;

	analyzedUrl!: Report["analyzedUrl"];

	date!: Report["date"];

	grade!: Report["grade"];

	normalizedGrade!: Report["normalizedGrade"];

	result!: Result;

	resultUrl: Report["resultUrl"];

	service!: ServiceEntity;

	constructor(report: GenericReport<Result>) {
		this.analyzedUrl = report.analyzedUrl;
		this.date = report.date;
		this.grade = report.grade;
		this.normalizedGrade = report.normalizedGrade;
		this.result = report.result;
		this.resultUrl = report.resultUrl;
	}
}

/**
 * The schema declares the column types explicitly: no metadata provider is
 * needed, so the published (bundled) package does not require the TypeScript
 * sources of the entities.
 */
export const ReportEntitySchema = new EntitySchema<ReportEntity<unknown>>({
	class: ReportEntity,
	tableName: "report",
	properties: {
		id: { type: "number", primary: true, autoincrement: true },
		analyzedUrl: { type: "string" },
		date: { type: "Date" },
		grade: { type: "string" },
		normalizedGrade: { type: "number" },
		result: { type: "json" },
		resultUrl: { type: "string", nullable: true },
		service: {
			kind: "m:1",
			entity: () => ServiceEntitySchema,
			cascade: [Cascade.PERSIST],
		},
	},
});
