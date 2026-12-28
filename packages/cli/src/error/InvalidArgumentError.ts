/**
 * Thrown when a CLI option value is invalid.
 *
 * Equivalent of commander's InvalidArgumentError, which cac does not
 * provide.
 */
export class InvalidArgumentError extends Error {
	constructor(message: string) {
		super(message);

		// @see {@link https://github.com/Microsoft/TypeScript-wiki/blob/main/Breaking-Changes.md#extending-built-ins-like-error-array-and-map-may-no-longer-work}
		Object.setPrototypeOf(this, InvalidArgumentError.prototype);
	}
}
