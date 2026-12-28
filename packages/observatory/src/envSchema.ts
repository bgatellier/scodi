import * as v from "valibot";

/**
 * Schema of the environment variables required by the module.
 * Loaded by the CLI from lib/envSchema.js, which expects a valibot schema
 * exported as `envSchema`.
 *
 * Missing variables are reported by the CLI as "Missing environment
 * variable: <name>". The `v.message` below customises the report for
 * present-but-invalid values.
 */
export const envSchema = v.object({
	SCODI_OBSERVATORY_API_URL: v.message(
		v.pipe(v.string(), v.url()),
		"SCODI_OBSERVATORY_API_URL must be a valid URL",
	),
});
