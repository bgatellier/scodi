import type { Command } from "cac";

export interface CommonOptions {
	verbose: boolean;
}

/**
 * Definition of a CLI option, ready to be registered on a cac Command
 * with addOption().
 *
 * cac does not support custom value parsers (like commander's
 * argParser): the raw values are parsed later, in the command action,
 * by the dedicated parse functions of each option module.
 */
export interface CliOptionDefinition {
	rawName: string;
	description: string;
	config?: { default?: unknown };
}

/**
 * Register an option definition on a cac Command.
 */
export function addOption(
	command: Command,
	option: CliOptionDefinition,
): Command {
	return command.option(option.rawName, option.description, option.config);
}

export function createVerboseOption(): CliOptionDefinition {
	return {
		rawName: "-v, --verbose",
		description: "Displays debug informations",
		config: { default: false },
	};
}
