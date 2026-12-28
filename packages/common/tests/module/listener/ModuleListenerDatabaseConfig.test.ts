import { describe, expect, it } from "vitest";
import { ReportEntitySchema } from "../../../src/entities/ReportEntity.js";
import { ServiceEntitySchema } from "../../../src/entities/ServiceEntity.js";
import { createDatabaseConfig } from "../../../src/module/listener/ModuleListenerDatabaseConfig.js";

describe("createDatabaseConfig", () => {
	it("sets the database name and the entities on the given options, and returns them", () => {
		const options = {};

		const config = createDatabaseConfig(options);

		expect(config).toBe(options);
		expect(config.dbName).toBe("scodi");
		expect(config.entities).toStrictEqual([
			ReportEntitySchema,
			ServiceEntitySchema,
		]);
	});

	it("disables the migration snapshot when migrations options are provided", () => {
		const config = createDatabaseConfig({
			migrations: { snapshot: true },
		});

		expect(config.migrations?.snapshot).toBe(false);
	});

	it("does not create migrations options when they are absent", () => {
		const config = createDatabaseConfig({});

		expect(config.migrations).toBeUndefined();
	});
});
