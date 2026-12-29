import type { FastifyCorsOptions } from "@fastify/cors";
import type { FastifyInstance } from "fastify";
import type {
	Config,
	GenericReport,
	Module,
	ModuleListenerInterface,
	Result,
} from "../../index.js";
import type { ModuleAnalysisInterface } from "../analysis/ModuleAnalysisInterface.js";

/**
 * Define a server package.
 */
export interface ModuleServerInterface extends Module {
	createServer: (
		analysisModules: ModuleAnalysisInterface<Config, GenericReport<Result>>[],
		listenerModules: ModuleListenerInterface[],
		cors?: FastifyCorsOptions,
	) => Promise<FastifyInstance>;
}

/**
 * Checks if a package is a server one.
 * @see {@link https://www.typescriptlang.org/docs/handbook/2/narrowing.html#using-type-predicates | User-Defined Type Guards}
 */
export function isModuleServer(
	module: Module,
): module is ModuleServerInterface {
	return "createServer" in module && typeof module.createServer === "function";
}
