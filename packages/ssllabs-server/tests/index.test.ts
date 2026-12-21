import { describe, expect, it } from "bun:test";
import type { ModuleMetadata } from "@scodi/common";
import { initialize } from "../src/index.js";
import { SsllabsServerModule } from "../src/SsllabsServerModule.js";

const MODULE_METADATA: ModuleMetadata = {
	id: "ssllabs-server-test",
	type: "analysis",
	name: "Scodi SSLLabs Server Test",
	service: {
		name: "SSLLabs Server Test",
	},
};

describe("initialize", () => {
	it("returns a SsllabsServerModule built from the metadata", () => {
		const module = initialize(MODULE_METADATA, false);

		expect(module).toBeInstanceOf(SsllabsServerModule);
		expect(module.id).toBe(MODULE_METADATA.id);
		expect(module.name).toBe(MODULE_METADATA.name);
		expect(module.service).toEqual(MODULE_METADATA.service);
		expect(module.verbose).toBe(false);
	});
});
