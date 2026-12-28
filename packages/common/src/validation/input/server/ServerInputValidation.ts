import type { SchemaObject } from "ajv";
import type { ValidatedServerInput } from "../../../input/ServerInput.js";
import { validateInput } from "../InputValidation.js";
import logSchema from "../schema/log.json" with { type: "json" };
import corsSchema from "./schema/cors.json" with { type: "json" };
import portSchema from "./schema/port.json" with { type: "json" };

function getValidationSchema(): SchemaObject {
	return {
		type: "object",
		properties: {
			cors: corsSchema,
			port: portSchema,
			log: logSchema,
		},
		additionalProperties: false,
		// customize error messages with ajv-errors
		errorMessage: {
			properties: {
				log: "log should be one of: verbose, normal",
			},
		},
	};
}

/**
 * Validate that the server options are correct.
 * Throws InputError if not.
 *
 * @throws {InputError}
 */
export function validateServerInput(data: unknown): ValidatedServerInput {
	const schema = getValidationSchema();

	return validateInput<ValidatedServerInput>(data, schema);
}
