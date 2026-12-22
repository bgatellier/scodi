import { env } from "node:process";
import {
	formatValidationIssues,
	type ObservatoryConfig,
	type ObservatoryReport,
	ObservatoryScanSchema,
	Request,
} from "@scodi/common";
import * as v from "valibot";
import { ObservatoryError } from "../error/ObservatoryError.js";
import { ScanErrorSchema } from "./error/Error.js";

export class Client {
	readonly #apiUrl: string;

	constructor() {
		this.#apiUrl = env.SCODI_OBSERVATORY_API_URL ?? "";
	}

	async requestResult(
		config: ObservatoryConfig,
	): Promise<ObservatoryReport["result"]> {
		const body: unknown = await Request.post(
			`${this.#apiUrl}scan?host=${config.host}`,
		);

		// Observatory API is unconventional, and does not take advantage of http verbs :/
		const scanError = v.safeParse(ScanErrorSchema, body);
		if (scanError.success) {
			throw new ObservatoryError(scanError.output.error, {
				cause: scanError.output.message,
			});
		}

		const scan = v.safeParse(ObservatoryScanSchema, body);
		if (!scan.success) {
			throw new ObservatoryError(
				`Unexpected response from the Observatory API: ${formatValidationIssues(scan.issues)}`,
			);
		}

		return scan.output;
	}
}
