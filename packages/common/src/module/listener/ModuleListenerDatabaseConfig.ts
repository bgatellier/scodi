import type {
	EntityManager,
	EntityManagerType,
	IDatabaseDriver,
	Options,
} from "@mikro-orm/core";
import { ReportEntitySchema } from "../../entities/ReportEntity.js";
import { ServiceEntitySchema } from "../../entities/ServiceEntity.js";

const DB_NAME = "scodi";

export function createDatabaseConfig<
	D extends IDatabaseDriver,
	EM extends D[typeof EntityManagerType] & EntityManager<D>,
>(options: Partial<Options<D, EM>>): Partial<Options<D, EM>> {
	options.dbName = DB_NAME;
	// EntitySchema declares the column types explicitly: no metadata provider
	// is needed, so the published (bundled) package works without the
	// TypeScript sources of the entities.
	options.entities = [ReportEntitySchema, ServiceEntitySchema];

	if (options.migrations) {
		options.migrations.snapshot = false;
	}

	return options;
}
