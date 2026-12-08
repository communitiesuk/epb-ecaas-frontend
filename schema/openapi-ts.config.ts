import { defineConfig } from "@hey-api/openapi-ts";

export default defineConfig({
	input: "https://docs.building-energy-calculator.communities.gov.uk/openapi.yaml",
	output: {
		path: "./schema/generated",
		postProcess: ["eslint"],
	},
	plugins: [
		{
			name: "@hey-api/typescript",
			definitions: "Schema{{name}}",
		},
	],
});