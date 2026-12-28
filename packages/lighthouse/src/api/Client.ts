import { createRequire } from "node:module";
import { dirname } from "node:path";
import {
	getPuppeteerBrowserExecutablePath,
	type LighthouseConfig,
	type LighthouseReport,
	type Log,
} from "@scodi/common";
import lighthouse from "lighthouse";
import puppeteer from "puppeteer-core";
import { LighthouseError } from "../error/LighthouseError.js";

/**
 * @see {@link https://github.com/GoogleChrome/lighthouse/blob/main/docs/puppeteer.md#option-1-launch-chrome-with-puppeteer-and-handoff-to-lighthouse}
 */
export async function requestResult(
	conf: LighthouseConfig,
	log: Log,
): Promise<LighthouseReport["result"]> {
	const executablePath = getPuppeteerBrowserExecutablePath(
		dirname(createRequire(import.meta.url).resolve("lighthouse/package.json")),
		LighthouseError,
		log,
	);

	const browser = await puppeteer.launch({
		executablePath: executablePath,
		args: [
			"--disable-gpu",
			"--disable-dev-shm-usage",
			"--disable-setuid-sandbox",
			"--no-sandbox",
		],
		defaultViewport: null,
	});
	const page = await browser.newPage();

	try {
		const runnerResult = await lighthouse(
			conf.url,
			{ output: "json", logLevel: log === "verbose" ? "info" : undefined },
			conf.config,
			page,
		);

		if (undefined === runnerResult) {
			throw new LighthouseError(
				"The analysis ran, but Lighthouse did not return any result. Try to start your analysis again.",
			);
		}

		return { ...runnerResult.lhr };
	} catch (error) {
		if (typeof error === "string") {
			throw new LighthouseError(error);
		}

		if (error instanceof Error) {
			throw new LighthouseError(error.message);
		}

		throw error;
	} finally {
		await browser.close();
	}
}
