import * as v from "valibot";

/**
 * Format valibot issues as a human-readable list of "path: message" entries,
 * suitable for inclusion in an error message.
 */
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
