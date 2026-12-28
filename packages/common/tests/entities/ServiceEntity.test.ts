import { describe, expect, it } from "vitest";
import {
	ServiceEntity,
	ServiceEntitySchema,
} from "../../src/entities/ServiceEntity.js";

describe("ServiceEntity", () => {
	it("copies the service name", () => {
		const entity = new ServiceEntity({ name: "Mozilla Observatory" });

		expect(entity.name).toBe("Mozilla Observatory");
	});
});

describe("ServiceEntitySchema", () => {
	it("maps the service table", () => {
		expect(ServiceEntitySchema.tableName).toBe("service");
	});

	it("declares the name as primary key", () => {
		expect(ServiceEntitySchema.properties.name).toStrictEqual({
			type: "string",
			primary: true,
		});
	});
});
