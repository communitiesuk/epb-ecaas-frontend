import { InvokeCommand, LambdaClient } from "@aws-sdk/client-lambda";
import { NotifyClient } from "notifications-node-client";
import mockAsBuiltData from "../../fixtures/brel-report/mock-as-built-brel-data.json";
import mockAsDesignedData from "../../fixtures/brel-report/mock-as-designed-brel-data.json";
import { createBrelDownloadToken } from "../../utils/brelDownloadToken";
import { checkAssessor } from "../assessors/verify.post";

const lambdaClient = new LambdaClient({ region: "eu-west-2" });

interface BrelRequestBody {
	typeOfReport: "design" | "build";
	plotReference: string;
	siteReference: string;
	dwellingAddress?: string;
	clientName: string;
	clientOrganisation: string;
	clientAddress: string;
	assessorName: string;
	assessorId: string;
	assessorEmail: string;
}

const toAddressLines = (rawAddress?: string): string[] => {
	if (!rawAddress) return [];
	return rawAddress
		.split(/\r?\n|,/)
		.map((line) => line.trim())
		.filter(Boolean);
};

export default defineEventHandler(async (event) => {
	try {
		const formBody = await readBody<BrelRequestBody>(event);

		const assessorCheck = checkAssessor(formBody.assessorName, formBody.assessorId);
		if (!assessorCheck.isValid || !assessorCheck.email) {
			throw createError({
				statusCode: 403,
				statusMessage: "Assessor credentials could not be verified",
			});
		}

		const isBuild = formBody.typeOfReport === "build";

		const templateId = isBuild
			? process.env.GOV_NOTIFY_TEMPLATE_BUILD_ID
			: process.env.GOV_NOTIFY_TEMPLATE_DESIGN_ID;

		if (
			!process.env.BREL_DOWNLOAD_SECRET ||
			!process.env.GOV_NOTIFY_API_KEY ||
			!templateId
		) {
			throw createError({
				statusCode: 500,
				statusMessage: "BREL report environment configuration is missing",
			});
		}

		const baseMockData = isBuild ? mockAsBuiltData : mockAsDesignedData;

		const mergedReportPayload = {
			...baseMockData,
			stage: isBuild ? "as_built" : "as_designed",
			dwelling_details: {
				...baseMockData.dwelling_details,
				site_reference: formBody.siteReference,
				plot_reference: formBody.plotReference,
				...(isBuild && formBody.dwellingAddress
					? { address: toAddressLines(formBody.dwellingAddress) }
					: {}),
			},
			report_details: {
				...baseMockData.report_details,
				assessor_name: formBody.assessorName,
				assessor_id: formBody.assessorId,
				client_name: formBody.clientName,
				client_org: formBody.clientOrganisation,
				client_address: toAddressLines(formBody.clientAddress),
				report_date: new Date().toISOString().split("T")[0],
			},
		};

		const invokeResponse = await lambdaClient.send(
			new InvokeCommand({
				FunctionName: process.env.BREL_PDF_LAMBDA_NAME || "brel-pdf-generator-lambda",
				Payload: Buffer.from(JSON.stringify(mergedReportPayload)),
			}),
		);

		if (invokeResponse.FunctionError || !invokeResponse.Payload) {
			throw createError({
				statusCode: 502,
				statusMessage: "BREL PDF Generator Lambda failed to execute",
			});
		}

		const lambdaResult = JSON.parse(Buffer.from(invokeResponse.Payload).toString("utf-8")) as {
			statusCode: number;
			message?: string;
			bucket?: string;
			key?: string;
			error?: string;
		};

		if (lambdaResult.statusCode !== 201 || !lambdaResult.bucket || !lambdaResult.key) {
			throw createError({
				statusCode: lambdaResult.statusCode || 502,
				statusMessage: lambdaResult.error || "PDF generation failed",
			});
		}

		const token = createBrelDownloadToken(lambdaResult.bucket, lambdaResult.key, 14);
		const baseUrl = process.env.APP_BASE_URL || getRequestURL(event, { xForwardedHost: true, xForwardedProto: true }).origin;
		const downloadLink = `${baseUrl}/api/brel-report/download/${token}`;

		const now = new Date();
		const formattedTime = now.toLocaleTimeString("en-GB", {
			hour: "2-digit",
			minute: "2-digit",
			timeZone: "Europe/London",
		});
		const formattedDate = now.toLocaleDateString("en-GB", {
			day: "2-digit",
			month: "2-digit",
			year: "numeric",
			timeZone: "Europe/London",
		});

		const personalisation = isBuild
			? {
				address: toAddressLines(formBody.dwellingAddress).join(", "),
				site_reference: formBody.siteReference,
				report_download_link: downloadLink,
				time: formattedTime,
				date: formattedDate,
			}
			: {
				plot_reference: formBody.plotReference,
				site_reference: formBody.siteReference,
				report_download_link: downloadLink,
				time: formattedTime,
				date: formattedDate,
			};

		const notifyClient = new NotifyClient(process.env.GOV_NOTIFY_API_KEY);
		await notifyClient.sendEmail(templateId, assessorCheck.email, {
			personalisation,
		});


		return {
			success: true,
		};
	} catch (error) {
		console.error("BREL request failed:");
		throw error;
	}
});