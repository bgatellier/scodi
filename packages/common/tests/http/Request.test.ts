import { afterEach, describe, expect, it, vi } from "vitest";
import { get, post } from "../../src/http/Request.js";

const jsonResponse = (
	body: unknown,
	init: { ok?: boolean; status?: number; statusText?: string } = {},
) => ({
	ok: init.ok ?? true,
	status: init.status ?? 200,
	statusText: init.statusText ?? "OK",
	json: () => Promise.resolve(body),
});

const stubFetch = (response: unknown) => {
	const fetchMock = vi.fn().mockResolvedValue(response);
	vi.stubGlobal("fetch", fetchMock);
	return fetchMock;
};

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("Request.get", () => {
	it("fetches the url with the GET method and a JSON content type, and returns the parsed body", async () => {
		const fetchMock = stubFetch(jsonResponse({ foo: "bar" }));

		const result = await get("https://api.example.test/data");

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/data", {
			method: "GET",
			headers: { "Content-Type": "application/json" },
		});
		expect(result).toStrictEqual({ foo: "bar" });
	});

	it("rejects when the fetch itself rejects (network failure)", async () => {
		const networkError = new Error("ECONNREFUSED");
		const fetchMock = vi.fn().mockRejectedValue(networkError);
		vi.stubGlobal("fetch", fetchMock);

		await expect(get("https://api.example.test/data")).rejects.toBe(
			networkError,
		);
	});

	it("throws when the response status is not 2xx", async () => {
		stubFetch(
			jsonResponse(
				{ error: "boom" },
				{ ok: false, status: 500, statusText: "Internal Server Error" },
			),
		);

		await expect(get("https://api.example.test/data")).rejects.toThrow(
			"The GET request to https://api.example.test/data failed with the status 500 Internal Server Error",
		);
	});

	it("rejects when the body is not valid JSON", async () => {
		stubFetch({
			ok: true,
			status: 200,
			statusText: "OK",
			json: () => Promise.reject(new SyntaxError("Unexpected token")),
		});

		await expect(get("https://api.example.test/data")).rejects.toThrow(
			SyntaxError,
		);
	});
});

describe("Request.post", () => {
	it("fetches the url with the POST method and the stringified body, and returns the parsed body", async () => {
		const fetchMock = stubFetch(jsonResponse({ success: true }));

		const result = await post("https://api.example.test/data", {
			a: 1,
			b: "two",
		});

		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/data", {
			method: "POST",
			body: JSON.stringify({ a: 1, b: "two" }),
			headers: { "Content-Type": "application/json" },
		});
		expect(result).toStrictEqual({ success: true });
	});

	it("sends an empty JSON object when the body is omitted", async () => {
		const fetchMock = stubFetch(jsonResponse({}));

		await post("https://api.example.test/data");

		expect(fetchMock).toHaveBeenCalledWith("https://api.example.test/data", {
			method: "POST",
			body: "{}",
			headers: { "Content-Type": "application/json" },
		});
	});

	it("rejects when the fetch itself rejects (network failure)", async () => {
		const networkError = new Error("ECONNREFUSED");
		const fetchMock = vi.fn().mockRejectedValue(networkError);
		vi.stubGlobal("fetch", fetchMock);

		await expect(post("https://api.example.test/data")).rejects.toBe(
			networkError,
		);
	});

	it("throws when the response status is not 2xx", async () => {
		stubFetch(
			jsonResponse(
				{ error: "boom" },
				{ ok: false, status: 404, statusText: "Not Found" },
			),
		);

		await expect(post("https://api.example.test/data")).rejects.toThrow(
			"The POST request to https://api.example.test/data failed with the status 404 Not Found",
		);
	});

	it("rejects when the body is not valid JSON", async () => {
		stubFetch({
			ok: true,
			status: 200,
			statusText: "OK",
			json: () => Promise.reject(new SyntaxError("Unexpected token")),
		});

		await expect(post("https://api.example.test/data")).rejects.toThrow(
			SyntaxError,
		);
	});
});
