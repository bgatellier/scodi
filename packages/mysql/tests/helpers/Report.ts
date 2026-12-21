import type { GenericReport, Result } from "@scodi/common";

export function generateMockReport(): GenericReport<Result> {
	return {
		analyzedUrl: "www.website.test",
		date: new Date("2024-08-12T08:20:18.926Z"),
		grade: "B",
		normalizedGrade: 95,
		result: { score: 95 },
		resultUrl: "https://observatory.example.org/analyze?host=www.website.test",
		service: { name: "Mozilla Observatory" },
		inputs: { config: { host: "www.website.test" } },
		displayGrade: () => "B (95/100)",
		isThresholdReached: () => true,
	};
}
