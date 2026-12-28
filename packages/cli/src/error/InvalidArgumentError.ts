/**
 * Thrown when a CLI option value is invalid.
 */
export class InvalidArgumentError extends Error {
	constructor(message: string) {
		super(message);

		Object.setPrototypeOf(this, InvalidArgumentError.prototype);
	}
}
