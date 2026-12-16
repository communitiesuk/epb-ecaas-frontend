import { defineConfig } from "@hey-api/openapi-ts";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { parse } from "yaml";
import { transformIfThenElse } from "./transformIfThenElse";

// This file is partially AI generated using Claude (Opus 5.5).

// It configures hey-api which is used to generates TypeScript types from the OpenAPI spec (openapi.yaml).

// The openapi spec references an FHS input JSON Schema file that uses if/then/else statements,
// which @hey-api/openapi-ts ignores and cannot accurately transform into TypeScript.

// Previously, we were maintaining a manually edited version of the schema. This has now been
// automated with the canges to this config file. 

// Before handing the openapi spec to hey-api we:
//   1. load the openapi spec,
//   2. load the JSON Schema it references,
//   3. rewrite its if/then/else into unions hey-api understands (transformIfThenElse),
//   4. inline it and its $defs into the openapi spec's components/schemas and point the spec's $refs at it.

// DEFAULT location for openapi.yaml unless overwritten by OPENAPI_SPEC env variable
const OPENAPI_SPEC_URL = "https://docs.building-energy-calculator.communities.gov.uk/openapi.yaml";

// Name the external input schema gets in components/schemas 
const INPUT_SCHEMA_NAME = "FhsInputSchema";

type JsonObject = Record<string, unknown>;
type OpenApiSpec = JsonObject & { components: { schemas: JsonObject } };

// Set OPENAPI_SPEC to a path relative to this folder to use a local spec, e.g. OPENAPI_SPEC=../../epb-ecaas-api-spec/openapi.0.1.0.yaml
const specUrl = process.env.OPENAPI_SPEC
	? pathToFileURL(resolve(import.meta.dirname, process.env.OPENAPI_SPEC))
	: new URL(OPENAPI_SPEC_URL);

const spec = await loadSpecWithInlinedSchemas(specUrl);

export default defineConfig({
	input: { path: spec },
	parser: {
		filters: {
			orphans: false,
		},
	},
	output: {
		path: resolve(import.meta.dirname, "generated"),
		postProcess: ["eslint"],
	},
	plugins: [
		{
			name: "@hey-api/typescript",
			definitions: "Schema{{name}}",
		},
	],
});

async function loadSpecWithInlinedSchemas(specUrl: URL): Promise<OpenApiSpec> {
	const spec = await loadJsonObject(specUrl) as OpenApiSpec;
	const specComponentSchemas = spec.components.schemas;
	const inputSchemaRef = findExternalRef(spec);
	const schemaUrl = new URL(inputSchemaRef.$ref, specUrl);
	const jsonSchema = await loadJsonObject(schemaUrl);
	const { schema, warnings } = transformIfThenElse(jsonSchema);
	moveIntoComponents(specComponentSchemas, schema, INPUT_SCHEMA_NAME, schemaUrl.href);
	inputSchemaRef.$ref = `#/components/schemas/${INPUT_SCHEMA_NAME}`;
	reportTransformWarnings(warnings);

	return spec;
}

//  Reads a local file or fetches a URL, then parses it as YAML (JSON is valid YAML, so one parser handles both).
async function loadJsonObject(url: URL): Promise<JsonObject> {
	const document: unknown = parse(await loadText(url));
	if (!isJsonObject(document)) throw new Error(`${url.href} is not a JSON object`);
	return document;
}

async function loadText(url: URL): Promise<string> {
	if (url.protocol === "file:") return readFile(url, "utf8");
	const response = await fetch(url);
	if (!response.ok) throw new Error(`Failed to fetch ${url.href}: ${response.status} ${response.statusText}`);
	return response.text();
}

type RefNode = JsonObject & { $ref: string };

function findExternalRef(spec: JsonObject): RefNode {
	const refNodes: RefNode[] = [];
	forEachObject(spec, (node) => {
		if (isExternalRef(node)) refNodes.push(node);
	});
	const [refNode] = refNodes;
	if (refNodes.length !== 1 || !refNode) throw new Error(`Expected exactly one external $ref in the spec, found ${refNodes.length}`);
	return refNode;
}

function isExternalRef(node: JsonObject): node is RefNode {
	return typeof node.$ref === "string" && !node.$ref.startsWith("#");
}

function moveIntoComponents(componentSchemas: JsonObject, schema: JsonObject, name: string, source: string): void {
	const { $defs, $schema, ...rootSchema } = schema;
	const defs = isJsonObject($defs) ? $defs : {};

	assertNoNameClashes(componentSchemas, defs, name, source);
	Object.assign(componentSchemas, defs, { [name]: rootSchema });
	repointDefsRefsToComponents(componentSchemas);
}

function assertNoNameClashes(schemas: JsonObject, defs: JsonObject, name: string, source: string): void {
	for (const defName of Object.keys(defs)) {
		if (defName in schemas || defName === name) {
			throw new Error(`$defs/${defName} in ${source} clashes with an existing components/schemas entry`);
		}
	}
}

// Point `#/$defs/X` refs to `#/components/schemas/X`, where the definitions now live.
function repointDefsRefsToComponents(schemas: JsonObject): void {
	forEachObject(schemas, (node) => {
		if (typeof node.$ref === "string" && node.$ref.startsWith("#/$defs/")) {
			node.$ref = node.$ref.replace("#/$defs/", "#/components/schemas/");
		}
	});
}

// One summary line by default; every warning with SCHEMA_TRANSFORM_VERBOSE set.
function reportTransformWarnings(warnings: string[]): void {
	if (process.env.SCHEMA_TRANSFORM_VERBOSE) {
		for (const warning of warnings) console.warn(`[if/then/else] ${warning}`);
	} else if (warnings.length) {
		console.warn(`[if/then/else] ${warnings.length} condition(s) could not be typed precisely and were loosened; set SCHEMA_TRANSFORM_VERBOSE=1 to list them.`);
	}
}

// Calls `fn` on every object in `value`, depth-first, parents before children.
function forEachObject(value: unknown, fn: (node: JsonObject) => void): void {
	if (Array.isArray(value)) {
		value.forEach(item => forEachObject(item, fn));
	} else if (isJsonObject(value)) {
		fn(value);
		Object.values(value).forEach(child => forEachObject(child, fn));
	}
}

function isJsonObject(value: unknown): value is JsonObject {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}
