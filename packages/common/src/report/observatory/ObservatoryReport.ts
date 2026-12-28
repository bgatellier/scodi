import { BaseReport } from "../Report.js";
import type { ObservatoryResult } from "./ObservatoryResult.js";

export class ObservatoryReport extends BaseReport<ObservatoryResult> {
	get grade(): string {
		return this.result.grade;
	}

	get normalizedGrade(): number {
		return this.result.score;
	}
}
