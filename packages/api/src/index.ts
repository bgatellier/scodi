import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { ApiModule } from "./ApiModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new ApiModule(moduleMetadata, log);
};
