{% set class_name = name ~ 'Module' | pascal_case %}

---
to: src/index.ts
---

import type { Log, ModuleIndex, ModuleMetadata } from "@scodi/common";
import { {{ class_name }} } from "./{{ class_name }}.js";

export const initialize: ModuleIndex["initialize"] = (
	moduleMetadata: ModuleMetadata,
	log: Log,
) => {
	return new {{ class_name }}(moduleMetadata, log);
};
