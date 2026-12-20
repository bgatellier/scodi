import { EntitySchema } from "@mikro-orm/core";
import type { Service } from "../service/Service.js";

export class ServiceEntity {
	name!: Service["name"];

	constructor(service: Service) {
		this.name = service.name;
	}
}

/**
 * The schema declares the column types explicitly: no metadata provider is
 * needed, so the published (bundled) package does not require the TypeScript
 * sources of the entities.
 */
export const ServiceEntitySchema = new EntitySchema<ServiceEntity>({
	class: ServiceEntity,
	tableName: "service",
	properties: {
		name: { type: "string", primary: true },
	},
});
