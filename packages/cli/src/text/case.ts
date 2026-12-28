export function snakeCaseToCamelCase(s: string): string {
	return s
		.toLowerCase()
		.replaceAll(/[-_][a-z]/g, (group) => group.slice(-1).toUpperCase());
}
