import { describe, expect, it } from "vitest";
import { isModuleListener } from "../../../src/module/listener/ModuleListenerInterface.js";
import { Module } from "../../../src/module/Module.js";
import type { ModuleMetadata } from "../../../src/module/ModuleMetadata.js";

const moduleMetadata: ModuleMetadata = {
	id: "scodi-test",
	name: "Scodi Test",
	service: { name: "Test service" },
	type: "listener",
};

class ListenerModule extends Module {
	notifyAnalysisDone() {
		return Promise.resolve(null);
	}
}

class OwnPropertyListenerModule extends Module {
	notifyAnalysisDone = () => Promise.resolve(null);
}

class NotCallableListenerModule extends Module {
	notifyAnalysisDone = "not a function";
}

class PlainModule extends Module {}

describe("isModuleListener", () => {
	it("returns true when the module defines notifyAnalysisDone on its prototype", () => {
		expect(isModuleListener(new ListenerModule(moduleMetadata, "normal"))).toBe(
			true,
		);
	});

	it("returns true when the module defines notifyAnalysisDone as an own property", () => {
		expect(
			isModuleListener(new OwnPropertyListenerModule(moduleMetadata, "normal")),
		).toBe(true);
	});

	it("returns false when notifyAnalysisDone is defined but not callable", () => {
		expect(
			isModuleListener(new NotCallableListenerModule(moduleMetadata, "normal")),
		).toBe(false);
	});

	it("returns false when the module does not define notifyAnalysisDone", () => {
		expect(isModuleListener(new PlainModule(moduleMetadata, "normal"))).toBe(
			false,
		);
	});
});
