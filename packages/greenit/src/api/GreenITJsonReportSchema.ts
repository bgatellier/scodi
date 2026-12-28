import * as v from "valibot";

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
