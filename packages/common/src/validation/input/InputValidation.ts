import Ajv, { type AnySchema } from "ajv";
import AjvErrors from "ajv-errors";
import { InputError } from "../../error/InputError.js";

export function validateInput<ValidatedType>(
	data: unknown,
	schema: AnySchema,
): ValidatedType {
	const ajv = new Ajv.default({ allErrors: true });
	AjvErrors.default(ajv);
	const validate = ajv.compile(schema);

	if (!validate(data)) {
		throw new InputError(validate.errors ?? []);
	}

	return data as ValidatedType;
}
