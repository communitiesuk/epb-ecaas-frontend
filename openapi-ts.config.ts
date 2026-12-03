import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "./schema/openapi.yaml",
	output: "./schema/generated",
	plugins: ["@hey-api/typescript"],
});