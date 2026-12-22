import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname } from "node:path";
import {
	formatValidationIssues,
	type GreenITConfig,
	type GreenITReport,
	GreenITResultSchema,
	getPuppeteerBrowserExecutablePath,
} from "@scodi/common";
import {
	createJsonReports,
	type Options,
} from "greenit-analysis-cli/src/cli-core/analysis.js";
import { translator } from "greenit-analysis-cli/src/cli-core/translator.js";
import puppeteer from "puppeteer-core";
import * as v from "valibot";
import { GreenITError } from "../error/GreenITError.js";
import { GreenITJsonReportSchema } from "./GreenITJsonReportSchema.js";
import { parseGreenITDate } from "./parseGreenITDate.js";

const DEFAULT_OPTIONS: Options = {
	ci: true,
	device: "desktop",
	language: "en",
	max_tab: 40,
	retry: 2,
	timeout: 180000,
};

export async function requestResult(
	config: GreenITConfig,
	verbose: boolean,
): Promise<GreenITReport["result"]> {
	// Resolve the greenit-analysis-cli directory with createRequire: a path
	// relative to the current module would not point to the dependency once
	// the package is published and installed from a registry.
	const executablePath = getPuppeteerBrowserExecutablePath(
		dirname(
			createRequire(import.meta.url).resolve(
				"greenit-analysis-cli/package.json",
			),
		),
		GreenITError,
		verbose,
	);
	const options = createOptions(config);

	const browser = await puppeteer.launch({
		executablePath: executablePath,
		// https://www.howtogeek.com/devops/how-to-run-puppeteer-and-headless-chrome-in-a-docker-container/#using-puppeteer-in-docker
		args: [
			"--disable-gpu",
			"--disable-dev-shm-usage",
			"--disable-setuid-sandbox",
			"--no-sandbox",
		],
		defaultViewport: null,
	});

	// As the createJsonReports use console.* functions to display progress info and errors and do not send back these information,
	// so we need to disable the console.* functions during this operation to handle the output ourselves.
	const consoleLog = console.log;
	const consoleError = console.error;

	try {
		console.log = () => {};
		console.error = () => {};

		const reports = await createJsonReports(
			browser,
			[{ url: config.url }],
			options,
			{},
			undefined,
			translator,
		);

		const rawReport: unknown = JSON.parse(
			readFileSync(reports[0].path, { encoding: "utf-8" }),
		);

		const jsonReport = v.safeParse(GreenITJsonReportSchema, rawReport);
		if (!jsonReport.success) {
			throw new GreenITError(
				`Unexpected GreenIT report structure: ${formatValidationIssues(jsonReport.issues)}`,
			);
		}

		if (jsonReport.output.success === false) {
			throw new GreenITError(
				"Error during GreenIT analysis. Increasing the timeout can be a solution",
			);
		}

		const result = v.safeParse(GreenITResultSchema, {
			...jsonReport.output.pages[0].actions[0],
			success: jsonReport.output.success,
			nbBestPracticesToCorrect: jsonReport.output.nbBestPracticesToCorrect,
			date: jsonReport.output.date,
			pageInformations: jsonReport.output.pageInformations,
			tryNb: jsonReport.output.tryNb,
			tabId: jsonReport.output.tabId,
			index: jsonReport.output.index,
			url: jsonReport.output.url,
		});

		if (!result.success) {
			throw new GreenITError(
				`Unexpected GreenIT result: ${formatValidationIssues(result.issues)}`,
			);
		}

		// The CLI formats the report date with the analysis language
		// (toLocaleDateString/toLocaleTimeString): "09/02/2023 23:32:57" in
		// fr, "6/2/2025 6:25:48 AM" in en. new Date() misparses these strings
		// (month and day are swapped in fr, Invalid Date when the day is above
		// 12), so the date is parsed with the same language and normalized to
		// an ISO timestamp that every consumer can read unambiguously.
		const date = parseGreenITDate(result.output.date, options.language);
		if (date === null) {
			throw new GreenITError(
				`Unexpected GreenIT result: cannot parse the report date ${JSON.stringify(result.output.date)}`,
			);
		}

		return { ...result.output, date: date.toISOString() };
	} catch (error) {
		if (typeof error === "string") {
			throw new GreenITError(error);
		}

		if (error instanceof Error) {
			throw new GreenITError(error.message);
		}

		throw error;
	} finally {
		console.log = consoleLog;
		console.error = consoleError;
		await browser.close();
	}
}

function createOptions(config: GreenITConfig): Options {
	return {
		ci: DEFAULT_OPTIONS.ci,
		device: config.device ?? DEFAULT_OPTIONS.device,
		language: config.language ?? DEFAULT_OPTIONS.language,
		max_tab: DEFAULT_OPTIONS.max_tab,
		retry: config.retry ?? DEFAULT_OPTIONS.retry,
		timeout: config.timeout ?? DEFAULT_OPTIONS.timeout,
	};
}
