import type { Options } from "greenit-analysis-cli/src/cli-core/analysis.js";
import type { Config } from "../Config.js";

export type GreenITConfig = Config &
	Partial<Exclude<Options, "ci" | "max_tab">> & {
		url: string;
	};
