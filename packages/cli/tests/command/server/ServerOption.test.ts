import { Command, InvalidArgumentError } from "commander";
import type { JsonValue } from "type-fest";
import { describe, expect, it } from "vitest";
import {
	createCorsOption,
	createPortOption,
} from "../../../src/command/server/ServerOption.js";
import { parseArg } from "../../helpers.js";

describe("createPortOption", () => {
	it("parses a number", () => {
		const option = createPortOption();

		expect(parseArg<number>(option, "8080")).toBe(8080);
	});

	it("throws an InvalidArgumentError when the value is not a number", () => {
		const option = createPortOption();

		expect(() => parseArg(option, "abc")).toThrowError(InvalidArgumentError);
		expect(() => parseArg(option, "abc")).toThrowError("Must be a number");
	});

	it("defaults to 3000", () => {
		const program = new Command();
		program.addOption(createPortOption());

		program.parse([], { from: "user" });

		expect(program.opts()).toHaveProperty("port", 3000);
	});
});

describe("createCorsOption", () => {
	it("parses a JSON string", () => {
		const option = createCorsOption();

		expect(
			parseArg<JsonValue>(option, '{"origin":"http://127.0.0.1:8080/"}'),
		).toEqual({
			origin: "http://127.0.0.1:8080/",
		});
	});

	it("throws a SyntaxError when the value is not valid JSON", () => {
		const option = createCorsOption();

		expect(() => parseArg(option, "not json")).toThrowError(SyntaxError);
	});
});
