import { logger, Module } from "@scodi/common";

/**
 * Faithful copy of a real scodi module (see packages/observatory):
 * initialize() returns a class instance extending Module, and the
 * constructor logs its initialization when verbose is enabled.
 */
class SecondModule extends Module {
	constructor(moduleMetadata, verbose) {
		super(moduleMetadata, verbose);

		if (verbose) {
			logger.info(`${moduleMetadata.name} initialized.`);
		}
	}
}

export function initialize(moduleMetadata, verbose) {
	return new SecondModule(moduleMetadata, verbose);
}
