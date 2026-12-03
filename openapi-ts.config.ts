import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "https://docs.building-energy-calculator.communities.gov.uk/openapi.yaml",
	output: {
		// fileName: "api-schema.types",
		path: "./schema/generated",
		postProcess: ["eslint"],
	},
	plugins: ["@hey-api/typescript"],
});