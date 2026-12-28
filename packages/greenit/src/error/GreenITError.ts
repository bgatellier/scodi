export class GreenITError extends Error {
	constructor(message?: string, options?: ErrorOptions) {
		super(message, options);

		Object.setPrototypeOf(this, GreenITError.prototype);
	}
}
