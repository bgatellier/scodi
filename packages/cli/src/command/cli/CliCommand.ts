import { argv } from "node:process";
import { Command } from "commander";
// The build bundles every source file into lib/index.js, which flattens the
// directory tree: a path relative to import.meta.url would not point to the
// package.json anymore. Importing it inlines its content in the bundle.
import ownPackageJson from "../../../package.json" with { type: "json" };
import { loadModulesMetadata } from "../../module/ModuleLoader.js";
import {
	createAnalysisSubcommand,
	createAnalysisSubcommandCallback,
} from "../analysis/AnalysisCommand.js";
import {
	createServerSubcommand,
	createServerSubcommandCallback,
} from "../server/ServerCommand.js";

/**
 * Create the Commander Command object.
 * Set the command version to match the one defined in the package.json file.
 */
function createCommand(): Command {
	const cmd = new Command();

	cmd.version(ownPackageJson.version ?? "");

	return cmd;
}

/**
 * 1. Load every modules referenced in package.json.
 * 2. Create the CLI command: one CLI argument per analysis and server module.
 */
export async function start(cwd: string): Promise<Command> {
	const cmd = createCommand();
	const [
		analysisModulesMetadataMap,
		listenerModulesMetadataMap,
		serverModulesMetadataMap,
	] = await loadModulesMetadata(cwd);

	// create and add 1 command for each analysis module
	analysisModulesMetadataMap.forEach((packageJsonModule, modulePath) => {
		const callback = createAnalysisSubcommandCallback(
			packageJsonModule,
			modulePath,
		);

		const analysisCommand = createAnalysisSubcommand(
			packageJsonModule.scodi,
			listenerModulesMetadataMap,
			callback,
		);

		cmd.addCommand(analysisCommand);
	});

	// create and add 1 command for each server module
	serverModulesMetadataMap.forEach((packageJsonModule, modulePath: string) => {
		const callback = createServerSubcommandCallback(
			packageJsonModule,
			modulePath,
			analysisModulesMetadataMap,
			listenerModulesMetadataMap,
		);

		const serverCommand = createServerSubcommand(
			packageJsonModule.scodi,
			callback,
		);

		cmd.addCommand(serverCommand);
	});

	return cmd
		.on("command:*", () => {
			cmd.error("Invalid command name.");
		})
		.parseAsync(argv);
}
