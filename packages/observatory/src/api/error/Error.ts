import * as v from "valibot";

/**
 * Error response of the Observatory API (HTTP 422).
 * @see {@link https://github.com/mdn/mdn-http-observatory/tree/main?tab=readme-ov-file#result}
 */
export const ScanErrorSchema = v.looseObject({
	error: v.string(),
	message: v.string(),
});
