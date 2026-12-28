import { Cascade } from "@mikro-orm/core";
import { describe, expect, it } from "vitest";
import {
	ReportEntity,
	ReportEntitySchema,
} from "../../src/entities/ReportEntity.js";
import { ServiceEntitySchema } from "../../src/entities/ServiceEntity.js";
import type { GenericReport } from "../../src/report/Report.js";
import type { Result } from "../../src/report/Result.js";

/**
 * Build a complete GenericReport<Result> mock.
 * All required properties are provided so no type assertion is needed.
 */
const createReport = (resultUrl?: string): GenericReport<Result> => ({
	analyzedUrl: "https://www.website.test/",
	date: new Date("2024-08-12T08:20:18.926Z"),
	resultUrl,
	service: { name: "GreenIT Analysis CLI" },
	inputs: { config: { url: "https://www.website.test/" } },
	result: { ecoIndex: 50, grade: "B" },
	grade: "B",
	normalizedGrade: 50,
	displayGrade: () => "B (50/100)",
	isThresholdReached: () => undefined,
});

describe("ReportEntity", () => {
	it("copies the report fields", () => {
		const entity = new ReportEntity(
			createReport("https://greenit.example.test/reports/1"),
		);

		expect(entity.analyzedUrl).toBe("https://www.website.test/");
		expect(entity.date).toEqual(new Date("2024-08-12T08:20:18.926Z"));
		expect(entity.grade).toBe("B");
		expect(entity.normalizedGrade).toBe(50);
		expect(entity.result).toStrictEqual({ ecoIndex: 50, grade: "B" });
		expect(entity.resultUrl).toBe("https://greenit.example.test/reports/1");
	});

	it("keeps the result url undefined when the report has none", () => {
		expect(new ReportEntity(createReport()).resultUrl).toBeUndefined();
	});
});

describe("ReportEntitySchema", () => {
	it("maps the report table", () => {
		expect(ReportEntitySchema.tableName).toBe("report");
	});

	it("declares an autoincremented numeric primary key", () => {
		expect(ReportEntitySchema.properties.id).toStrictEqual({
			type: "number",
			primary: true,
			autoincrement: true,
		});
	});

	it("declares a nullable result url", () => {
		expect(ReportEntitySchema.properties.resultUrl).toStrictEqual({
			type: "string",
			nullable: true,
		});
	});

	it("declares a many-to-one relation to the service with a persist cascade", () => {
		const service = ReportEntitySchema.properties.service;

		expect(service.kind).toBe("m:1");
		expect(service.entity()).toBe(ServiceEntitySchema);
		expect(service.cascade).toStrictEqual([Cascade.PERSIST]);
	});
});
