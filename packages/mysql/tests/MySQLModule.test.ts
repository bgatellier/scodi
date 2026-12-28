import type { ModuleMetadata } from "@scodi/common";
import { beforeEach, describe, expect, it } from "vitest";
import { MySQLModule } from "../src/MySQLModule.js";
import {
	closeMock,
	flushMock,
	getPendingMock,
	persistMock,
	resetFakeOrm,
	upMock,
} from "./helpers/FakeOrm.js";
import { generateMockReport } from "./helpers/Report.js";

const MODULE_METADATA: ModuleMetadata = {
	id: "mysql-test",
	type: "listener:database",
	name: "Scodi MySQL Test",
	service: {
		name: "MySQL Test",
	},
};

describe("MySQLModule", () => {
	beforeEach(() => {
		resetFakeOrm();
	});

	const createModule = (): MySQLModule =>
		new MySQLModule(MODULE_METADATA, "normal");

	it("hasPendingMigrations returns false when no migration is pending", async () => {
		const module = createModule();

		expect(await module.hasPendingMigrations()).toBe(false);
	});

	it("hasPendingMigrations returns true when migrations are pending", async () => {
		getPendingMock.mockImplementation(() =>
			Promise.resolve([{ name: "Migration20230702150637" }]),
		);
		const module = createModule();

		expect(await module.hasPendingMigrations()).toBe(true);
	});

	it("runPendingMigrations runs the pending migrations", async () => {
		await createModule().runPendingMigrations();

		expect(upMock).toHaveBeenCalledTimes(1);
	});

	it("notifyAnalysisDone saves the report", async () => {
		const report = generateMockReport();

		await createModule().notifyAnalysisDone(report);

		expect(persistMock).toHaveBeenCalledTimes(1);
		expect(persistMock.mock.calls[0][0]).toMatchObject({
			analyzedUrl: report.analyzedUrl,
		});
		expect(flushMock).toHaveBeenCalledTimes(1);
		expect(closeMock).toHaveBeenCalledTimes(1);
	});

	it("notifyAnalysisDone propagates the save error", async () => {
		flushMock.mockImplementation(() =>
			Promise.reject(new Error("DB unavailable")),
		);

		const promise = createModule().notifyAnalysisDone(generateMockReport());

		await expect(promise).rejects.toThrow("DB unavailable");
		expect(closeMock).not.toHaveBeenCalled();
	});
});
