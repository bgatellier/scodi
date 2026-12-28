import { argv } from "node:process";
import { type CAC, cac } from "cac";
// Import the package.json to read the CLI version. The build (tsc) mirrors
// the src/ directory tree in lib/, so this relative path resolves to the
// package root from both src/ and lib/.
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
 * Create the cac instance.
 * Set the CLI version to match the one defined in the package.json file.
 * The version flags are "-V, --version" (like commander did by default):
 * the cac default "-v" would conflict with the "-v, --verbose" option.
 */
function createCli(): CAC {
	const cli = cac("scodi");

	cli.version(ownPackageJson.version ?? "", "-V, --version");
	cli.help();

	return cli;
}

/**
 * 1. Load every modules referenced in package.json.
 * 2. Create the CLI commands: one CLI command per analysis and server module.
 *
 * @param args The raw CLI arguments, defaults to process.argv. They can be
 * injected to test the CLI without spawning a process.
 */
export async function start(cwd: string, args: string[] = argv): Promise<CAC> {
	const cli = createCli();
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

		createAnalysisSubcommand(
			cli,
			packageJsonModule.scodi,
			listenerModulesMetadataMap,
			callback,
		);
	});

	// create and add 1 command for each server module
	serverModulesMetadataMap.forEach((packageJsonModule, modulePath: string) => {
		const callback = createServerSubcommandCallback(
			packageJsonModule,
			modulePath,
			analysisModulesMetadataMap,
			listenerModulesMetadataMap,
		);

		createServerSubcommand(cli, packageJsonModule.scodi, callback);
	});

	// run: false, then runMatchedCommand() below: cac does not await the
	// action promise in parse(), so the action errors would become unhandled
	// rejections instead of propagating to the caller.
	cli.parse(args, { run: false });

	// --help is already handled by cac during parse() (the help is
	// displayed and the matched command is unset)
	if (cli.options.help === true) {
		return cli;
	}

	if (cli.matchedCommand === undefined) {
		// --version is only handled by cac when no command is matched
		if (cli.options.version === true) {
			return cli;
		}

		if (cli.args.length > 0) {
			throw new Error("Invalid command name.");
		}

		// no command given: display the global help
		cli.outputHelp();

		return cli;
	}

	await cli.runMatchedCommand();

	return cli;
}
