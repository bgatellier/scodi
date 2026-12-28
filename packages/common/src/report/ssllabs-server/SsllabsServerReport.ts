import { BaseReport, type ReportArguments } from "../Report.js";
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

export class SsllabsServerReport extends BaseReport<SsllabsServerReadyResult> {
	readonly #grade: string;
	readonly #normalizedGrade: number;

	constructor(args: ReportArguments<SsllabsServerReadyResult>) {
		super(args);

		this.#normalizedGrade = computeEndpoints(this.result.endpoints);
		this.#grade = this.#normalizedGrade.toString();
	}

	get grade(): string {
		return this.#grade;
	}

	get normalizedGrade(): number {
		return this.#normalizedGrade;
	}
}
