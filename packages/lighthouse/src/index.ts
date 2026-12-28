import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { LighthouseModule } from "./LighthouseModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new LighthouseModule(moduleMetadata, log);
};
