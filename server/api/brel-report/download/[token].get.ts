import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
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

	const presignedUrl = await getSignedUrl(
		s3Client,
		new GetObjectCommand({
			Bucket: payload.bucket,
			Key: payload.key,
		}),
		{ expiresIn: 300 },
	);

	return sendRedirect(event, presignedUrl, 302);
});