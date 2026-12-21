import { describe, expect, it } from "bun:test";
import type { ModuleMetadata } from "@scodi/common";
import { initialize } from "../src/index.js";
import { MySQLModule } from "../src/MySQLModule.js";

const MODULE_METADATA: ModuleMetadata = {
	id: "mysql-test",
	type: "listener:database",
	name: "Scodi MySQL Test",
	service: {
		name: "MySQL Test",
	},
};

describe("initialize", () => {
	it("returns a MySQLModule built from the metadata", () => {
		const module = initialize(MODULE_METADATA, false);

		expect(module).toBeInstanceOf(MySQLModule);
		expect(module.id).toBe(MODULE_METADATA.id);
		expect(module.name).toBe(MODULE_METADATA.name);
		expect(module.service).toEqual(MODULE_METADATA.service);
		expect(module.verbose).toBe(false);
	});
});
