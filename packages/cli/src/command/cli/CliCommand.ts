import { argv } from "node:process";
import { type CAC, cac } from "cac";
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
 * Create the cac instance with the CLI version from package.json.
 */
function createCli(): CAC {
	const cli = cac("scodi");

	cli.version(ownPackageJson.version ?? "");
	cli.help();

	return cli;
}

/**
 * 1. Load every package referenced in package.json.
 * 2. Create the CLI commands: one CLI command per analysis and server package.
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

	serverModulesMetadataMap.forEach((packageJsonModule, modulePath: string) => {
		const callback = createServerSubcommandCallback(
			packageJsonModule,
			modulePath,
			analysisModulesMetadataMap,
			listenerModulesMetadataMap,
		);

		createServerSubcommand(cli, packageJsonModule.scodi, callback);
	});

	cli.parse(args, { run: false });

	if (cli.options.help === true) {
		return cli;
	}

	if (cli.matchedCommand === undefined) {
		if (cli.options.version === true) {
			return cli;
		}

		if (cli.args.length > 0) {
			throw new Error("Invalid command name.");
		}

		cli.outputHelp();

		return cli;
	}

	await cli.runMatchedCommand();

	return cli;
}
