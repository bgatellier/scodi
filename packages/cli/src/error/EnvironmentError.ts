import type { BaseIssue } from "valibot";

/**
 * Format a valibot issue into a user-facing message.
 *
 * Valibot reports a missing object key as an object-level issue
 * (`Invalid key: Expected "X" but received undefined`) without running the
 * entry schema. We detect these via the path item's `origin: "key"` and
 * reword them as missing environment variables. All other issues keep their
 * original message (entries can customise them with `v.message`).
 */
function formatIssueMessage(issue: BaseIssue<unknown>): string {
	const pathItem = issue.path?.[0];
	if (pathItem?.type === "object" && pathItem.origin === "key") {
		return `Missing environment variable: ${pathItem.key}`;
	}
	return issue.message;
}

export class EnvironmentError extends Error {
	constructor(issues: readonly BaseIssue<unknown>[]) {
		super(
			`Something is wrong with your environment variables:${issues
				.map((issue) => `\n- ${formatIssueMessage(issue)}`)
				.join("")}`,
		);

		// @see {@link https://github.com/Microsoft/TypeScript-wiki/blob/main/Breaking-Changes.md#extending-built-ins-like-error-array-and-map-may-no-longer-work}
		Object.setPrototypeOf(this, EnvironmentError.prototype);
	}
}
