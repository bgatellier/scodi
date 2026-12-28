import type { BaseIssue } from "valibot";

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

		Object.setPrototypeOf(this, EnvironmentError.prototype);
	}
}
