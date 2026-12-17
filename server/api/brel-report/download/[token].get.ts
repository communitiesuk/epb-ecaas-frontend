import { GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { basename } from "node:path";
import { verifyBrelDownloadToken } from "../../../utils/brelDownloadToken";

const s3Client = new S3Client({ region: "eu-west-2" });

export default defineEventHandler(async (event) => {
	const token = getRouterParam(event, "token");
	if (!token) {
		throw createError({ statusCode: 400, statusMessage: "Missing download token" });
	}

	const payload = verifyBrelDownloadToken(token);
	if (!payload) {
		throw createError({
			statusCode: 410,
			statusMessage: "This BREL report download link is invalid or has expired.",
		});
	}

	const expectedBucket = process.env.PDF_STORAGE_BUCKET;
	if (!expectedBucket) {
		throw createError({ statusCode: 500, statusMessage: "Storage bucket configuration is missing" });
	}

	if (payload.bucket !== expectedBucket) {
		throw createError({ statusCode: 403, statusMessage: "Invalid report storage location" });
	}

	try {
		await s3Client.send(
			new HeadObjectCommand({
				Bucket: payload.bucket,
				Key: payload.key,
			}),
		);
	} catch (err: unknown) {
		const statusCode = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
		if (statusCode === 404) {
			throw createError({
				statusCode: 410,
				statusMessage: "This BREL report is no longer available.",
			});
		}
		throw err;
	}

	const rawFilename = basename(payload.key).replace(/[^a-zA-Z0-9._-]/g, "_");
	const downloadFilename = rawFilename.toLowerCase().endsWith(".pdf")
		? rawFilename
		: "brel-compliance-report.pdf";

	const presignedUrl = await getSignedUrl(
		s3Client,
		new GetObjectCommand({
			Bucket: payload.bucket,
			Key: payload.key,
			ResponseContentDisposition: `attachment; filename="${downloadFilename}"`,
		}),
		{ expiresIn: 300 },
	);

	return sendRedirect(event, presignedUrl, 302);
});