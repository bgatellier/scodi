import type { ValidatedAnalysisInput } from "../../index.js";
import type { Service } from "../../service/Service.js";
import type { GenericReport, ReportArguments } from "../Report.js";
import type { SsllabsServerGrade } from "./enum/SsllabsServerGrade.js";
import type { SsllabsServerEndpoint } from "./model/SsllabsServerEndpoint.js";
import type { SsllabsServerReadyResult } from "./model/SsllabsServerResult.js";

const TRANSFORM_TABLE: { [key in SsllabsServerGrade]: number } = {
	"A+": 95,
	A: 90,
	"A-": 85,
	B: 72.5,
	C: 57.5,
	D: 42.5,
	E: 27.5,
	F: 10,
	T: 0,
	M: 0,
};

const transformGradeIntoPercentage = (
	grade: keyof typeof SsllabsServerGrade,
): number => {
	return TRANSFORM_TABLE[grade];
};

const computeEndpoints = (endpoints: SsllabsServerEndpoint[]): number => {
	const grades = endpoints.map((endpoint: SsllabsServerEndpoint) =>
		transformGradeIntoPercentage(endpoint.grade),
	);

	if (0 === grades.length) {
		return 0;
	}

	const sumGrades = grades.reduce(
		(previousValue: number, currentValue: number) =>
			previousValue + currentValue,
		0,
	);

	return sumGrades / grades.length;
};

export class SsllabsServerReport
	implements GenericReport<SsllabsServerReadyResult>
{
	readonly #analyzedUrl: string;
	readonly #date: Date;
	readonly #grade: string;
	readonly #normalizedGrade: number;
	readonly #result: SsllabsServerReadyResult;
	readonly #resultUrl: string | undefined;
	readonly #service: Service;
	readonly #inputs: Pick<ValidatedAnalysisInput, "config" | "threshold">;

	constructor({
		analyzedUrl,
		date,
		result,
		resultUrl,
		service,
		inputs,
	}: ReportArguments<SsllabsServerReadyResult>) {
		this.#analyzedUrl = analyzedUrl;
		this.#date = date;
		this.#result = result;
		this.#resultUrl = resultUrl;
		this.#service = service;
		this.#inputs = inputs;

		this.#normalizedGrade = computeEndpoints(this.#result.endpoints);
		this.#grade = this.#normalizedGrade.toString();
	}

	get analyzedUrl(): string {
		return this.#analyzedUrl;
	}

	get date(): Date {
		return this.#date;
	}

	get grade(): string {
		return this.#grade;
	}

	get normalizedGrade(): number {
		return this.#normalizedGrade;
	}

	get result(): SsllabsServerReadyResult {
		return this.#result;
	}

	get resultUrl(): string | undefined {
		return this.#resultUrl;
	}

	get service(): Service {
		return this.#service;
	}

	get inputs(): Pick<ValidatedAnalysisInput, "config" | "threshold"> {
		return this.#inputs;
	}

	displayGrade(): string {
		return this.normalizedGrade.toString() === this.grade
			? `${this.grade}/100`
			: `${this.grade} (${this.normalizedGrade}/100)`;
	}

	isThresholdReached(): boolean | undefined {
		return this.inputs.threshold === undefined
			? undefined
			: this.normalizedGrade >= this.inputs.threshold;
	}
}
