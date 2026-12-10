import type { ErrorObject } from "ajv";
import type { FhsComplianceData } from "~/schema/generated/types.gen";
import { ajv, humanReadable } from "~/schema/validator";
import type { CorrectedJsonApiError } from "~/stores/ecaasStore.schema";
import type { ApiInfoResponse, FhsComplianceResponseIncludingErrors, TokenResponse } from "../server.types";
import clientSession from "../services/clientSession";
import { reportErrors } from "../utils/reportErrors";
import { reportCalculateMetric } from "./sentryMetrics";

const fhsCompliancePath: FhsComplianceData["url"] = "/beta/future-homes-standard-compliance";

const ecaasApi = {
	getToken: async (clientId: string, clientSecret: string) => {
		return await $fetch<TokenResponse>(`${process.env.ECAAS_AUTH_API_URL}/oauth2/token`, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({
				"grant_type": "client_credentials",
				"scope": "ecaas-api/home-energy-model",
				"client_id": clientId,
				"client_secret": clientSecret,
			}),
			ignoreResponseError: true,
		});
	},

	getInfo: async () => {
		const { accessToken } = (await clientSession.get());
		const uri = `${process.env.ECAAS_API_URL}${fhsCompliancePath}`;
		const response = await fetch(uri, {
			headers: {
				"Authorization": `Bearer ${accessToken}`,
			},
		});

		return await response.json() as ApiInfoResponse;
	},

	checkCompliance: async function checkCompliance(data: object) {
		// first, perform validation against the schema
		const validate = ajv.getSchema("fhs")!;
		const isValid = validate(data);
		if (!isValid) {
			const validationErrors = validate.errors!;
			const humanReadableError = humanReadable(validationErrors, data);
			reportRequestErrors(data, humanReadableError, `Schema validation error: ${humanReadableError}`);
			return responseForValidationErrors(validationErrors, data);
		}

		// second, send to ECaaS API
		const { accessToken } = (await clientSession.get());
		const uri = `${process.env.ECAAS_API_URL}${fhsCompliancePath}`;
		const response = await $fetch<FhsComplianceResponseIncludingErrors>(uri, {
			method: "POST",
			headers: {
				"Authorization": `Bearer ${accessToken}`,
			},
			body: JSON.stringify(data),
			ignoreResponseError: true,
		});

		if ("errors" in response) {
			const errorMessage = response.errors?.[0]?.detail ?? "Unknown error";

			reportRequestErrors(data, response.errors, errorMessage);
		};

		reportCalculateMetric(data, "errors" in response);

		return response;
	},
};

function reportRequestErrors(requestData: object, responseErrors: CorrectedJsonApiError[] | string, errorMessage: string): void {
	return reportErrors(requestData, responseErrors, errorMessage, "request", "response");
}

function responseForValidationErrors(errors: ErrorObject[], data: object): Promise<FhsComplianceResponseIncludingErrors> {
	const errorPart = validationErrorsAsApiErrors(errors, data);

	return Promise.resolve(
		{
			errors: errorPart,
		},
	);
}

function validationErrorsAsApiErrors(errors: ErrorObject[], data: object): CorrectedJsonApiError[] {
	return [{
		status: "422",
		title: "JSON Schema validation error",
		detail: humanReadable(errors, data),
	}];
}

export default ecaasApi;