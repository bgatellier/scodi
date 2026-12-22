/**
 * Parse the date string of a greenit-analysis-cli report.
 *
 * The CLI writes the date with `toLocaleDateString(language)` and
 * `toLocaleTimeString(language)` (see its analysis.js), so the format
 * depends on the analysis language: "09/02/2023 23:32:57" in fr,
 * "6/2/2025 6:25:48 AM" in en. new Date() cannot parse these strings
 * reliably: it reads fr dates as MM/DD/YYYY (swapping month and day) and
 * returns an Invalid Date when the day is above 12.
 *
 * Candidate dates are built from the numbers of the string, then verified
 * by reformatting them with the same language: only the correct
 * interpretation round-trips to the exact original string.
 *
 * Returns null when the string cannot be parsed.
 */
export function parseGreenITDate(
	value: unknown,
	language: string,
): Date | null {
	if (typeof value !== "string") {
		return null;
	}

	// 3 date components, then the time as hour, minute and second
	const components = value.match(/\d+/g)?.map(Number) ?? [];
	if (components.length !== 6) {
		return null;
	}

	const [d1, d2, d3, hour, minute, second] = components;
	const dayPeriod = /\b(AM|PM)\b/i.exec(value)?.[1]?.toUpperCase();

	// 12-hour clock: 12 AM is midnight, 12 PM is noon
	const hours = dayPeriod ? (hour % 12) + (dayPeriod === "PM" ? 12 : 0) : hour;

	// The order of the date components depends on the language (DD/MM/YYYY
	// in fr, M/D/YYYY in en, YYYY/MM/DD in ja...): try every assignment.
	// Overflowing values (e.g. a month of 25) roll over to another date,
	// which the round-trip check below rejects.
	const dateComponents = [
		[d1, d2, d3],
		[d1, d3, d2],
		[d2, d1, d3],
		[d2, d3, d1],
		[d3, d1, d2],
		[d3, d2, d1],
	];

	for (const [year, month, day] of dateComponents) {
		const candidate = new Date(year, month - 1, day, hours, minute, second);

		if (Number.isNaN(candidate.getTime())) {
			continue;
		}

		try {
			const reformatted = `${candidate.toLocaleDateString(language)} ${candidate.toLocaleTimeString(language)}`;
			if (reformatted === value) {
				return candidate;
			}
		} catch {
			// an invalid language tag cannot verify any candidate
			return null;
		}
	}

	return null;
}
