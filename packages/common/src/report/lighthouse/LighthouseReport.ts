import type { Result } from "lighthouse";
import { logger } from "../../index.js";
import { BaseReport, type ReportArguments } from "../Report.js";
import type { LighthouseResult } from "./LighthouseResult.js";

const compute = (
	categories: Record<string, Result.Category>,
	fractionDigits?: number,
): number => {
	const avgScore = computeCategories(categories);

	return normalize(avgScore, fractionDigits);
};

function computeCategories(
	categories: Record<string, Result.Category>,
): number {
	const categoriesName = Object.keys(categories);
	const categoriesNameWithScore = categoriesName.filter(
		(categoryName) => null !== categories[categoryName].score,
	);

	if (categoriesName.length > categoriesNameWithScore.length) {
		logger.warn(
			"Some Lighthouse categories does not have a score. Consequently, they will not be taken into account for the computation of the average score.",
		);
	}

	const sumScores = categoriesNameWithScore.reduce(
		(acc, categoryName) => acc + (categories[categoryName].score ?? 0),
		0,
	);

	return sumScores / categoriesName.length;
}

function normalize(avgScore: number, fractionDigits?: number): number {
	return Number.parseFloat((100 * avgScore).toFixed(fractionDigits));
}

export class LighthouseReport extends BaseReport<LighthouseResult> {
	readonly #grade: string;
	readonly #normalizedGrade: number;

	constructor(args: ReportArguments<LighthouseResult>) {
		super(args);

		this.#normalizedGrade = compute(this.result.categories);
		this.#grade = this.#normalizedGrade.toString();
	}

	get grade(): string {
		return this.#grade;
	}

	get normalizedGrade(): number {
		return this.#normalizedGrade;
	}
}
