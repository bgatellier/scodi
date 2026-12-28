import * as v from "valibot";
import { SsllabsServerGrade } from "../enum/SsllabsServerGrade.js";

const ENDPOINT_ENTRIES = {
	ipAddress: v.optional(v.string()),
	serverName: v.optional(v.string()),
	statusMessage: v.optional(v.string()),
	statusDetails: v.optional(v.string()),
	statusDetailsMessage: v.optional(v.string()),
	grade: v.optional(v.enum_(SsllabsServerGrade)),
	gradeTrustIgnored: v.optional(v.enum_(SsllabsServerGrade)),
	futureGrade: v.optional(v.nullable(v.string())),
	hasWarnings: v.optional(v.boolean()),
	isExceptional: v.optional(v.boolean()),
	progress: v.optional(v.number()),
	duration: v.optional(v.number()),
	eta: v.optional(v.number()),
	delegation: v.optional(v.number()),
	details: v.optional(v.unknown()),
};

export const SsllabsServerPartialEndpointSchema =
	v.looseObject(ENDPOINT_ENTRIES);

export const SsllabsServerEndpointSchema = v.looseObject({
	...ENDPOINT_ENTRIES,
	grade: v.enum_(SsllabsServerGrade),
});

export type SsllabsServerEndpoint = v.InferOutput<
	typeof SsllabsServerEndpointSchema
>;
