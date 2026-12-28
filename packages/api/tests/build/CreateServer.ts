import type {
	Config,
	GenericReport,
	ModuleAnalysisInterface,
	ModuleListenerInterface,
	Result,
} from "@scodi/common";
import type { FastifyInstance } from "fastify";
import { ApiModule } from "../../src/ApiModule.js";

export async function createServer(
	analysisModules: ModuleAnalysisInterface<Config, GenericReport<Result>>[],
	listenerModules: ModuleListenerInterface[],
): Promise<FastifyInstance> {
	const apiModule = new ApiModule(
		{
			id: "api",
			type: "server",
			name: "Scodi API",
			service: {
				name: "Scodi API",
			},
		},
		"normal",
	);

	return apiModule.createServer(analysisModules, listenerModules);
}
