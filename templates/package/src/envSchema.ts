---
to: src/envSchema.ts
---

import * as v from "valibot";

/**
 * Schema of the environment variables required by the module.
 * Loaded by the CLI from lib/envSchema.js, which expects a valibot schema
 * exported as `envSchema`.
 *
 * Missing variables are reported by the CLI as "Missing environment
 * variable: <name>". Use `v.message` to customise the report for
 * present-but-invalid values.
 *
 * Delete this file if the module requires no environment variable.
 */
export const envSchema = v.object({
	// Example:
	// SCODI_MY_SERVICE_API_URL: v.message(
	// 	v.pipe(v.string(), v.url()),
	// 	"SCODI_MY_SERVICE_API_URL must be a valid URL",
	// ),
});
