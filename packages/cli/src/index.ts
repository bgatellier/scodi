import { existsSync } from "node:fs";
import { cwd, exit, loadEnvFile } from "node:process";
import { logger } from "@scodi/common";
import { start } from "./command/cli/CliCommand.js";

/**
 * Entry point of the Scodi CLI.
 * Loads the `.env` file from the current working directory if it exists,
 * then starts the CLI. Exits with code 1 if the CLI fails to start.
 */
export async function main(): Promise<void> {
	const CWD = cwd();
	const envFilePath = `${CWD}/.env`;
	if (existsSync(envFilePath)) {
		loadEnvFile(envFilePath);
	}

	try {
		await start(CWD);
	} catch (error) {
		logger.error(error);

		exit(1);
	}
}
