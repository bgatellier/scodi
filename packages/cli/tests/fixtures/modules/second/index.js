import { logger, Module } from "@scodi/common";

/**
 * Faithful copy of a real scodi module (see packages/observatory):
 * initialize() returns a class instance extending Module, and the
 * constructor logs its initialization when the log is verbose.
 */
class SecondModule extends Module {
	constructor(moduleMetadata, log) {
		super(moduleMetadata, log);

		if (log === "verbose") {
			logger.info(`${moduleMetadata.name} initialized.`);
		}
	}
}

export function initialize(moduleMetadata, log) {
	return new SecondModule(moduleMetadata, log);
}
