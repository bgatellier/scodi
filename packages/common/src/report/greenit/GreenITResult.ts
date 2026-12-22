import * as v from "valibot";

/**
 * A single best practice entry. Every field is optional: real reports omit
 * most of them (e.g. complianceLevel is absent from most entries), and the
 * set of fields varies between entries.
 */
const BestPracticeSchema = v.looseObject({
	complianceLevel: v.optional(v.string()),
	comment: v.optional(v.string()),
	detailComment: v.optional(v.string()),
	errors: v.optional(v.number()),
	totalJsSize: v.optional(v.number()),
	minifiedJsSize: v.optional(v.number()),
	imgAnalysed: v.optional(v.unknown()),
	imagesResizedInBrowserNumber: v.optional(v.number()),
});

/**
 * Best practices of an action. Keys are optional: the set of rules evolves
 * between versions of greenit-analysis-cli. Unknown rules are preserved.
 */
const BestPracticesSchema = v.looseObject({
	AddExpiresOrCacheControlHeaders: v.optional(BestPracticeSchema),
	CompressHttp: v.optional(BestPracticeSchema),
	DomainsNumber: v.optional(BestPracticeSchema),
	DontResizeImageInBrowser: v.optional(BestPracticeSchema),
	EmptySrcTag: v.optional(BestPracticeSchema),
	ExternalizeCss: v.optional(BestPracticeSchema),
	ExternalizeJs: v.optional(BestPracticeSchema),
	HttpError: v.optional(BestPracticeSchema),
	HttpRequests: v.optional(BestPracticeSchema),
	ImageDownloadedNotDisplayed: v.optional(BestPracticeSchema),
	JsValidate: v.optional(BestPracticeSchema),
	MaxCookiesLength: v.optional(BestPracticeSchema),
	MinifiedCss: v.optional(BestPracticeSchema),
	MinifiedJs: v.optional(BestPracticeSchema),
	NoCookieForStaticRessources: v.optional(BestPracticeSchema),
	NoRedirect: v.optional(BestPracticeSchema),
	OptimizeBitmapImages: v.optional(BestPracticeSchema),
	OptimizeSvg: v.optional(BestPracticeSchema),
	Plugins: v.optional(BestPracticeSchema),
	PrintStyleSheet: v.optional(BestPracticeSchema),
	SocialNetworkButton: v.optional(BestPracticeSchema),
	StyleSheets: v.optional(BestPracticeSchema),
	UseETags: v.optional(BestPracticeSchema),
	UseStandardTypefaces: v.optional(BestPracticeSchema),
});

/**
 * Validate a GreenIT analysis result as consumed by Scodi: the general
 * properties picked by the client, and the KPI properties spread from the
 * first action of the first page.
 *
 * Required fields are the ones Scodi reads (url and date for the module,
 * grade and ecoIndex for the report) plus the general properties the client
 * deliberately copies. The other KPI fields are validated when present.
 * Unknown fields are preserved so additive changes of greenit-analysis-cli
 * keep flowing through.
 *
 * Field types follow the real reports produced by greenit-analysis-cli
 * (see its tests/commands/reference reports), not the hand-maintained
 * declaration file, which does not match them.
 */
export const GreenITResultSchema = v.looseObject({
	success: v.boolean(),
	nbBestPracticesToCorrect: v.number(),
	date: v.string(),
	pageInformations: v.looseObject({
		url: v.optional(v.string()),
		name: v.optional(v.string()),
	}),
	tryNb: v.number(),
	tabId: v.number(),
	index: v.number(),
	url: v.string(),
	ecoIndex: v.number(),
	grade: v.string(),
	domSize: v.optional(v.number()),
	nbRequest: v.optional(v.number()),
	responsesSize: v.optional(v.number()),
	responsesSizeUncompress: v.optional(v.number()),
	waterConsumption: v.optional(v.number()),
	greenhouseGasesEmission: v.optional(v.number()),
	pluginsNumber: v.optional(v.number()),
	printStyleSheetsNumber: v.optional(v.number()),
	inlineStyleSheetsNumber: v.optional(v.number()),
	emptySrcTagNumber: v.optional(v.number()),
	inlineJsScriptsNumber: v.optional(v.number()),
	imagesResizedInBrowser: v.optional(
		v.array(
			v.looseObject({
				src: v.optional(v.string()),
				clientWidth: v.optional(v.number()),
				clientHeight: v.optional(v.number()),
				naturalWidth: v.optional(v.number()),
				naturalHeight: v.optional(v.number()),
			}),
		),
	),
	bestPractices: v.optional(BestPracticesSchema),
});

export type GreenITResult = v.InferOutput<typeof GreenITResultSchema>;
