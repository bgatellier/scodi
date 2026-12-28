/**
 * Parse a locale-formatted date string into a Date.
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

	const components = value.match(/\d+/g)?.map(Number) ?? [];
	if (components.length !== 6) {
		return null;
	}

	const [d1, d2, d3, hour, minute, second] = components;
	const dayPeriod = /\b(AM|PM)\b/i.exec(value)?.[1]?.toUpperCase();

	const hours = dayPeriod ? (hour % 12) + (dayPeriod === "PM" ? 12 : 0) : hour;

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
			return null;
		}
	}

	return null;
}
