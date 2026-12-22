import type {
	SsllabsServerConfig,
	SsllabsServerEndpoint,
	SsllabsServerErrorResult,
	SsllabsServerPendingResult,
	SsllabsServerReadyResult,
} from "@scodi/common";
import { SsllabsServerGrade, SsllabsServerStatus } from "@scodi/common";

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
		hasWarnings: false,
		progress: 100,
		duration: 1000,
		eta: 0,
		delegation: 1,
	};
}

export function generateMockResult(
	config: SsllabsServerConfig,
	endpoints: SsllabsServerEndpoint[] = [
		generateMockEndpoint(SsllabsServerGrade.A),
	],
): SsllabsServerReadyResult {
	return {
		host: config.host,
		port: 443,
		protocol: "http",
		isPublic: false,
		status: SsllabsServerStatus.READY,
		startTime: 1723441218926,
		testTime: 1723441518926,
		engineVersion: "2.4.3",
		criteriaVersion: "2009q",
		endpoints,
	};
}

export function generateMockErrorResult(
	config: SsllabsServerConfig,
	statusMessage: string,
): SsllabsServerErrorResult {
	return {
		host: config.host,
		port: 443,
		protocol: "http",
		status: SsllabsServerStatus.ERROR,
		statusMessage,
		engineVersion: "2.4.3",
		criteriaVersion: "2009q",
	};
}

export function generateMockPendingResult(
	config: SsllabsServerConfig,
	status: SsllabsServerStatus.DNS | SsllabsServerStatus.IN_PROGRESS,
	statusMessage = "Assessment in progress",
): SsllabsServerPendingResult {
	return {
		host: config.host,
		port: 443,
		protocol: "http",
		isPublic: false,
		status,
		statusMessage,
		startTime: 1723441218926,
		engineVersion: "2.4.3",
		criteriaVersion: "2009q",
	};
}
