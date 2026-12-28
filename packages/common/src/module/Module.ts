import type { Log } from "../logger/Log.js";
import type { ModuleMetadata } from "./ModuleMetadata.js";

export abstract class Module {
	readonly id: ModuleMetadata["id"];
	readonly name: ModuleMetadata["name"];
	readonly service: ModuleMetadata["service"];
	readonly log: Log;

	constructor(moduleMetadata: ModuleMetadata, log: Log) {
		this.id = moduleMetadata.id;
		this.name = moduleMetadata.name;
		this.service = moduleMetadata.service;
		this.log = log;
	}
}
