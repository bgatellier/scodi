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

export abstract class BaseReport<A> implements GenericReport<A> {
	readonly #analyzedUrl: string;
	readonly #date: Date;
	readonly #result: A;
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
	}: ReportArguments<A>) {
		this.#analyzedUrl = analyzedUrl;
		this.#date = date;
		this.#result = result;
		this.#resultUrl = resultUrl;
		this.#service = service;
		this.#inputs = inputs;
	}

	get analyzedUrl(): string {
		return this.#analyzedUrl;
	}

	get date(): Date {
		return this.#date;
	}

	get result(): A {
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

	abstract get grade(): string;

	abstract get normalizedGrade(): number;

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
