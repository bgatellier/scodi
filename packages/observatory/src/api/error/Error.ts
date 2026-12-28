import * as v from "valibot";

export const ScanErrorSchema = v.looseObject({
	error: v.string(),
	message: v.string(),
});
