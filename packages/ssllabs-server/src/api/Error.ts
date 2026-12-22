import * as v from "valibot";

/**
 * @see [Documentation]{@link https://github.com/ssllabs/ssllabs-scan/blob/master/ssllabs-api-docs-v3.md#error-reporting}
 */
export const SsllabsServerApiErrorSchema = v.looseObject({
	errors: v.array(
		v.looseObject({
			field: v.string(),
			message: v.string(),
		}),
	),
});
