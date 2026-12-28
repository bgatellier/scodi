import type { JsonValue } from "type-fest";
import { InvalidArgumentError } from "../../error/InvalidArgumentError.js";
import type { CliOptionDefinition } from "../CommonOption.js";

/**
 * Options as received by the command action, before parsing.
 *
 * cac parses the argv with mri, which converts numeric-looking values
 * to numbers: the values are therefore typed as unknown and are parsed
 * by the parse functions below, in the command action.
 */
export interface RawServerOptions {
	verbose?: boolean;
	port?: unknown;
	cors?: unknown;
}

// the keys are used to create the options names:
// - options long names: keys names
// - options short names: first letter of the keys names
const SERVER_OPTIONS: {
	[key in keyof Omit<RawServerOptions, "verbose">]-?: string;
} = {
	port: "port",
	cors: "cors",
};

const PORT_DEFAULT = 3000;

/**
 * Parse the --port option value.
 * Accepts a number.
 * Additional JSON schema validation is done in a dedicated validation process.
 */
export function parsePortOption(value: unknown): number {
	const port = Number(value);

	if (Number.isNaN(port)) {
		throw new InvalidArgumentError("Must be a number");
	}

	return port;
}

/**
 * Parse the --cors option value.
 * Accepts a JSON string.
 * Additional JSON schema validation is done in a dedicated validation process.
 */
export function parseCorsOption(value: unknown): JsonValue {
	return JSON.parse(String(value)) as JsonValue;
}

export function createPortOption(): CliOptionDefinition {
	return {
		rawName: `-${SERVER_OPTIONS.port[0]}, --${SERVER_OPTIONS.port} [${SERVER_OPTIONS.port}]`,
		description: "Port that the server is listening to",
		config: { default: PORT_DEFAULT },
	};
}

export function createCorsOption(): CliOptionDefinition {
	return {
		rawName: `-${SERVER_OPTIONS.cors[0]}, --${SERVER_OPTIONS.cors} [${SERVER_OPTIONS.cors}]`,
		description:
			"CORS configuration, as defined in https://github.com/fastify/fastify-cors#options",
	};
}
