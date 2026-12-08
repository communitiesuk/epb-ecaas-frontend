import { beforeEach, describe, expect, it, vi } from "vitest";
import { createBrelDownloadToken } from "../../../utils/brelDownloadToken";
import handler from "./[token].get";

const { mockGetSignedUrl, mockGetRouterParam, mockSendRedirect } = vi.hoisted(() => {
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
	};
});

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

describe("GET /api/brel-report/download/[token]", () => {
	beforeEach(() => {
		vi.clearAllMocks();
		vi.useRealTimers();
		process.env.BREL_DOWNLOAD_SECRET = "test-download-secret";
		mockGetSignedUrl.mockResolvedValue("https://s3.eu-west-2.amazonaws.com/fresh-5-min-url");
	});

	it("generates a 5 minute S3 download URL and redirects for a valid token", async () => {
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(token);

		await handler({} as never);

		expect(mockGetSignedUrl).toHaveBeenCalledWith(
			expect.anything(),
			{ Bucket: "test-bucket", Key: "reports/2026-12-01/report.pdf" },
			{ expiresIn: 300 },
		);
		expect(mockSendRedirect).toHaveBeenCalledWith(
			expect.anything(),
			"https://s3.eu-west-2.amazonaws.com/fresh-5-min-url",
			302,
		);
	});

	it("rejects an expired token after 14 days with 410", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-12-01T12:00:00Z"));

		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);

		vi.setSystemTime(new Date("2026-12-15T12:01:00Z"));
		mockGetRouterParam.mockReturnValue(token);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 410 });
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});

	it("rejects a tampered token with 410", async () => {
		const token = createBrelDownloadToken("test-bucket", "reports/2026-12-01/report.pdf", 14);
		mockGetRouterParam.mockReturnValue(`${token}tampered`);

		await expect(handler({} as never)).rejects.toMatchObject({ statusCode: 410 });
		expect(mockGetSignedUrl).not.toHaveBeenCalled();
	});
});