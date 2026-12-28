import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { ObservatoryModule } from "./ObservatoryModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new ObservatoryModule(moduleMetadata, log);
};
