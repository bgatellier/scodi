import type { ValidatedAnalysisInput } from "../index.js";
import type { Service } from "../service/Service.js";

interface ReportBase {
	analyzedUrl: string;
	date: Date;
	resultUrl?: string;
	service: Service;
	inputs: Pick<ValidatedAnalysisInput, "config" | "threshold">;
}

interface ValueHolder<A> {
	result: A;
}

export default interface Report extends ReportBase {
	get grade(): string;
	get normalizedGrade(): number;
	displayGrade(): string;
	isThresholdReached(): boolean | undefined;
}

export interface ReportArguments<A> extends ReportBase, ValueHolder<A> {}

export interface GenericReport<A> extends Report, ValueHolder<A> {}
