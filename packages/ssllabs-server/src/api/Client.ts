import { stringify } from "node:querystring";
import {
	formatValidationIssues,
	Request,
	type SsllabsServerConfig,
	type SsllabsServerResult,
	SsllabsServerResultSchema,
	SsllabsServerStatus,
} from "@scodi/common";
import * as v from "valibot";
import { SsllabsServerError } from "../error/SsllabsServerError.js";
import { SsllabsServerApiErrorSchema } from "./Error.js";

const API_URL = "https://api.ssllabs.com/api/v3";
const SERVICE_URL = "https://www.ssllabs.com/ssltest/analyze.html?d=";

export class Client {
	#conf: SsllabsServerConfig = { host: "" };

	public async launchAnalysis(
		conf: SsllabsServerConfig,
	): Promise<SsllabsServerResult> {
		this.#conf = conf;

		return this.#requestApi();
	}

	public getProjectUrl(): string {
		return this.#conf.host;
	}

	public getAnalyzeUrl(): string {
		return SERVICE_URL + this.getProjectUrl();
	}

	public async getResult(): Promise<SsllabsServerResult> {
		// avoid starting a new analysis instead of requesting the results
		if ("string" === typeof this.#conf.startNew) {
			delete this.#conf.startNew;
		}

		return this.#requestApi();
	}

	#generateApiUrl(path: string): string {
		// undefined options are omitted: the API treats an absent parameter
		// as "not set", while an empty one ("publish=") may not
		const query = stringify(
			Object.fromEntries(
				Object.entries({
					host: this.#conf.host,
					publish: this.#conf.publish,
					startNew: this.#conf.startNew,
					fromCache: this.#conf.fromCache,
					maxAge: this.#conf.maxAge,
					all: this.#conf.all,
					ignoreMismatch: this.#conf.ignoreMismatch,
				}).filter(([, value]) => value !== undefined),
			),
		);

		return `${API_URL}${path}?${query}`;
	}

	async #requestApi(): Promise<SsllabsServerResult> {
		const body: unknown = await Request.get(this.#generateApiUrl("/analyze"));

		const apiError = v.safeParse(SsllabsServerApiErrorSchema, body);
		if (apiError.success) {
			const errorMessage = apiError.output.errors
				.map((error) => {
					return `error in field ${error.field}: ${error.message}`;
				})
				.join("\n");

			throw new SsllabsServerError(errorMessage);
		}

		const result = v.safeParse(SsllabsServerResultSchema, body);
		if (!result.success) {
			throw new SsllabsServerError(
				`Unexpected response from the SSL Labs API: ${formatValidationIssues(result.issues)}`,
			);
		}

		if (result.output.status === SsllabsServerStatus.ERROR) {
			throw new SsllabsServerError(result.output.statusMessage);
		}

		return result.output;
	}
}
