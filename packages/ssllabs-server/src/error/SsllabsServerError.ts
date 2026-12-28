export class SsllabsServerError extends Error {
	constructor(message: string) {
		super(message);

		Object.setPrototypeOf(this, SsllabsServerError.prototype);
	}
}
