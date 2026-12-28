import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { InvalidArgumentError } from "commander";
import type { JsonValue } from "type-fest";
import { afterEach, describe, expect, it } from "vitest";
import {
	createConfigOption,
	createExceptListenersOption,
	createOnlyListenersOption,
	createThresholdOption,
} from "../../../src/command/analysis/AnalysisOption.js";
import { cleanupTempDirs, createTempDir, parseArg } from "../../helpers.js";

afterEach(cleanupTempDirs);

describe("createConfigOption", () => {
	it("parses an inline JSON string", () => {
		const option = createConfigOption();

		expect(
			parseArg<JsonValue>(option, '{"url": "https://www.ipcc.ch"}'),
		).toEqual({
			url: "https://www.ipcc.ch",
		});
	});

	it("parses the content of a JSON file", () => {
		const dir = createTempDir("scodi-config-option-", false);
		const configPath = join(dir, "config.json");
		writeFileSync(configPath, '{"url": "https://www.ipcc.ch"}');
		const option = createConfigOption();

		expect(parseArg<JsonValue>(option, configPath)).toEqual({
			url: "https://www.ipcc.ch",
		});
	});

	it("throws an InvalidArgumentError when the value is neither an existing file nor valid JSON", () => {
		const option = createConfigOption();

		expect(() => parseArg(option, "not-a-file-nor-json")).toThrowError(
			InvalidArgumentError,
		);
		expect(() => parseArg(option, "not-a-file-nor-json")).toThrowError(
			"The configuration is neither a file or a valid stringified JSON. Please check the file path or the JSON syntax.",
		);
	});

	it("throws an InvalidArgumentError when the file content is not valid JSON", () => {
		const dir = createTempDir("scodi-config-option-", false);
		const configPath = join(dir, "config.json");
		writeFileSync(configPath, "{invalid json");
		const option = createConfigOption();

		expect(() => parseArg(option, configPath)).toThrowError(
			InvalidArgumentError,
		);
		expect(() => parseArg(option, configPath)).toThrowError(
			"The content of the configuration file cannot be parsed as JSON. Please check the syntax.",
		);
	});

	it("rethrows the error when reading the file fails with a non-ENOENT error", () => {
		const option = createConfigOption();
		// reading a directory fails with EISDIR, which is neither an ENOENT
		// ErrnoException nor a SyntaxError: the error is rethrown as-is
		const dir = createTempDir("scodi-config-option-", false);

		let caught: unknown;
		try {
			parseArg(option, dir);
		} catch (error) {
			caught = error;
		}

		expect(caught).toBeDefined();
		expect((caught as NodeJS.ErrnoException).code).toBe("EISDIR");
		expect(caught).not.toBeInstanceOf(InvalidArgumentError);
	});
});

describe("createThresholdOption", () => {
	it("parses a number", () => {
		const option = createThresholdOption();

		expect(parseArg<number>(option, "83")).toBe(83);
	});

	it("throws an InvalidArgumentError when the value is not a number", () => {
		const option = createThresholdOption();

		expect(() => parseArg(option, "abc")).toThrowError(InvalidArgumentError);
		expect(() => parseArg(option, "abc")).toThrowError("Must be a number");
	});
});

describe("createExceptListenersOption", () => {
	it("parses a comma-separated list of listeners", () => {
		const option = createExceptListenersOption();

		expect(parseArg<string[]>(option, "listener1,listener2")).toEqual([
			"listener1",
			"listener2",
		]);
	});
});

describe("createOnlyListenersOption", () => {
	it("parses a comma-separated list of listeners", () => {
		const option = createOnlyListenersOption();

		expect(parseArg<string[]>(option, "listener1")).toEqual(["listener1"]);
	});
});
