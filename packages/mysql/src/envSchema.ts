import * as v from "valibot";

export const envSchema = v.object({
	SCODI_MYSQL_DATABASE_URL: v.message(
		v.pipe(v.string(), v.url()),
		"SCODI_MYSQL_DATABASE_URL must be a valid URL",
	),
});
