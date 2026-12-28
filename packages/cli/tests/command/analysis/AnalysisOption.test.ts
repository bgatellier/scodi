import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	createConfigOption,
	createExceptListenersOption,
	createOnlyListenersOption,
	createThresholdOption,
	parseConfigOption,
	parseListenersOption,
	parseThresholdOption,
} from "../../../src/command/analysis/AnalysisOption.js";
import { InvalidArgumentError } from "../../../src/error/InvalidArgumentError.js";
import { cleanupTempDirs, createTempDir } from "../../helpers.js";

afterEach(cleanupTempDirs);

describe("parseConfigOption", () => {
	it("parses an inline JSON string", () => {
		expect(parseConfigOption('{"url": "https://www.ipcc.ch"}')).toEqual({
			url: "https://www.ipcc.ch",
		});
	});

	it("parses the content of a JSON file", () => {
		const dir = createTempDir("scodi-config-option-", false);
		const configPath = join(dir, "config.json");
		writeFileSync(configPath, '{"url": "https://www.ipcc.ch"}');

		expect(parseConfigOption(configPath)).toEqual({
			url: "https://www.ipcc.ch",
		});
	});

	it("throws an InvalidArgumentError when the value is neither an existing file nor valid JSON", () => {
		expect(() => parseConfigOption("not-a-file-nor-json")).toThrowError(
			InvalidArgumentError,
		);
		expect(() => parseConfigOption("not-a-file-nor-json")).toThrowError(
			"The configuration is neither a file or a valid stringified JSON. Please check the file path or the JSON syntax.",
		);
	});

	it("throws an InvalidArgumentError when the file content is not valid JSON", () => {
		const dir = createTempDir("scodi-config-option-", false);
		const configPath = join(dir, "config.json");
		writeFileSync(configPath, "{invalid json");

		expect(() => parseConfigOption(configPath)).toThrowError(
			InvalidArgumentError,
		);
		expect(() => parseConfigOption(configPath)).toThrowError(
			"The content of the configuration file cannot be parsed as JSON. Please check the syntax.",
		);
	});

	it("rethrows the error when reading the file fails with a non-ENOENT error", () => {
		// reading a directory fails with EISDIR, which is neither an ENOENT
		// ErrnoException nor a SyntaxError: the error is rethrown as-is
		const dir = createTempDir("scodi-config-option-", false);

		let caught: unknown;
		try {
			parseConfigOption(dir);
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeDefined();
		expect((caught as NodeJS.ErrnoException).code).toBe("EISDIR");
		expect(caught).not.toBeInstanceOf(InvalidArgumentError);
	});
});

describe("parseThresholdOption", () => {
	it("parses a number", () => {
		expect(parseThresholdOption("83")).toBe(83);
	});

	it("parses a value already converted to a number by cac", () => {
		expect(parseThresholdOption(83)).toBe(83);
	});

	it("throws an InvalidArgumentError when the value is not a number", () => {
		expect(() => parseThresholdOption("abc")).toThrowError(
			InvalidArgumentError,
		);
		expect(() => parseThresholdOption("abc")).toThrowError("Must be a number");
	});
});

describe("parseListenersOption", () => {
	it("parses a comma-separated list of listeners", () => {
		expect(parseListenersOption("listener1,listener2")).toEqual([
			"listener1",
			"listener2",
		]);
	});

	it("parses a single listener", () => {
		expect(parseListenersOption("listener1")).toEqual(["listener1"]);
	});
});

describe("option definitions", () => {
	it("creates the --config option definition", () => {
		expect(createConfigOption()).toEqual({
			rawName: "-c, --config <config>",
			description: "Path to the JSON configuration file",
		});
	});

	it("creates the --threshold option definition", () => {
		expect(createThresholdOption()).toEqual({
			rawName: "-t, --threshold <threshold>",
			description:
				"A threshold between 0 and 100 that you want to reach with the analysis",
		});
	});

	it("creates the --except-listeners option definition", () => {
		expect(createExceptListenersOption()).toEqual({
			rawName: "--le, --except-listeners <exceptListeners>",
			description:
				"A comma-separated list of listener modules that will not be triggered after the analysis is done",
		});
	});

	it("creates the --only-listeners option definition", () => {
		expect(createOnlyListenersOption()).toEqual({
			rawName: "--lo, --only-listeners <onlyListeners>",
			description:
				"A comma-separated list of listener modules that will be triggered after the analysis is done",
		});
	});
});
