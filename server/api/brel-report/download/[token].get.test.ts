import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBrelDownloadToken } from "../../../utils/brelDownloadToken";
import handler from "./[token].get";

const { mockGetSignedUrl, mockGetRouterParam, mockSendRedirect, mockS3Send } = vi.hoisted(() => {
	vi.stubGlobal("defineEventHandler", (fn: unknown) => fn);
	vi.stubGlobal("createError", (err: { statusCode: number; statusMessage: string }) => {
		const error = new Error(err.statusMessage) as Error & { statusCode: number };
		error.statusCode = err.statusCode;
		return error;
	});

	const getRouterParam = vi.fn();
	const sendRedirect = vi.fn();
	vi.stubGlobal("getRouterParam", getRouterParam);
	vi.stubGlobal("sendRedirect", sendRedirect);

	return {
		mockGetSignedUrl: vi.fn(),
		mockGetRouterParam: getRouterParam,
		mockSendRedirect: sendRedirect,
		mockS3Send: vi.fn(),
	};
});

vi.mock("@aws-sdk/client-s3", () => ({
	S3Client: vi.fn(function () {
		return { send: mockS3Send };
	}),
	GetObjectCommand: vi.fn(function (input) {
		return input;
	}),
	HeadObjectCommand: vi.fn(function (input) {
		return input;
	}),
}));

vi.mock("@aws-sdk/s3-request-presigner", () => ({
	getSignedUrl: (...args: unknown[]) => mockGetSignedUrl(...args),
}));

describe("GET /api/brel-report/download/[token]", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.useRealTimers();
		process.env.BREL_DOWNLOAD_SECRET = "test-download-secret";
		process.env.PDF_STORAGE_BUCKET = "test-bucket";
		mockS3Send.mockResolvedValue({});
		mockGetSignedUrl.mockResolvedValue("https://s3.eu-west-2.amazonaws.com/fresh-5-min-url");
	});

	it("verifies object existence, generates a 5 minute S3 download URL, and redirects for a valid token", async () => {
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(token);

		await handler({} as never);

		expect(mockS3Send).toHaveBeenCalledWith({
			Bucket: "test-bucket",
			Key: "reports/2026-12-01/report.pdf",
		});
		expect(mockGetSignedUrl).toHaveBeenCalledWith(
			expect.anything(),
			{
				Bucket: "test-bucket",
				Key: "reports/2026-12-01/report.pdf",
				ResponseContentDisposition: 'attachment; filename="report.pdf"',
			},
			{ expiresIn: 300 },
		);
		expect(mockSendRedirect).toHaveBeenCalledWith(
			expect.anything(),
			"https://s3.eu-west-2.amazonaws.com/fresh-5-min-url",
			302,
		);
	});

	it("rejects with a 410 when the BREL PDF is missing or has expired in S3 (404)", async () => {
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/missing.pdf", 14);
		mockGetRouterParam.mockReturnValue(token);
		mockS3Send.mockRejectedValue({ $metadata: { httpStatusCode: 404 } });

		await expect(handler({} as never)).rejects.toMatchObject({
			statusCode: 410,
			message: "This BREL report is no longer available.",
		});
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});

	it("rejects with a 403 when token bucket does not match the configured PDF storage bucket", async () => {
		process.env.PDF_STORAGE_BUCKET = "expected-bucket";
		const token = createBrelDownloadToken("wrong-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(token);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 403 });
		expect(mockS3Send).not.toHaveBeenCalled();
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});

	it("rejects an expired token after 14 days with a 410", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));

		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);

		vi.setSystemTime(new Date("2026-12-15T12:01:00Z"));
		mockGetRouterParam.mockReturnValue(token);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 410 });
		expect(mockS3Send).not.toHaveBeenCalled();
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});

	it("rejects a tampered token with a 410", async () => {
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(`${token}tampered`);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 410 });
		expect(mockS3Send).not.toHaveBeenCalled();
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});

	it("rejects with a 500 when PDF_STORAGE_BUCKET is not configured", async () => {
		delete process.env.PDF_STORAGE_BUCKET;
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(token);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 500 });
		expect(mockS3Send).not.toHaveBeenCalled();
	});

	it("rejects a malformed token payload with a 410", async () => {
		mockGetRouterParam.mockReturnValue("not-valid-base64-json.invalid-sig");

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 410 });
		expect(mockS3Send).not.toHaveBeenCalled();
	});

	it("uses a safe filename from the S3 object key in Content-Disposition, defaulting when the key is not a PDF", async () => {
		const token = createBrelDownloadToken("test-bucket", 'reports/site 1/plot"2.pdf', 14);
		mockGetRouterParam.mockReturnValue(token);

		await handler({} as never);

		expect(mockGetSignedUrl).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({
				ResponseContentDisposition: 'attachment; filename="plot_2.pdf"',
			}),
			{ expiresIn: 300 },
		);

		const nonPdfToken = createBrelDownloadToken("test-bucket", "reports/archive.bin", 14);
		mockGetRouterParam.mockReturnValue(nonPdfToken);

		await handler({} as never);

		expect(mockGetSignedUrl).toHaveBeenLastCalledWith(
			expect.anything(),
			expect.objectContaining({
				ResponseContentDisposition: 'attachment; filename="brel-compliance-report.pdf"',
			}),
			{ expiresIn: 300 },
		);
	});
});