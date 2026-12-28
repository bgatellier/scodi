import type { JsonValue } from "type-fest";
import { isErrnoException } from "../../error/ErrnoException.js";
import { InvalidArgumentError } from "../../error/InvalidArgumentError.js";
import { readFile } from "../../filesystem/fs.js";
import { snakeCaseToCamelCase } from "../../text/case.js";
import type { CliOptionDefinition } from "../CommonOption.js";

/**
 * Options as received by the command action, before parsing.
 *
 * cac parses the argv with mri, which converts numeric-looking values
 * to numbers: the values are therefore typed as unknown and are parsed
 * by the parse functions below, in the command action.
 */
export interface RawAnalysisOptions {
	verbose?: boolean;
	config?: unknown;
	threshold?: unknown;
	exceptListeners?: unknown;
	onlyListeners?: unknown;
}

// the keys are used to create the options names:
// - options long names: keys names
// - options short names: first letter of the keys names
const ANALYSIS_OPTIONS: {
	[key in keyof Omit<RawAnalysisOptions, "verbose">]-?: string;
} = {
	config: "config",
	threshold: "threshold",
	exceptListeners: "except-listeners",
	onlyListeners: "only-listeners",
};

function parseConfig(config: string): JsonValue {
	return JSON.parse(config) as JsonValue;
}

/**
 * Parse the --config option value.
 * Accepts either a file path to a JSON file, either an inline JSON.
 * Additional JSON schema validation is done in a dedicated validation process.
 */
export function parseConfigOption(value: unknown): JsonValue {
	// cac may have converted a numeric-looking value to a number
	const config = String(value);

	try {
		const configStringified = readFile(config);

		return parseConfig(configStringified);
	} catch (error) {
		if (isErrnoException(error)) {
			// triggered if the file cannot be read (e.g. invalid path)
			try {
				return parseConfig(config);
			} catch (_error) {
				throw new InvalidArgumentError(
					"The configuration is neither a file or a valid stringified JSON. Please check the file path or the JSON syntax.",
				);
			}
		} else if (error instanceof SyntaxError) {
			throw new InvalidArgumentError(
				"The content of the configuration file cannot be parsed as JSON. Please check the syntax.",
			);
		}

		throw error;
	}
}

/**
 * Parse the --threshold option value.
 * Accepts a number.
 * Additional JSON schema validation is done in a dedicated validation process.
 */
export function parseThresholdOption(value: unknown): number {
	const threshold = Number(value);

	if (Number.isNaN(threshold)) {
		throw new InvalidArgumentError("Must be a number");
	}

	return threshold;
}

/**
 * Parse the --except-listeners and --only-listeners option values.
 * Accepts a comma-separated list of string.
 * Additional JSON schema validation is done in a dedicated validation process.
 */
export function parseListenersOption(value: unknown): string[] {
	return String(value).split(",");
}

/**
 * Create the --config option definition.
 */
export function createConfigOption(): CliOptionDefinition {
	return {
		rawName: `-${ANALYSIS_OPTIONS.config[0]}, --${ANALYSIS_OPTIONS.config} <${ANALYSIS_OPTIONS.config}>`,
		description: "Path to the JSON configuration file",
	};
}

/**
 * Create the --threshold option definition.
 */
export function createThresholdOption(): CliOptionDefinition {
	return {
		rawName: `-${ANALYSIS_OPTIONS.threshold[0]}, --${ANALYSIS_OPTIONS.threshold} <${ANALYSIS_OPTIONS.threshold}>`,
		description:
			"A threshold between 0 and 100 that you want to reach with the analysis",
	};
}

/**
 * Create the --except-listeners option definition.
 */
export function createExceptListenersOption(): CliOptionDefinition {
	return {
		rawName: `--le, --${ANALYSIS_OPTIONS.exceptListeners} <${snakeCaseToCamelCase(
			ANALYSIS_OPTIONS.exceptListeners,
		)}>`,
		description:
			"A comma-separated list of listener modules that will not be triggered after the analysis is done",
	};
}

/**
 * Create the --only-listeners option definition.
 */
export function createOnlyListenersOption(): CliOptionDefinition {
	return {
		rawName: `--lo, --${ANALYSIS_OPTIONS.onlyListeners} <${snakeCaseToCamelCase(
			ANALYSIS_OPTIONS.onlyListeners,
		)}>`,
		description:
			"A comma-separated list of listener modules that will be triggered after the analysis is done",
	};
}
