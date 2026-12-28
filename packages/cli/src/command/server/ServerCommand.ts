import type { FastifyCorsOptions } from "@fastify/cors";
import {
	type Config,
	type GenericReport,
	InputError,
	type ModuleAnalysisInterface,
	type ModuleListenerInterface,
	type ModuleMetadata,
	type ModuleServerInterface,
	type ParsedServerInput,
	type Result,
	validateServerInput,
} from "@scodi/common";
import type { CAC, Command } from "cac";
import { InvalidArgumentError } from "../../error/InvalidArgumentError.js";
import { checkEnv, initializeModules } from "../../module/ModuleLoader.js";
import { startServer } from "../../module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../module/PackageJson.js";
import { addOption, createVerboseOption } from "../CommonOption.js";
import {
	createCorsOption,
	createPortOption,
	parseCorsOption,
	parsePortOption,
	type RawServerOptions,
} from "./ServerOption.js";

type ServerSubcommandCallback = (
	verbose: boolean,
	port: number,
	corsOptions: FastifyCorsOptions | undefined,
) => Promise<void>;

/**
 * Transform the raw options parsed by cac into the input expected by
 * validateServerInput(). The option values are parsed here because
 * cac does not support custom value parsers.
 * Undefined values are kept as-is so that the validation reports them.
 */
function prepareOptionsForValidation(
	options: RawServerOptions,
): ParsedServerInput {
	return {
		cors:
			options.cors === undefined ? undefined : parseCorsOption(options.cors),
		port:
			options.port === undefined ? undefined : parsePortOption(options.port),
		verbose: options.verbose === true,
	} as ParsedServerInput;
}

/**
 * Create a command dedicated to the given server module
 */
export const createServerSubcommand = (
	cli: CAC,
	moduleMetadata: ModuleMetadata,
	callback: ServerSubcommandCallback,
): Command => {
	const subcommand = cli.command(
		moduleMetadata.id,
		`Starts the ${moduleMetadata.name} server`,
	);

	addOption(subcommand, createVerboseOption());
	addOption(subcommand, createPortOption());
	addOption(subcommand, createCorsOption());

	subcommand.action(async (options: RawServerOptions) => {
		try {
			const unvalidatedInputs = prepareOptionsForValidation(options);
			const { cors, port, verbose } = validateServerInput(unvalidatedInputs);

			await callback(verbose, port, cors);
		} catch (error) {
			const e =
				error instanceof InputError
					? new InvalidArgumentError(error.message)
					: error;

			throw e;
		}
	});

	return subcommand;
};

/**
 * Callback function called once the CLI command has been executed (the user hit "enter").
 * @param config
 * @param threshold
 * @param listenerModulesMetadataMap Filtered map of listener modules metadata and their file path
 */
export function createServerSubcommandCallback(
	packageJsonModule: PackageJsonModule,
	modulePath: string,
	analysisModulesMetadataMap: Map<string, PackageJsonModule>,
	listenerModulesMetadataMap: Map<string, PackageJsonModule>,
): ServerSubcommandCallback {
	return async (
		verbose: boolean,
		port: number,
		cors: FastifyCorsOptions | undefined,
	) => {
		// load environment variables for the server module
		// load environment variables for the analysis modules:
		// do it once at startup instead at each route call
		await checkEnv([modulePath, ...analysisModulesMetadataMap.keys()]);

		// initialize the server, analysis and listeners modules
		const analysisModules = await initializeModules<
			ModuleAnalysisInterface<Config, GenericReport<Result>>
		>(analysisModulesMetadataMap, verbose);
		const listenerModules = await initializeModules<ModuleListenerInterface>(
			listenerModulesMetadataMap,
			verbose,
		);
		const serverModules = await initializeModules<ModuleServerInterface>(
			new Map([[modulePath, packageJsonModule]]),
			verbose,
		);

		await startServer(
			serverModules[0],
			analysisModules,
			listenerModules,
			port,
			cors,
		);
	};
}
