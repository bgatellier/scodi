import type { ErrorObject } from "ajv";

export class InputError extends Error {
	override cause: ErrorObject[] = [];

	constructor(errors: ErrorObject[]) {
		super("Something went wrong with the input validation");

		Object.setPrototypeOf(this, InputError.prototype);

		this.cause = errors;
	}
}
