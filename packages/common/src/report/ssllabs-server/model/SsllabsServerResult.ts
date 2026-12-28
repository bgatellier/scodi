import * as v from "valibot";
import { SsllabsServerStatus } from "../enum/SsllabsServerStatus.js";
import {
	SsllabsServerEndpointSchema,
	SsllabsServerPartialEndpointSchema,
} from "./SsllabsServerEndpoint.js";

const HOST_ENTRIES = {
	host: v.optional(v.string()),
	port: v.optional(v.number()),
	protocol: v.optional(v.string()),
	isPublic: v.optional(v.boolean()),
	statusMessage: v.optional(v.string()),
	startTime: v.optional(v.number()),
	testTime: v.optional(v.number()),
	engineVersion: v.optional(v.string()),
	criteriaVersion: v.optional(v.string()),
	cacheExpiryTime: v.optional(v.number()),
};

export const SsllabsServerErrorResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.literal(SsllabsServerStatus.ERROR),
	statusMessage: v.string(),
});

export const SsllabsServerReadyResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.literal(SsllabsServerStatus.READY),
	startTime: v.number(),
	endpoints: v.array(SsllabsServerEndpointSchema),
});

export const SsllabsServerPendingResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.picklist([
		SsllabsServerStatus.DNS,
		SsllabsServerStatus.IN_PROGRESS,
	]),
	endpoints: v.optional(v.array(SsllabsServerPartialEndpointSchema)),
});

export const SsllabsServerResultSchema = v.variant("status", [
	SsllabsServerErrorResultSchema,
	SsllabsServerReadyResultSchema,
	SsllabsServerPendingResultSchema,
]);

export type SsllabsServerErrorResult = v.InferOutput<
	typeof SsllabsServerErrorResultSchema
>;
export type SsllabsServerReadyResult = v.InferOutput<
	typeof SsllabsServerReadyResultSchema
>;
export type SsllabsServerPendingResult = v.InferOutput<
	typeof SsllabsServerPendingResultSchema
>;
export type SsllabsServerResult = v.InferOutput<
	typeof SsllabsServerResultSchema
>;
