import { beforeEach, describe, expect, it, vi } from "vitest";
import { main } from "../src/index.js";

const mocks = vi.hoisted(() => ({
	cwd: vi.fn(),
	exit: vi.fn(),
	loadEnvFile: vi.fn(),
	existsSync: vi.fn(),
	start: vi.fn(),
	loggerError: vi.fn(),
}));

vi.mock("node:process", async (importOriginal) => {
	const actual = await importOriginal<typeof import("node:process")>();

	return {
		...actual,
		cwd: mocks.cwd,
		exit: mocks.exit,
		loadEnvFile: mocks.loadEnvFile,
	};
});

vi.mock("node:fs", async (importOriginal) => {
	const actual = await importOriginal<typeof import("node:fs")>();

	return {
		...actual,
		existsSync: mocks.existsSync,
	};
});

vi.mock("@scodi/common", () => ({
	logger: {
		error: mocks.loggerError,
	},
}));

vi.mock("../src/command/cli/CliCommand.js", () => ({
	start: mocks.start,
}));

beforeEach(() => {
	mocks.cwd.mockReset().mockReturnValue("/fake/cwd");
	mocks.exit.mockReset();
	mocks.loadEnvFile.mockReset();
	mocks.existsSync.mockReset();
	mocks.start.mockReset();
	mocks.loggerError.mockReset();
});

describe("main (executable entry point)", () => {
	it("loads the .env file and starts the CLI when the .env file exists", async () => {
		mocks.existsSync.mockReturnValue(true);
		mocks.start.mockResolvedValue(undefined);

		await main();

		expect(mocks.cwd).toHaveBeenCalled();
		expect(mocks.existsSync).toHaveBeenCalledWith("/fake/cwd/.env");
		expect(mocks.loadEnvFile).toHaveBeenCalledWith("/fake/cwd/.env");
		expect(mocks.start).toHaveBeenCalledWith("/fake/cwd");
		expect(mocks.exit).not.toHaveBeenCalled();
		expect(mocks.loggerError).not.toHaveBeenCalled();
	});

	it("does not load any .env file when it does not exist", async () => {
		mocks.existsSync.mockReturnValue(false);
		mocks.start.mockResolvedValue(undefined);

		await main();

		expect(mocks.existsSync).toHaveBeenCalledWith("/fake/cwd/.env");
		expect(mocks.loadEnvFile).not.toHaveBeenCalled();
		expect(mocks.start).toHaveBeenCalledWith("/fake/cwd");
		expect(mocks.exit).not.toHaveBeenCalled();
	});

	it("logs the error and exits with code 1 when the CLI fails to start", async () => {
		const error = new Error("start failed");
		mocks.existsSync.mockReturnValue(true);
		mocks.start.mockRejectedValue(error);

		await main();

		expect(mocks.loggerError).toHaveBeenCalledWith(error);
		expect(mocks.exit).toHaveBeenCalledWith(1);
	});
});
