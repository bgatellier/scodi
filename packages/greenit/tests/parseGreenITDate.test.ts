import { describe, expect, it } from "vitest";
import { parseGreenITDate } from "../src/api/parseGreenITDate.js";

describe("parseGreenITDate", () => {
	it("parses a fr date (DD/MM/YYYY, 24h time)", () => {
		// 09/02/2023 in fr is the 9th of February, not September 2nd as
		// new Date("09/02/2023 23:32:57") would read it
		expect(parseGreenITDate("09/02/2023 23:32:57", "fr")?.getTime()).toBe(
			new Date(2023, 1, 9, 23, 32, 57).getTime(),
		);
	});

	it("parses a fr date with a day above 12, which new Date() cannot parse", () => {
		expect(parseGreenITDate("25/12/2025 18:30:00", "fr")?.getTime()).toBe(
			new Date(2025, 11, 25, 18, 30, 0).getTime(),
		);
	});

	it("parses an en date (M/D/YYYY, 12h time)", () => {
		expect(parseGreenITDate("6/2/2025 6:25:48 AM", "en")?.getTime()).toBe(
			new Date(2025, 5, 2, 6, 25, 48).getTime(),
		);
	});

	it("parses an en PM time", () => {
		expect(parseGreenITDate("12/25/2025 6:30:00 PM", "en")?.getTime()).toBe(
			new Date(2025, 11, 25, 18, 30, 0).getTime(),
		);
	});

	it("parses an en 12 AM time as midnight", () => {
		expect(parseGreenITDate("6/2/2025 12:25:48 AM", "en")?.getTime()).toBe(
			new Date(2025, 5, 2, 0, 25, 48).getTime(),
		);
	});

	it("returns null when the date does not match the language format", () => {
		// a fr-formatted date cannot be verified against the en format:
		// padding and 24h time do not round-trip
		expect(parseGreenITDate("09/02/2023 23:32:57", "en")).toBeNull();
	});

	it("returns null for an unparseable string", () => {
		expect(parseGreenITDate("not a date", "en")).toBeNull();
		expect(parseGreenITDate("09/02/2023", "fr")).toBeNull();
	});

	it("returns null for a non-string value", () => {
		expect(parseGreenITDate(undefined, "en")).toBeNull();
		expect(parseGreenITDate(42, "en")).toBeNull();
		expect(parseGreenITDate(null, "fr")).toBeNull();
	});
});
