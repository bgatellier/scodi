import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { SsllabsServerModule } from "./SsllabsServerModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new SsllabsServerModule(moduleMetadata, log);
};
