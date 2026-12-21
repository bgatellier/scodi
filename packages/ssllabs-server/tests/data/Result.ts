import type { SsllabsServerConfig, SsllabsServerReport } from "@scodi/common";
import { SsllabsServerGrade, SsllabsServerStatus } from "@scodi/common";

type SsllabsServerResult = SsllabsServerReport["result"];
type SsllabsServerEndpoint = SsllabsServerResult["endpoints"][number];

export function generateMockEndpoint(
	grade: SsllabsServerGrade,
): SsllabsServerEndpoint {
	return {
		ipAddress: "192.0.2.1",
		serverName: "www.website.test",
		statusMessage: "Ready",
		statusDetails: "HTTP",
		statusDetailsMessage: "HTTP_2",
		grade,
		futureGrade: null,
		hasWarnings: "false",
		progress: 100,
		duration: 1000,
		eta: 0,
		delegation: 1,
	};
}

export function generateMockResult(
	config: SsllabsServerConfig,
	status: SsllabsServerStatus = SsllabsServerStatus.READY,
	statusMessage = "Ready",
	endpoints: SsllabsServerEndpoint[] = [
		generateMockEndpoint(SsllabsServerGrade.A),
	],
): SsllabsServerResult {
	return {
		host: config.host,
		port: 443,
		protocol: "TLSv1.3",
		isPublic: true,
		status,
		statusMessage,
		startTime: "2024-08-12T08:20:18.926Z",
		testTime: "2024-08-12T08:25:18.926Z",
		engineVersion: "1.35.4",
		criteriaVersion: "2009a",
		endpoints,
	};
}
