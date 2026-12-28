import * as v from "valibot";

export function formatValidationIssues(
	issues: readonly [v.BaseIssue<unknown>, ...v.BaseIssue<unknown>[]],
): string {
	const flattened = v.flatten(issues);
	const entries: string[] = [...(flattened.root ?? [])];

	for (const [path, messages] of Object.entries(flattened.nested ?? {})) {
		if (messages !== undefined) {
			entries.push(`${path}: ${messages.join(", ")}`);
		}
	}

	return entries.join("; ");
}
