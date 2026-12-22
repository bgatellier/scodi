import * as v from "valibot";
import { SsllabsServerGrade } from "../enum/SsllabsServerGrade.js";

/**
 * Entries shared by every endpoint shape. All fields are optional: the SSL
 * Labs API returns partial endpoints while an assessment is in progress
 * (e.g. no grade yet), and omits fields that do not apply.
 *
 * @see [Documentation]{@link https://github.com/ssllabs/ssllabs-scan/blob/master/ssllabs-api-docs-v3.md#endpoint}
 */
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
	/**
	 * this field contains an EndpointDetails object.
	 * It's not present by default, but can be enabled by using the "all" parameter to the analyze API call.
	 * @see [Documentation]{@link https://github.com/ssllabs/ssllabs-scan/blob/master/ssllabs-api-docs-v3.md#endpointdetails }
	 */
	details: v.optional(v.unknown()),
};

/**
 * Endpoint as returned while the assessment is still running: every field is
 * optional.
 */
export const SsllabsServerPartialEndpointSchema =
	v.looseObject(ENDPOINT_ENTRIES);

/**
 * Endpoint of a READY assessment: the grade is guaranteed to be present, as
 * the report computation reads it.
 */
export const SsllabsServerEndpointSchema = v.looseObject({
	...ENDPOINT_ENTRIES,
	grade: v.enum_(SsllabsServerGrade),
});

export type SsllabsServerEndpoint = v.InferOutput<
	typeof SsllabsServerEndpointSchema
>;
