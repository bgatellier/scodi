import { mock } from "bun:test";
import type {
	EntitySchema,
	FilterQuery,
	IMigrator,
	MigrationInfo,
	MikroORM,
	Options,
} from "@mikro-orm/core";
import type { MySqlDriver, SqlEntityManager } from "@mikro-orm/mysql";
import type { ReportEntity, Result, ServiceEntity } from "@scodi/common";

/**
 * Fake of the MikroORM instance returned by MikroORM.init(), asserted to the
 * MikroORM types so unit tests never open a database connection.
 */
export const findOneMock = mock(
	(
		_schema: EntitySchema<ServiceEntity>,
		_where: FilterQuery<ServiceEntity>,
	): Promise<ServiceEntity | null> => Promise.resolve(null),
);
export const persistMock = mock((_entity: ReportEntity<Result>): void => {});
export const flushMock = mock((): Promise<void> => Promise.resolve());
export const closeMock = mock((): Promise<void> => Promise.resolve());
export const getPendingMock = mock(
	(): Promise<MigrationInfo[]> => Promise.resolve([]),
);
export const upMock = mock((): Promise<MigrationInfo[]> => Promise.resolve([]));
export const forkMock = mock((): SqlEntityManager => fakeEm);

export const fakeEm = {
	fork: forkMock,
	findOne: findOneMock,
	persist: persistMock,
	flush: flushMock,
} as unknown as SqlEntityManager;

export const fakeMigrator = {
	getPending: getPendingMock,
	up: upMock,
} as unknown as IMigrator;

export const fakeOrm = {
	em: fakeEm,
	migrator: fakeMigrator,
	close: closeMock,
} as unknown as MikroORM<MySqlDriver>;

export const initMock = mock(
	(_options: Options<MySqlDriver>): Promise<MikroORM<MySqlDriver>> =>
		Promise.resolve(fakeOrm),
);

export function resetFakeOrm(): void {
	for (const m of [
		initMock,
		forkMock,
		findOneMock,
		persistMock,
		flushMock,
		closeMock,
		getPendingMock,
		upMock,
	]) {
		m.mockReset();
	}

	// restore the default behavior of every mock: mockReset() also drops
	// implementations, so each mock must get its default back
	initMock.mockImplementation(() => Promise.resolve(fakeOrm));
	forkMock.mockImplementation(() => fakeEm);
	findOneMock.mockImplementation(() => Promise.resolve(null));
	persistMock.mockImplementation(() => {});
	flushMock.mockImplementation(() => Promise.resolve());
	closeMock.mockImplementation(() => Promise.resolve());
	getPendingMock.mockImplementation(() => Promise.resolve([]));
	upMock.mockImplementation(() => Promise.resolve([]));
}
