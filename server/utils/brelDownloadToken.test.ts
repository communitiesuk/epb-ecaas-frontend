import { beforeEach, describe, expect, it } from "vitest";
import { createBrelDownloadToken, verifyBrelDownloadToken } from "./brelDownloadToken";

describe("brelDownloadToken", () => {
	beforeEach(() => {
		process.env.BREL_DOWNLOAD_SECRET = "test-brel-download-secret";
	});

	it("returns the bucket and key when given a valid token", () => {
		const token = createBrelDownloadToken("my-bucket", "reports/test.pdf");

		const result = verifyBrelDownloadToken(token);

		expect(result?.bucket).toBe("my-bucket");
		expect(result?.key).toBe("reports/test.pdf");
	});

	it("returns null if the token has expired", () => {
		const expiredToken = createBrelDownloadToken("my-bucket", "reports/test.pdf", -1);

		expect(verifyBrelDownloadToken(expiredToken)).toBeNull();
	});

	it("returns null if someone changes the token", () => {
		const token = createBrelDownloadToken("my-bucket", "reports/test.pdf");
		const tamperedToken = `${token}extra`;

		expect(verifyBrelDownloadToken(tamperedToken)).toBeNull();
	});

	it("returns null if the token format is broken", () => {
		expect(verifyBrelDownloadToken("not-a-real-token")).toBeNull();
	});

	it("throws an error if BREL_DOWNLOAD_SECRET is not set", () => {
		delete process.env.BREL_DOWNLOAD_SECRET;

		expect(() => createBrelDownloadToken("my-bucket", "reports/test.pdf")).toThrow();
	});
});