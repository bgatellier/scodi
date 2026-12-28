import {
	type Config,
	type GenericReport,
	InputError,
	isModuleListenerDatabase,
	type ModuleAnalysisInterface,
	type ModuleListenerDatabaseInterface,
	type ModuleListenerInterface,
	type ModuleMetadata,
	type ParsedAnalysisInput,
	type Result,
	validateAnalysisInput,
} from "@scodi/common";
import type { CAC, Command } from "cac";
import { InvalidArgumentError } from "../../error/InvalidArgumentError.js";
import { checkEnv, initializeModules } from "../../module/ModuleLoader.js";
import { migrateListenerDatabase } from "../../module/ModuleMigration.js";
import {
	notifyListenerModules,
	startAnalysis,
} from "../../module/ModuleOrchestrator.js";
import type { PackageJsonModule } from "../../module/PackageJson.js";
import { addOption, createVerboseOption } from "../CommonOption.js";
import {
	createConfigOption,
	createExceptListenersOption,
	createOnlyListenersOption,
	createThresholdOption,
	parseConfigOption,
	parseListenersOption,
	parseThresholdOption,
	type RawAnalysisOptions,
} from "./AnalysisOption.js";

type AnalysisSubcommandCallback = <C extends Config>(
	verbose: boolean,
	config: C,
	threshold: number | undefined,
	listenerModulesMetadataMap: Map<string, PackageJsonModule>,
) => Promise<void>;

/**
 * Transform the raw options parsed by cac into the input expected by
 * validateAnalysisInput(). The option values are parsed here because
 * cac does not support custom value parsers.
 * Undefined values are kept as-is so that the validation reports them.
 */
function prepareOptionsForValidation(
	options: RawAnalysisOptions,
): ParsedAnalysisInput {
	return {
		config:
			options.config === undefined
				? undefined
				: parseConfigOption(options.config),
		threshold:
			options.threshold === undefined
				? undefined
				: parseThresholdOption(options.threshold),
		except_listeners:
			options.exceptListeners === undefined
				? undefined
				: parseListenersOption(options.exceptListeners),
		only_listeners:
			options.onlyListeners === undefined
				? undefined
				: parseListenersOption(options.onlyListeners),
		verbose: options.verbose === true,
	} as ParsedAnalysisInput;
}

/**
 * Create a command dedicated to the given analysis module
 */
export const createAnalysisSubcommand = <C extends Config>(
	cli: CAC,
	moduleMetadata: ModuleMetadata,
	listenerModulesMetadataMap: Map<string, PackageJsonModule>,
	callback: AnalysisSubcommandCallback,
): Command => {
	const subcommand = cli.command(
		moduleMetadata.id,
		`Analyzes a URL with ${moduleMetadata.service.name}`,
	);

	addOption(subcommand, createVerboseOption());
	addOption(subcommand, createConfigOption());
	addOption(subcommand, createThresholdOption());
	addOption(subcommand, createExceptListenersOption());
	addOption(subcommand, createOnlyListenersOption());

	subcommand.action(async (options: RawAnalysisOptions) => {
		const listenerModulesIds: string[] = [];
		listenerModulesMetadataMap.forEach((metadata, _key) => {
			listenerModulesIds.push(metadata.scodi.id);
		});

		try {
			const unvalidatedInputs = prepareOptionsForValidation(options);
			const { config, threshold, except_listeners, only_listeners, verbose } =
				validateAnalysisInput(unvalidatedInputs, listenerModulesIds);

			// reduce the listener modules that will be triggered at the end of the analysis
			// if the --except-listeners or --only-listeners options are used.
			// the options are mutually exclusive (see the validation above), that why there is an if/else.
			if (except_listeners !== undefined) {
				listenerModulesMetadataMap.forEach((metadata, modulePath, m) => {
					if (except_listeners.includes(metadata.scodi.id)) {
						m.delete(modulePath);
					}
				});
			} else if (only_listeners !== undefined) {
				listenerModulesMetadataMap.forEach((metadata, modulePath, m) => {
					if (!only_listeners.includes(metadata.scodi.id)) {
						m.delete(modulePath);
					}
				});
			}

			await callback(
				verbose,
				config as C,
				threshold,
				listenerModulesMetadataMap,
			);
		} catch (error) {
			const e =
				error instanceof InputError
					? new InvalidArgumentError(error.cause[0].message ?? error.message)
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
export function createAnalysisSubcommandCallback(
	packageJsonModule: PackageJsonModule,
	modulePath: string,
): AnalysisSubcommandCallback {
	return async <C extends Config>(
		verbose: boolean,
		config: C,
		threshold: number | undefined,
		listenerModulesMetadataMap: Map<string, PackageJsonModule>,
	) => {
		await checkEnv([modulePath, ...listenerModulesMetadataMap.keys()]);

		// initialize the modules
		const analysisModules = await initializeModules<
			ModuleAnalysisInterface<Config, GenericReport<Result>>
		>(new Map([[modulePath, packageJsonModule]]), verbose);
		const listenerModules = await initializeModules<ModuleListenerInterface>(
			listenerModulesMetadataMap,
			verbose,
		);

		// run database migrations for listener database modules
		const listenerDatabaseModules = listenerModules.filter(
			(listenerModule): listenerModule is ModuleListenerDatabaseInterface =>
				isModuleListenerDatabase(listenerModule),
		);
		if (listenerDatabaseModules.length > 0) {
			await migrateListenerDatabase(listenerDatabaseModules);
		}

		const report = await startAnalysis(analysisModules[0], config, threshold);

		// notify the listener modules
		await notifyListenerModules(listenerModules, report);
	};
}
