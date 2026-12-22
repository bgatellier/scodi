import * as v from "valibot";

/**
 * Structure of the JSON report file written by greenit-analysis-cli, as far
 * as Scodi needs to read it without crashing.
 *
 * A failed analysis (success: false) may not hold any page: the client
 * reports the failure before reading pages. A successful analysis must hold
 * at least one page with at least one action, as the client reads
 * pages[0].actions[0]. The field contents are validated separately against
 * GreenITResultSchema once the result is built. Unknown fields are
 * preserved.
 *
 * A variant (rather than a union) is used so that a validation failure
 * reports the issues of the matching success shape instead of an opaque
 * "Expected Object but received Object" message.
 */
export const GreenITJsonReportSchema = v.variant("success", [
	v.looseObject({
		success: v.literal(false),
	}),
	v.looseObject({
		success: v.literal(true),
		pages: v.pipe(
			v.array(
				v.looseObject({
					actions: v.pipe(v.array(v.looseObject({})), v.minLength(1)),
				}),
			),
			v.minLength(1),
		),
	}),
]);
