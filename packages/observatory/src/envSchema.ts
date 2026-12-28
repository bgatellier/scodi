import * as v from "valibot";

export const envSchema = v.object({
	SCODI_OBSERVATORY_API_URL: v.message(
		v.pipe(v.string(), v.url()),
		"SCODI_OBSERVATORY_API_URL must be a valid URL",
	),
});
