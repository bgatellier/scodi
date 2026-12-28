import * as v from "valibot";

export const SsllabsServerApiErrorSchema = v.looseObject({
	errors: v.array(
		v.looseObject({
			field: v.string(),
			message: v.string(),
		}),
	),
});
