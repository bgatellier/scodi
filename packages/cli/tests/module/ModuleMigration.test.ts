import type { ModuleListenerDatabaseInterface } from "@scodi/common";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { migrateListenerDatabase } from "../../src/module/ModuleMigration.js";

const { oraMock, spinnerMock } = vi.hoisted(() => ({
	oraMock: vi.fn(),
	spinnerMock: {
		start: vi.fn(),
		succeed: vi.fn(),
		fail: vi.fn(),
	},
}));

vi.mock("ora", () => ({
	default: oraMock,
}));

function createListenerDatabaseModule(
	overrides: Partial<ModuleListenerDatabaseInterface> = {},
): ModuleListenerDatabaseInterface {
	return {
		id: "listener-database",
		name: "Listener database",
		service: { name: "Listener database service" },
		verbose: false,
		notifyAnalysisDone: vi.fn(),
		hasPendingMigrations: vi.fn().mockResolvedValue(false),
		runPendingMigrations: vi.fn().mockResolvedValue(undefined),
		...overrides,
	};
}

beforeEach(() => {
	vi.clearAllMocks();
	oraMock.mockReturnValue(spinnerMock);
});

describe("migrateListenerDatabase", () => {
	it("does nothing when no module has pending migrations", async () => {
		const firstModule = createListenerDatabaseModule();
		const secondModule = createListenerDatabaseModule();

		await migrateListenerDatabase([firstModule, secondModule]);

		expect(firstModule.hasPendingMigrations).toHaveBeenCalled();
		expect(secondModule.hasPendingMigrations).toHaveBeenCalled();
		expect(oraMock).not.toHaveBeenCalled();
		expect(firstModule.runPendingMigrations).not.toHaveBeenCalled();
		expect(secondModule.runPendingMigrations).not.toHaveBeenCalled();
	});

	it("runs the pending migrations of every module and succeeds the spinner", async () => {
		const pendingModule = createListenerDatabaseModule({
			hasPendingMigrations: vi.fn().mockResolvedValue(true),
		});
		const upToDateModule = createListenerDatabaseModule({
			hasPendingMigrations: vi.fn().mockResolvedValue(false),
		});

		await migrateListenerDatabase([pendingModule, upToDateModule]);

		expect(oraMock).toHaveBeenCalledWith(
			expect.objectContaining({ spinner: "dots" }),
		);
		expect(spinnerMock.start).toHaveBeenCalledWith(
			expect.stringContaining("Update the databases"),
		);
		// every module runs its migrations, not only the pending ones
		expect(pendingModule.runPendingMigrations).toHaveBeenCalled();
		expect(upToDateModule.runPendingMigrations).toHaveBeenCalled();
		expect(spinnerMock.succeed).toHaveBeenCalledWith(
			expect.stringContaining("completed"),
		);
		expect(spinnerMock.fail).not.toHaveBeenCalled();
	});

	it("fails the spinner with the reason and rethrows when a migration rejects with a string", async () => {
		const failingModule = createListenerDatabaseModule({
			hasPendingMigrations: vi.fn().mockResolvedValue(true),
			runPendingMigrations: vi.fn().mockRejectedValue("connection refused"),
		});

		await expect(migrateListenerDatabase([failingModule])).rejects.toBe(
			"connection refused",
		);

		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("failed"),
		);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("connection refused"),
		);
		expect(spinnerMock.succeed).not.toHaveBeenCalled();
	});

	it("fails the spinner with the error message and rethrows when a migration rejects with an Error", async () => {
		const error = new Error("timeout");
		const failingModule = createListenerDatabaseModule({
			hasPendingMigrations: vi.fn().mockResolvedValue(true),
			runPendingMigrations: vi.fn().mockRejectedValue(error),
		});

		await expect(migrateListenerDatabase([failingModule])).rejects.toBe(error);

		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("failed"),
		);
		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("timeout"),
		);
	});

	it("fails the spinner without reason and rethrows when a migration rejects with a non-Error value", async () => {
		const failingModule = createListenerDatabaseModule({
			hasPendingMigrations: vi.fn().mockResolvedValue(true),
			runPendingMigrations: vi.fn().mockRejectedValue(42),
		});

		await expect(migrateListenerDatabase([failingModule])).rejects.toBe(42);

		expect(spinnerMock.fail).toHaveBeenCalledWith(
			expect.stringContaining("failed"),
		);
		// no reason should be included for non-Error non-string values
		const failCalls = spinnerMock.fail.mock.calls;
		expect(failCalls[0][0]).not.toContain("Reason");
	});
});
