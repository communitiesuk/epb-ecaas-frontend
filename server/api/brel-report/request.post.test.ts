import { beforeEach, describe, expect, it, vi } from "vitest";

import handler from "./request.post";

const { mockLambdaSend, mockGetSignedUrl, mockSendEmail } = vi.hoisted(() => {
	vi.stubGlobal("defineEventHandler", (fn: unknown) => fn);
	vi.stubGlobal("readBody", vi.fn());
	vi.stubGlobal("createError", (err: { statusCode: number; statusMessage: string }) => {
		const error = new Error(err.statusMessage) as Error & { statusCode: number };
		error.statusCode = err.statusCode;
		return error;
	});

	return {
		mockLambdaSend: vi.fn(),
		mockGetSignedUrl: vi.fn(),
		mockSendEmail: vi.fn(),
	};
});

vi.mock("@aws-sdk/client-lambda", () => ({
	LambdaClient: vi.fn(function () {
		return { send: mockLambdaSend };
	}),
	InvokeCommand: vi.fn(function (input) {
		return input;
	}),
}));

vi.mock("@aws-sdk/client-s3", () => ({
	S3Client: vi.fn(function () {
		return {};
	}),
	GetObjectCommand: vi.fn(function (input) {
		return input;
	}),
}));

vi.mock("@aws-sdk/s3-request-presigner", () => ({
	getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

vi.mock("notifications-node-client", () => ({
	NotifyClient: vi.fn(function () {
		return { sendEmail: mockSendEmail };
	}),
}));

describe("POST /api/brel-report/request", () => {
	const validBaseForm = {
		plotReference: "PLOT-01",
		siteReference: "SITE-99",
		clientName: "Jane Doe",
		clientOrganisation: "Acme Homes",
		clientAddress: "1 High Street\nLondon",
		assessorName: "Test Assessor",
		assessorId: "TEST123",
	};

	beforeEach(() => {
		vi.clearAllMocks();
		process.env.BREL_PDF_LAMBDA_NAME = "brel-pdf-generator-lambda";
		process.env.GOV_NOTIFY_API_KEY = "test-notify-key";
		process.env.GOV_NOTIFY_TEMPLATE_DESIGN_ID = "design-template-uuid";
		process.env.GOV_NOTIFY_TEMPLATE_BUILD_ID = "build-template-uuid";

		mockLambdaSend.mockResolvedValue({
			Payload: Buffer.from(
				JSON.stringify({
					statusCode: 201,
					message: "PDF generated and stored successfully",
					bucket: "epb-ecaas-integration-brel-pdf-storage-test",
					key: "reports/2026-11-30/test-report.pdf",
				}),
			),
		});

		mockGetSignedUrl.mockResolvedValue("https://s3.eu-west-2.amazonaws.com/presigned-pdf-url");
		mockSendEmail.mockResolvedValue({ data: { id: "notify-message-123" } });
	});

	it("generates an As-Designed BREL PDF and sends the Design GovNotify email", async () => {
		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "design",
		});

		const result = await handler({} as never);

		expect(result).toEqual({ success: true });
		expect(mockLambdaSend).toHaveBeenCalledTimes(1);

		const lambdaPayload = JSON.parse(mockLambdaSend.mock.calls[0]![0].Payload.toString());
		expect(lambdaPayload.stage).toBe("as_designed");
		expect(lambdaPayload.dwelling_details.plot_reference).toBe("PLOT-01");
		expect(lambdaPayload.report_details.assessor_id).toBe("TEST123");

		expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
		expect(mockSendEmail).toHaveBeenCalledWith(
			"design-template-uuid",
			expect.any(String),
			expect.objectContaining({
				personalisation: expect.objectContaining({
					plot_reference: "PLOT-01",
					site_reference: "SITE-99",
					report_download_link: "https://s3.eu-west-2.amazonaws.com/presigned-pdf-url",
				}),
			}),
		);
	});

	it("generates an As-Built BREL PDF with dwelling address and sends the Build GovNotify email", async () => {
		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "build",
			dwellingAddress: "10 Downing Street\nLondon\nSW1A 2AA",
		});

		const result = await handler({} as never);

		expect(result).toEqual({ success: true });

		const lambdaPayload = JSON.parse(mockLambdaSend.mock.calls[0]![0].Payload.toString());
		expect(lambdaPayload.stage).toBe("as_built");
		expect(lambdaPayload.dwelling_details.address).toEqual([
			"10 Downing Street",
			"London",
			"SW1A 2AA",
		]);

		expect(mockSendEmail).toHaveBeenCalledWith(
			"build-template-uuid",
			expect.any(String),
			expect.objectContaining({
				personalisation: expect.objectContaining({
					address: "10 Downing Street, London, SW1A 2AA",
					site_reference: "SITE-99",
					report_download_link: "https://s3.eu-west-2.amazonaws.com/presigned-pdf-url",
				}),
			}),
		);
	});

	it("rejects unverified assessor credentials with 403 before invoking Lambda or GovNotify", async () => {
		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "design",
			assessorName: "Fake Assessor",
			assessorId: "INVALID999",
		});

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 403 });
		expect(mockLambdaSend).not.toHaveBeenCalled();
		expect(mockSendEmail).not.toHaveBeenCalled();
	});

	it("throws an error when the BREL PDF Lambda fails", async () => {
		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "design",
		});

		mockLambdaSend.mockResolvedValue({
			FunctionError: "Unhandled",
			Payload: Buffer.from(JSON.stringify({ errorMessage: "Chromium layer error" })),
		});

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 502 });
		expect(mockSendEmail).not.toHaveBeenCalled();
	});

	it("throws a 500 error when Gov Notify environment configuration is missing", async () => {
		delete process.env.GOV_NOTIFY_API_KEY;

		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "design",
		});

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 500 });
		expect(mockSendEmail).not.toHaveBeenCalled();
	});

	it("throws an error when GovNotify fails to send the email", async () => {
		vi.mocked(readBody).mockResolvedValue({
			...validBaseForm,
			typeOfReport: "design",
		});

		mockSendEmail.mockRejectedValueOnce(new Error("Gov Notify API unavailable"));

		await expect(handler({} as never)).rejects.toThrow("Gov Notify API unavailable");
	});
});