import { BaseReport } from "../Report.js";
import type { GreenITResult } from "./GreenITResult.js";

export class GreenITReport extends BaseReport<GreenITResult> {
	get grade(): string {
		return this.result.grade;
	}

	get normalizedGrade(): number {
		return this.result.ecoIndex;
	}
}
