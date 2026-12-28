import { describe, expect, it } from "vitest";
import {
	createCorsOption,
	createPortOption,
	parseCorsOption,
	parsePortOption,
} from "../../../src/command/server/ServerOption.js";
import { InvalidArgumentError } from "../../../src/error/InvalidArgumentError.js";

describe("parsePortOption", () => {
	it("parses a number", () => {
		expect(parsePortOption("8080")).toBe(8080);
	});

	it("parses a value already converted to a number by cac", () => {
		expect(parsePortOption(8080)).toBe(8080);
	});

	it("throws an InvalidArgumentError when the value is not a number", () => {
		expect(() => parsePortOption("abc")).toThrowError(InvalidArgumentError);
		expect(() => parsePortOption("abc")).toThrowError("Must be a number");
	});
});

describe("parseCorsOption", () => {
	it("parses a JSON string", () => {
		expect(parseCorsOption('{"origin":"http://127.0.0.1:8080/"}')).toEqual({
			origin: "http://127.0.0.1:8080/",
		});
	});

	it("throws a SyntaxError when the value is not valid JSON", () => {
		expect(() => parseCorsOption("not json")).toThrowError(SyntaxError);
	});
});

describe("option definitions", () => {
	it("creates the --port option definition with a default value of 3000", () => {
		expect(createPortOption()).toEqual({
			rawName: "-p, --port [port]",
			description: "Port that the server is listening to",
			config: { default: 3000 },
		});
	});

	it("creates the --cors option definition", () => {
		expect(createCorsOption()).toEqual({
			rawName: "-c, --cors [cors]",
			description:
				"CORS configuration, as defined in https://github.com/fastify/fastify-cors#options",
		});
	});
});
