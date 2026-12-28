{% set class_name = name ~ 'Module' | pascal_case %}

---
to: src/{{ class_name }}.ts
---

import { type Log, logger, Module, type ModuleMetadata } from "@scodi/common";

export class {{ class_name }} extends Module {
	constructor(moduleMetadata: ModuleMetadata, log: Log) {
		super(moduleMetadata, log);

		if (log === "verbose") {
			logger.info(`${moduleMetadata.name} initialized.`);
		}
	}
}
