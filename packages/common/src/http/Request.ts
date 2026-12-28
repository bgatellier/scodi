import type { ParsedUrlQueryInput } from "node:querystring";

const BASE_HEADER: Record<"Content-Type", string> = {
	"Content-Type": "application/json",
};

/**
 * The response body is returned unvalidated: callers are responsible for
 * validating it against the schema of the API they query.
 * @throws if the response status is not 2xx
 */
export async function get(url: string): Promise<unknown> {
	const response = await fetch(url, {
		method: "GET",
		headers: BASE_HEADER,
	});

	if (!response.ok) {
		throw new Error(
			`The GET request to ${url} failed with the status ${response.status} ${response.statusText}`.trim(),
		);
	}

	return response.json();
}

/**
 * The response body is returned unvalidated: callers are responsible for
 * validating it against the schema of the API they query.
 * @throws if the response status is not 2xx
 */
export async function post(
	url: string,
	body: ParsedUrlQueryInput = {},
): Promise<unknown> {
	const stringifiedBody = JSON.stringify(body);

	const response = await fetch(url, {
		method: "POST",
		body: stringifiedBody,
		headers: BASE_HEADER,
	});

	if (!response.ok) {
		throw new Error(
			`The POST request to ${url} failed with the status ${response.status} ${response.statusText}`.trim(),
		);
	}

	return response.json();
}
