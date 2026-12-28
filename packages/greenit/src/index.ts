import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { GreenITModule } from "./GreenITModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new GreenITModule(moduleMetadata, log);
};
