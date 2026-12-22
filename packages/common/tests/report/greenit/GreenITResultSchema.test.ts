import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { GreenITResultSchema } from "../../../src/report/greenit/GreenITResult.js";

/**
 * Result built from a real report of greenit-analysis-cli (trimmed from its
 * tests/commands/reference reports): the KPI properties of the first action
 * spread with the general properties, as the client builds it. Note that
 * real best practice entries often omit complianceLevel, and that actions
 * hold fields (name, entries, dataEntries) unknown to the hand-maintained
 * declaration file.
 */
const REAL_RESULT = {
	url: "https://collectif.greenit.fr/",
	domSize: 465,
	nbRequest: 10,
	responsesSize: 446863,
	responsesSizeUncompress: 526291,
	ecoIndex: 70,
	grade: "B",
	waterConsumption: 2.4,
	greenhouseGasesEmission: 1.6,
	pluginsNumber: 0,
	printStyleSheetsNumber: 0,
	inlineStyleSheetsNumber: 1,
	emptySrcTagNumber: 0,
	inlineJsScriptsNumber: 1,
	imagesResizedInBrowser: [],
	bestPractices: {
		AddExpiresOrCacheControlHeaders: {
			detailComment: "... n'a pas d'Expires ou Cache-Control header<br>",
			complianceLevel: "C",
			comment: "23.7% ressources cachées",
		},
		JsValidate: {
			totalJsSize: 396,
			detailComment: "URL inline js has 1 error(s) <br>",
			errors: 1,
			complianceLevel: "C",
			comment: "1 erreur(s) javascript",
		},
		// real entries frequently omit complianceLevel
		DontResizeImageInBrowser: {
			imgAnalysed: {},
			comment: "0 image(s) retaillée(s) dans le navigateur",
		},
	},
	// unknown field, preserved
	name: "Chargement de la page",
	success: true,
	nbBestPracticesToCorrect: 0,
	date: "02/06/2025 06:25:48",
	pageInformations: {
		name: "Collectif GreenIT.fr",
		url: "https://collectif.greenit.fr/",
	},
	tryNb: 1,
	tabId: 0,
	index: 0,
};

describe("GreenITResultSchema", () => {
	it("accepts a result built from a real report", () => {
		expect(v.safeParse(GreenITResultSchema, REAL_RESULT).success).toBe(true);
	});

	it("preserves unknown fields so additive changes flow through", () => {
		const result = v.safeParse(GreenITResultSchema, {
			...REAL_RESULT,
			newToolField: "new value",
		});

		expect(result.success).toBe(true);
		if (result.success) {
			expect(result.output.newToolField).toBe("new value");
			expect(result.output.name).toBe("Chargement de la page");
		}
	});

	it("rejects a result without grade", () => {
		const { grade: _grade, ...withoutGrade } = REAL_RESULT;
		expect(v.safeParse(GreenITResultSchema, withoutGrade).success).toBe(false);
	});

	it("rejects a result without ecoIndex", () => {
		const { ecoIndex: _ecoIndex, ...withoutEcoIndex } = REAL_RESULT;
		expect(v.safeParse(GreenITResultSchema, withoutEcoIndex).success).toBe(
			false,
		);
	});

	it("rejects a field with an unexpected type", () => {
		expect(
			v.safeParse(GreenITResultSchema, {
				...REAL_RESULT,
				ecoIndex: "70",
			}).success,
		).toBe(false);
	});

	it("rejects a result without the general properties", () => {
		const { url: _url, date: _date, ...withoutGeneral } = REAL_RESULT;
		expect(v.safeParse(GreenITResultSchema, withoutGeneral).success).toBe(
			false,
		);
	});
});
