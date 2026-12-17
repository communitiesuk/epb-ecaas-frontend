import { createHmac, timingSafeEqual } from "node:crypto";

export interface BrelDownloadPayload {
	bucket: string;
	key: string;
	exp: number;
}

function getSecret(): string {
	const secret = process.env.BREL_DOWNLOAD_SECRET;
	if (!secret) {
		throw new Error("Missing BREL_DOWNLOAD_SECRET environment variable");
	}
	return secret;
}

export function createBrelDownloadToken(bucket: string, key: string, ttlDays = 14): string {
	const payload: BrelDownloadPayload = {
		bucket,
		key,
		exp: Math.floor(Date.now() / 1000) + ttlDays * 24 * 60 * 60,
	};

	const encodedPayload = Buffer.from(JSON.stringify(payload)).toString("base64url");
	const signature = createHmac("sha256", getSecret())
		.update(encodedPayload)
		.digest("base64url");

	return `${encodedPayload}.${signature}`;
}

export function verifyBrelDownloadToken(token: string): BrelDownloadPayload | null {
	const [encodedPayload, providedSignature] = token.split(".");
	if (!encodedPayload || !providedSignature) return null;

	const expectedSignature = createHmac("sha256", getSecret())
		.update(encodedPayload)
		.digest("base64url");

	const providedBuf = Buffer.from(providedSignature);
	const expectedBuf = Buffer.from(expectedSignature);

	if (providedBuf.length !== expectedBuf.length || !timingSafeEqual(providedBuf, expectedBuf)) {
		return null;
	}

	try {
		const payload = JSON.parse(
			Buffer.from(encodedPayload, "base64url").toString("utf-8"),
		) as BrelDownloadPayload;

		if (!payload.bucket || !payload.key || typeof payload.exp !== "number") {
			return null;
		}
		if (Math.floor(Date.now() / 1000) > payload.exp) {
			return null;
		}
		return payload;
	} catch {
		return null;
	}
}