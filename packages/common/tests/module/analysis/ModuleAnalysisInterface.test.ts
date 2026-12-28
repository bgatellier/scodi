import { describe, expect, it } from "vitest";
import { isModuleAnalysis } from "../../../src/module/analysis/ModuleAnalysisInterface.js";
import { Module } from "../../../src/module/Module.js";
import type { ModuleMetadata } from "../../../src/module/ModuleMetadata.js";

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "analysis",
};

class AnalysisModule extends Module {
	startAnalysis() {
		return Promise.resolve(null);
	}
}

class OwnPropertyAnalysisModule extends Module {
	startAnalysis = () => Promise.resolve(null);
}

class NotCallableAnalysisModule extends Module {
	startAnalysis = "not a function";
}

class PlainModule extends Module {}

describe("isModuleAnalysis", () => {
	it("returns true when the module defines startAnalysis on its prototype", () => {
		expect(isModuleAnalysis(new AnalysisModule(moduleMetadata, "normal"))).toBe(
			true,
		);
	});

	it("returns true when the module defines startAnalysis as an own property", () => {
		expect(
			isModuleAnalysis(new OwnPropertyAnalysisModule(moduleMetadata, "normal")),
		).toBe(true);
	});

	it("returns false when startAnalysis is defined but not callable", () => {
		expect(
			isModuleAnalysis(new NotCallableAnalysisModule(moduleMetadata, "normal")),
		).toBe(false);
	});

	it("returns false when the module does not define startAnalysis", () => {
		expect(isModuleAnalysis(new PlainModule(moduleMetadata, "normal"))).toBe(
			false,
		);
	});
});
