import * as v from "valibot";
import { SsllabsServerStatus } from "../enum/SsllabsServerStatus.js";
import {
	SsllabsServerEndpointSchema,
	SsllabsServerPartialEndpointSchema,
} from "./SsllabsServerEndpoint.js";

/**
 * Entries shared by every host response shape. All fields are optional: the
 * SSL Labs API omits fields that do not apply to the current status (e.g. no
 * endpoints on ERROR, no statusMessage on READY, no startTime on a
 * blacklisted host).
 *
 * @see [Documentation]{@link https://github.com/ssllabs/ssllabs-scan/blob/master/ssllabs-api-docs-v3.md#host}
 */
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

/**
 * Host response with an ERROR status. The client reads statusMessage to
 * report the failure, so it is required.
 */
export const SsllabsServerErrorResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.literal(SsllabsServerStatus.ERROR),
	statusMessage: v.string(),
});

/**
 * Host response with a READY status. The module reads startTime and the
 * report reads the endpoints grades, so they are required.
 */
export const SsllabsServerReadyResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.literal(SsllabsServerStatus.READY),
	startTime: v.number(),
	endpoints: v.array(SsllabsServerEndpointSchema),
});

/**
 * Host response while the assessment is still running (DNS or IN_PROGRESS).
 * The module only reads the status to decide whether to poll again, so no
 * other field is required. Endpoints, when present, are partial.
 */
export const SsllabsServerPendingResultSchema = v.looseObject({
	...HOST_ENTRIES,
	status: v.picklist([
		SsllabsServerStatus.DNS,
		SsllabsServerStatus.IN_PROGRESS,
	]),
	endpoints: v.optional(v.array(SsllabsServerPartialEndpointSchema)),
});

/**
 * Validate a raw SSL Labs API response body, discriminated on the status.
 * A variant (rather than a union) is used so that a validation failure
 * reports the issues of the matching status shape instead of an opaque
 * "Expected Object but received Object" message.
 * Unknown fields are preserved so additive API changes keep flowing through.
 */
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
