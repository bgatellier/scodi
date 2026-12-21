import { describe, expect, it } from "bun:test";
import { Migrator } from "@mikro-orm/migrations";
import { MySqlDriver } from "@mikro-orm/mysql";
import { ReportEntitySchema, ServiceEntitySchema } from "@scodi/common";
import config from "../../src/config/mikro-orm.config.js";
import { Migration20230702150637 } from "../../src/migrations/Migration20230702150637.js";
import { DATABASE_URL } from "../helpers/setup.js";

describe("mikro-orm config", () => {
	it("targets the scodi database", () => {
		expect(config.dbName).toBe("scodi");
		expect(config.clientUrl).toBe(DATABASE_URL);
	});

	it("registers the report and service entities", () => {
		expect(config.entities).toStrictEqual([
			ReportEntitySchema,
			ServiceEntitySchema,
		]);
	});

	it("registers the migration without snapshot", () => {
		expect(config.migrations?.snapshot).toBe(false);
		expect(config.migrations?.migrationsList).toStrictEqual([
			{
				name: "Migration20230702150637",
				class: Migration20230702150637,
			},
		]);
	});

	it("uses the utf8mb4 charset and collation", () => {
		expect(config.charset).toBe("utf8mb4");
		expect(config.collate).toBe("utf8mb4_general_ci");
	});

	it("registers the migrator extension and the MySQL driver", () => {
		expect(config.extensions).toContain(Migrator);
		expect(config.driver).toBe(MySqlDriver);
	});
});
