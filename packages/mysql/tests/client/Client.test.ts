import {
	ReportEntity,
	ServiceEntity,
	ServiceEntitySchema,
} from "@scodi/common";
import { beforeEach, describe, expect, it } from "vitest";
import { MySQLClient } from "../../src/client/Client.js";
import {
	closeMock,
	fakeMigrator,
	findOneMock,
	flushMock,
	forkMock,
	initMock,
	persistMock,
	resetFakeOrm,
} from "../helpers/FakeOrm.js";
import { generateMockReport } from "../helpers/Report.js";
import { DATABASE_URL } from "../helpers/setup.js";

describe("MySQLClient", () => {
	beforeEach(() => {
		resetFakeOrm();
	});

	it("getMigrator returns the ORM migrator", async () => {
		const client = new MySQLClient("normal");

		const migrator = await client.getMigrator();

		expect(migrator).toBe(fakeMigrator);
	});

	it("getMigrator reuses the ORM across calls", async () => {
		const client = new MySQLClient("normal");

		await client.getMigrator();
		await client.getMigrator();

		expect(initMock).toHaveBeenCalledTimes(1);
	});

	it("getMigrator initializes the ORM with the database config", async () => {
		const client = new MySQLClient("verbose");

		await client.getMigrator();

		expect(initMock).toHaveBeenCalledTimes(1);
		const options = initMock.mock.calls[0][0];
		expect(options.verbose).toBe(true);
		expect(options.dbName).toBe("scodi");
		expect(options.clientUrl).toBe(DATABASE_URL);
	});

	it("save persists the report and closes the connection", async () => {
		const report = generateMockReport();
		const client = new MySQLClient("normal");

		await client.save(report);

		expect(findOneMock).toHaveBeenCalledTimes(1);
		expect(findOneMock).toHaveBeenCalledWith(ServiceEntitySchema, {
			name: report.service.name,
		});
		expect(persistMock).toHaveBeenCalledTimes(1);
		const persisted = persistMock.mock.calls[0][0];
		expect(persisted).toBeInstanceOf(ReportEntity);
		expect(persisted.analyzedUrl).toBe(report.analyzedUrl);
		expect(persisted.date).toEqual(report.date);
		expect(persisted.grade).toBe(report.grade);
		expect(persisted.normalizedGrade).toBe(report.normalizedGrade);
		expect(persisted.result).toBe(report.result);
		expect(persisted.resultUrl).toBe(report.resultUrl);
		expect(persisted.service.name).toBe(report.service.name);
		expect(flushMock).toHaveBeenCalledTimes(1);
		expect(closeMock).toHaveBeenCalledTimes(1);
	});

	it("save reuses an existing service entity", async () => {
		const existingService = new ServiceEntity({ name: "Mozilla Observatory" });
		findOneMock.mockImplementation(() => Promise.resolve(existingService));
		const client = new MySQLClient("normal");

		await client.save(generateMockReport());

		const persisted = persistMock.mock.calls[0][0];
		expect(persisted.service).toBe(existingService);
	});

	it("save opens a fresh ORM and entity manager after each close", async () => {
		const client = new MySQLClient("normal");

		await client.save(generateMockReport());
		await client.save(generateMockReport());

		expect(initMock).toHaveBeenCalledTimes(2);
		expect(forkMock).toHaveBeenCalledTimes(2);
		expect(persistMock).toHaveBeenCalledTimes(2);
		expect(flushMock).toHaveBeenCalledTimes(2);
		expect(closeMock).toHaveBeenCalledTimes(2);
	});
});
