import { describe, expect, it } from "vitest";
import { logger } from "../../src/logger/logger.js";

describe("logger", () => {
	it("is configured with the info level", () => {
		expect(logger.level).toBe("info");
	});

	it("exposes the standard pino logging methods", () => {
		expect(typeof logger.info).toBe("function");
		expect(typeof logger.warn).toBe("function");
		expect(typeof logger.error).toBe("function");
		expect(typeof logger.debug).toBe("function");
		expect(typeof logger.trace).toBe("function");
		expect(typeof logger.fatal).toBe("function");
	});

	it("does not log debug messages at the info level", () => {
		// pino's level filtering: debug < info, so debug is suppressed
		expect(logger.isLevelEnabled("debug")).toBe(false);
		expect(logger.isLevelEnabled("info")).toBe(true);
		expect(logger.isLevelEnabled("warn")).toBe(true);
		expect(logger.isLevelEnabled("error")).toBe(true);
	});
});
