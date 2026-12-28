export class ObservatoryError extends Error {
	constructor(message?: string, options?: ErrorOptions) {
		super(message, options);

		Object.setPrototypeOf(this, ObservatoryError.prototype);
	}
}
