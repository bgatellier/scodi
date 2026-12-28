import { spawnSync } from "node:child_process";
import type { Class } from "type-fest";
import type { Log } from "../logger/Log.js";
import { logger } from "../logger/logger.js";

/**
 * Get the browser executable path from the puppeteer dependency of the given dependency
 *
 * @see {@link https://github.com/puppeteer/puppeteer/issues/679#issuecomment-1274988821}
 */
export function getPuppeteerBrowserExecutablePath<T>(
	nodeModulesCwd: string,
	errorClass: Class<T>,
	log: Log,
): string {
	const { stdout, stderr, status, error } = spawnSync(
		process.execPath,
		["-e", "console.log(require('puppeteer').executablePath())"],
		{
			cwd: nodeModulesCwd,
			encoding: "utf-8",
		},
	);

	if (error) {
		throw new errorClass(error.message, { cause: error.cause });
	}

	// a non-zero exit status means the script itself failed
	// (e.g. the puppeteer dependency cannot be resolved from nodeModulesCwd)
	if (status !== 0) {
		throw new errorClass(
			`Unable to get the puppeteer browser executable path (exit status ${status}): ${stderr.trim()}`,
		);
	}

	const executablePath = stdout.trim();

	if (log === "verbose") {
		logger.info(`Browser path: ${executablePath}`);
	}

	return executablePath;
}
