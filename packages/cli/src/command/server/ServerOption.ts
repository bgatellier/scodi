import type { JsonValue } from "type-fest";
import { InvalidArgumentError } from "../../error/InvalidArgumentError.js";
import type { CliOptionDefinition } from "../CommonOption.js";

/**
 * Options as received by the command action, before parsing.
 */
export interface RawServerOptions {
	log?: unknown;
	port?: unknown;
	cors?: unknown;
}

const SERVER_OPTIONS: {
	[key in keyof Omit<RawServerOptions, "log">]-?: string;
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
