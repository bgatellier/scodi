import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { MySQLModule } from "./MySQLModule.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new MySQLModule(moduleMetadata, log);
};
