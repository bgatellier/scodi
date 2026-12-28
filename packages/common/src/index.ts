import { get, post } from "./http/Request.js";

import { wait } from "./utils/wait.js";

const Helper = {
	wait,
};

const Request = {
	get: get,
	post: post,
};

export { ReportEntity, ReportEntitySchema } from "./entities/ReportEntity.js";
export {
	ServiceEntity,
	ServiceEntitySchema,
} from "./entities/ServiceEntity.js";
export { InputError } from "./error/InputError.js";
export type {
	ParsedAnalysisInput,
	ValidatedAnalysisInput,
} from "./input/AnalysisInput.js";
export type { ParsedServerInput } from "./input/ServerInput.js";
export type { Log } from "./logger/Log.js";
export { logger } from "./logger/logger.js";
export {
	isModuleAnalysis,
	type ModuleAnalysisInterface,
} from "./module/analysis/ModuleAnalysisInterface.js";
export type { Config } from "./module/config/Config.js";
export type { GreenITConfig } from "./module/config/greenit/GreeenITConfig.js";
export type { LighthouseConfig } from "./module/config/lighthouse/LighthouseConfig.js";
export type { ObservatoryConfig } from "./module/config/observatory/ObservatoryConfig.js";
export type { SsllabsServerConfig } from "./module/config/ssllabs-server/SsllabsServerConfig.js";
export { createDatabaseConfig } from "./module/listener/ModuleListenerDatabaseConfig.js";
export {
	isModuleListenerDatabase,
	type ModuleListenerDatabaseInterface,
} from "./module/listener/ModuleListenerDatabaseInterface.js";
export {
	isModuleListener,
	type ModuleListenerInterface,
} from "./module/listener/ModuleListenerInterface.js";
export { Module } from "./module/Module.js";
export type { ModuleIndex } from "./module/ModuleIndex.js";
export type { ModuleMetadata } from "./module/ModuleMetadata.js";
export {
	isModuleServer,
	type ModuleServerInterface,
} from "./module/server/ModuleServerInterface.js";
export { GreenITReport } from "./report/greenit/GreenITReport.js";
export {
	type GreenITResult,
	GreenITResultSchema,
} from "./report/greenit/GreenITResult.js";
export { LighthouseReport } from "./report/lighthouse/LighthouseReport.js";
export {
	type ObservatoryScanGrade,
	ObservatoryScanGradeSchema,
} from "./report/observatory/enum/ObservatoryScanGrade.js";
export {
	type ObservatoryScan,
	ObservatoryScanSchema,
} from "./report/observatory/model/ObservatoryScan.js";
export { ObservatoryReport } from "./report/observatory/ObservatoryReport.js";
export type { GenericReport } from "./report/Report.js";
export type { Result } from "./report/Result.js";
export { SsllabsServerGrade } from "./report/ssllabs-server/enum/SsllabsServerGrade.js";
export { SsllabsServerStatus } from "./report/ssllabs-server/enum/SsllabsServerStatus.js";
export {
	type SsllabsServerEndpoint,
	SsllabsServerEndpointSchema,
	SsllabsServerPartialEndpointSchema,
} from "./report/ssllabs-server/model/SsllabsServerEndpoint.js";
export {
	type SsllabsServerErrorResult,
	SsllabsServerErrorResultSchema,
	type SsllabsServerPendingResult,
	SsllabsServerPendingResultSchema,
	type SsllabsServerReadyResult,
	SsllabsServerReadyResultSchema,
	type SsllabsServerResult,
	SsllabsServerResultSchema,
} from "./report/ssllabs-server/model/SsllabsServerResult.js";
export { SsllabsServerReport } from "./report/ssllabs-server/SsllabsServerReport.js";
export { getPuppeteerBrowserExecutablePath } from "./utils/puppeteer.js";
export { formatValidationIssues } from "./validation/formatValidationIssues.js";
export {
	getAnalysisValidationSchema,
	validateAnalysisInput,
} from "./validation/input/analysis/AnalysisInputValidation.js";
export { validateServerInput } from "./validation/input/server/ServerInputValidation.js";
export { Helper, Request };
