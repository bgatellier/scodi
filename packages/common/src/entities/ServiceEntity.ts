import { EntitySchema } from "@mikro-orm/core";
import type { Service } from "../service/Service.js";

export class ServiceEntity {
	name!: Service["name"];

	constructor(service: Service) {
		this.name = service.name;
	}
}

export const ServiceEntitySchema = new EntitySchema<ServiceEntity>({
	class: ServiceEntity,
	tableName: "service",
	properties: {
		name: { type: "string", primary: true },
	},
});
