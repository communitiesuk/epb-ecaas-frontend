/**
 * Rewrites JSON Schema `if` / `then` / `else` into `oneOf` unions that
 * @hey-api/openapi-ts can turn into TypeScript discriminated unions.
 *
 * hey-api ignores conditionals, so without this a schema node that uses them
 * collapses to `unknown & { ... }`. The rewrite is for type generation only.
 *
 * Conditions this transform can turn into unions (all test a single property):
 *   - { properties: { p: { const: v } } }        (optionally with required: [p])
 *   - { properties: { p: { enum: [...] } } }
 *   - anyOf / oneOf of the above on the same property
 *   - required: [p] + anyOf of the above            (guarded form)
 *   - not: <any of the above>
 *   - required: [p] on its own                      (presence check)
 *
 * The property's full set of values comes from its declaration on the same
 * node (enum, const, $ref to an enum, or boolean). Conditionals on the same
 * property are merged into a single union with one branch per value, so
 * `then`/`else` parts land on exactly the values they apply to.
 *
 * Anything else (numeric ranges, `contains`, `$ref` conditions, compound
 * conditions over several properties, conditions on undeclared properties) is
 * "loosened": the then/else properties are added to the node as optional and
 * their `required` lists are dropped. Each loosened conditional is reported in
 * `warnings` so you can see where the generated types are wider than the schema.
 */

/** A JSON Schema node. Keywords are read as `unknown` and narrowed where used. */
type Schema = Record<string, unknown>;

export type TransformResult = { schema: Schema; warnings: string[] };

type LiteralValue = string | number | boolean | null;

/** "The property has one of these values", e.g. `{ properties: { type: { const: "A" } } }`. */
type ValueCondition = { kind: "values"; prop: string; values: LiteralValue[]; requiresProp: boolean };

/** "The property is present", i.e. `{ required: ["prop"] }`. */
type PresenceCondition = { kind: "presence"; prop: string };

type Condition = ValueCondition | PresenceCondition;

type Conditional = { if: Schema; then?: unknown; else?: unknown };
type ValueConditional = { conditional: Conditional; condition: ValueCondition };
/** The values of a property that all get the same then/else parts, and so share one union branch. */
type BranchSpec = { values: LiteralValue[]; parts: unknown[]; required: boolean };
type TransformContext = { root: Schema; warnings: string[] };

const KEYWORDS_WITH_SUBSCHEMA_MAP = ["properties", "patternProperties", "$defs", "definitions", "dependentSchemas"] as const;
const KEYWORDS_WITH_SUBSCHEMA = ["items", "additionalProperties", "unevaluatedProperties", "not", "contains", "propertyNames", "then", "else"] as const;
const KEYWORDS_WITH_SUBSCHEMA_LIST = ["allOf", "anyOf", "oneOf", "prefixItems"] as const;
const CONDITIONAL_ENTRY_KEYS = new Set(["if", "then", "else", "$comment", "description"]);
const ANNOTATION_KEYS = new Set(["$comment", "description"]);

export function transformIfThenElse(input: Schema): TransformResult {
	const context: TransformContext = { root: structuredClone(input), warnings: [] };
	transformNode(context.root, "", context);
	return { schema: context.root, warnings: context.warnings };
}

/** Children first, so nested conditionals (e.g. inside `else`) are already rewritten. */
function transformNode(node: unknown, path: string, context: TransformContext): void {
	if (!isObject(node)) return;
	transformChildren(node, path, context);
	rewriteConditionals(node, path, context);
	completeRequiredOnlyBranches(node);
	moveCombinatorsIntoAllOf(node);
	expandPatternPropertyAlternations(node);
	splitRefSiblings(node);
}

function transformChildren(node: Schema, path: string, context: TransformContext): void {
	for (const keyword of KEYWORDS_WITH_SUBSCHEMA_MAP) {
		const subschemas = node[keyword];
		if (!isObject(subschemas)) continue;
		for (const [name, child] of Object.entries(subschemas)) transformNode(child, `${path}/${keyword}/${name}`, context);
	}
	for (const keyword of KEYWORDS_WITH_SUBSCHEMA) transformNode(node[keyword], `${path}/${keyword}`, context);
	for (const keyword of KEYWORDS_WITH_SUBSCHEMA_LIST) {
		arrayOrEmpty(node[keyword]).forEach((child, i) => {
			if (keyword === "allOf" && isConditionalEntry(child)) {
				// The condition itself is rewritten with this node, which declares the properties it tests.
				transformNode(child.then, `${path}/allOf/${i}/then`, context);
				transformNode(child.else, `${path}/allOf/${i}/else`, context);
			} else {
				transformNode(child, `${path}/${keyword}/${i}`, context);
			}
		});
	}
}

function rewriteConditionals(node: Schema, path: string, context: TransformContext): void {
	const { conditionals, otherAllOf } = takeConditionals(node);
	const unions: Schema[] = [];
	const valueConditionalsByProp = new Map<string, ValueConditional[]>();

	for (const conditional of conditionals) {
		const condition = analyseCondition(conditional.if, node, context);
		if (condition?.kind === "values") {
			const group = valueConditionalsByProp.get(condition.prop) ?? [];
			group.push({ conditional, condition });
			valueConditionalsByProp.set(condition.prop, group);
		} else if (condition?.kind === "presence") {
			unions.push(presenceUnion(node, condition.prop, conditional));
		} else {
			addBranchPropertiesAsOptional(node, conditional);
			context.warnings.push(`${path || "/"}: loosened unsupported condition ${JSON.stringify(conditional.if)}`);
		}
	}

	for (const [prop, valueConditionals] of valueConditionalsByProp) {
		const union = valueUnion(node, prop, valueConditionals, context);
		if (union) unions.push(union);
	}

	setOrDelete(node, "allOf", [...otherAllOf, ...unions]);
}

/** Removes the node's if/then/else and conditional-only `allOf` entries; returns them and the remaining `allOf`. */
function takeConditionals(node: Schema): { conditionals: Conditional[]; otherAllOf: unknown[] } {
	const conditionals: Conditional[] = [];
	if (isObject(node.if)) conditionals.push({ if: node.if, then: node.then, else: node.else });
	delete node.if;
	delete node.then;
	delete node.else;

	const otherAllOf = arrayOrEmpty(node.allOf).filter((entry) => {
		if (!isConditionalEntry(entry)) return true;
		conditionals.push({ if: entry.if, then: entry.then, else: entry.else });
		return false;
	});
	return { conditionals, otherAllOf };
}

/** One `oneOf` branch per group of values with the same then/else parts; undefined if no part is worth rendering. */
function valueUnion(node: Schema, prop: string, valueConditionals: ValueConditional[], context: TransformContext): Schema | undefined {
	const values = allowedValues(node, prop, context) ?? [];
	const parentRequiresProp = strings(node.required).includes(prop);
	const branches = groupValuesByParts(values, valueConditionals, parentRequiresProp).map(spec => valueBranch(node, prop, spec));
	if (branches.every(branch => !branch.allOf)) return undefined;
	return branches.length === 1 ? branches[0] : { oneOf: branches };
}

function groupValuesByParts(values: LiteralValue[], valueConditionals: ValueConditional[], parentRequiresProp: boolean): BranchSpec[] {
	const specsBySignature = new Map<string, BranchSpec>();
	for (const value of values) {
		const parts: unknown[] = [];
		const signature: string[] = [];
		let required = parentRequiresProp;
		valueConditionals.forEach(({ conditional, condition }, i) => {
			const matches = condition.values.some(v => v === value);
			const part = matches ? conditional.then : conditional.else;
			if (matches && condition.requiresProp) required = true;
			if (part !== undefined) {
				parts.push(part);
				signature.push(`${i}:${matches ? "then" : "else"}`);
			}
		});
		const key = `${signature.join(",")}|${required}`;
		const existing = specsBySignature.get(key);
		if (existing) existing.values.push(value);
		else specsBySignature.set(key, { values: [value], parts, required });
	}
	return [...specsBySignature.values()];
}

function valueBranch(node: Schema, prop: string, { values, parts, required }: BranchSpec): Schema {
	const discriminator: Schema = {
		type: "object",
		properties: { [prop]: values.length === 1 ? { const: values[0] } : { enum: values } },
		...(required ? { required: [prop] } : {}),
	};
	const standaloneParts = parts.filter(isObject).map(part => makeStandalone(part, node)).filter(hasRenderableContent);
	return standaloneParts.length ? { allOf: [discriminator, ...standaloneParts] } : discriminator;
}

/** then-branch requires the property; else-branch leaves it out (hey-api can't express "forbidden"). */
function presenceUnion(node: Schema, prop: string, conditional: Conditional): Schema {
	const present: Schema = { type: "object", properties: { [prop]: propertiesOf(node)?.[prop] }, required: [prop] };
	const thenPart = isObject(conditional.then) ? makeStandalone(conditional.then, node) : undefined;
	const elsePart = isObject(conditional.else) ? makeStandalone(conditional.else, node) : undefined;
	const thenBranch = hasRenderableContent(thenPart) ? { allOf: [present, thenPart] } : present;
	const elseBranch = hasRenderableContent(elsePart) ? elsePart : { type: "object", properties: {} };
	return { oneOf: [thenBranch, elseBranch] };
}

/** Fallback for conditions we can't type: surface then/else properties as optional. */
function addBranchPropertiesAsOptional(node: Schema, conditional: Conditional): void {
	for (const part of [conditional.then, conditional.else]) {
		const partProperties = isObject(part) ? propertiesOf(part) : undefined;
		if (!partProperties) continue;
		const nodeProperties = ensureProperties(node);
		for (const [name, sub] of Object.entries(partProperties)) {
			if (isForbidden(sub)) continue;
			if (!(name in nodeProperties)) nodeProperties[name] = sub;
		}
	}
}

function analyseCondition(condition: Schema, node: Schema, context: TransformContext): Condition | undefined {
	const keys = Object.keys(condition).filter(key => !ANNOTATION_KEYS.has(key));
	return analyseNotCondition(condition, keys, node, context)
		?? analysePresenceCondition(condition, keys, node)
		?? analyseCombinatorCondition(condition, keys, node, context)
		?? analysePropertyValueCondition(condition, keys, node, context);
}

/** `not: <condition>` -> the property's other values. */
function analyseNotCondition(condition: Schema, keys: string[], node: Schema, context: TransformContext): Condition | undefined {
	if (keys.length !== 1 || keys[0] !== "not" || !isObject(condition.not)) return undefined;
	const inner = analyseCondition(condition.not, node, context);
	if (inner?.kind !== "values") return undefined;
	const values = allowedValues(node, inner.prop, context);
	if (!values) return undefined;
	return { kind: "values", prop: inner.prop, values: values.filter(v => !inner.values.includes(v)), requiresProp: false };
}

/** `required: [p]` on its own, for a property the node declares. */
function analysePresenceCondition(condition: Schema, keys: string[], node: Schema): Condition | undefined {
	const required = strings(condition.required);
	const [prop] = required;
	if (keys.length !== 1 || keys[0] !== "required" || required.length !== 1 || prop === undefined) return undefined;
	if (!isObject(propertiesOf(node)?.[prop])) return undefined;
	return { kind: "presence", prop };
}

/** `anyOf` / `oneOf` of value conditions on the same property, optionally guarded by `required: [p]`. */
function analyseCombinatorCondition(condition: Schema, keys: string[], node: Schema, context: TransformContext): Condition | undefined {
	const combinator = keys.includes("anyOf") ? "anyOf" : keys.includes("oneOf") ? "oneOf" : undefined;
	if (!combinator || !keys.every(key => key === combinator || key === "required") || !Array.isArray(condition[combinator])) return undefined;
	const analysed = arrayOrEmpty(condition[combinator]).map(branch => (isObject(branch) ? analyseCondition(branch, node, context) : undefined));
	const valueConditions = analysed.filter((c): c is ValueCondition => c?.kind === "values");
	const [first] = valueConditions;
	if (!first || valueConditions.length !== analysed.length) return undefined;
	const prop = first.prop;
	const required = strings(condition.required);
	if (valueConditions.some(c => c.prop !== prop) || required.some(r => r !== prop)) return undefined;
	return {
		kind: "values",
		prop,
		values: [...new Set(valueConditions.flatMap(c => c.values))],
		requiresProp: required.includes(prop) || valueConditions.some(c => c.requiresProp),
	};
}

/** `{ properties: { p: { const | enum } }, required?: [p] }` */
function analysePropertyValueCondition(condition: Schema, keys: string[], node: Schema, context: TransformContext): Condition | undefined {
	const conditionProperties = propertiesOf(condition);
	if (!conditionProperties || !keys.every(key => key === "properties" || key === "required")) return undefined;
	const [prop, ...otherProps] = Object.keys(conditionProperties);
	const required = strings(condition.required);
	if (prop === undefined || otherProps.length || required.some(r => r !== prop)) return undefined;
	const propCondition = conditionProperties[prop];
	if (!isObject(propCondition)) return undefined;
	const values = constOrEnumValues(propCondition);
	const constraintKeys = Object.keys(propCondition).filter(key => key !== "type" && key !== "$comment");
	if (!values || constraintKeys.length !== 1 || !allowedValues(node, prop, context)) return undefined;
	return { kind: "values", prop, values, requiresProp: required.includes(prop) };
}

/** Every value the node's declaration of `prop` allows: its enum/const (following a local $ref), or true/false. */
function allowedValues(node: Schema, prop: string, context: TransformContext): LiteralValue[] | undefined {
	const declaration = resolveLocalRef(propertiesOf(node)?.[prop], context.root);
	if (!declaration) return undefined;
	return constOrEnumValues(declaration) ?? (declaration.type === "boolean" ? [true, false] : undefined);
}

/** Follows `#/$defs/...` and `#/definitions/...` refs within the root schema. */
function resolveLocalRef(schema: unknown, root: Schema): Schema | undefined {
	if (!isObject(schema)) return undefined;
	if (typeof schema.$ref !== "string") return schema;
	const match = /^#\/(\$defs|definitions)\/(.+)$/.exec(schema.$ref);
	const definitions = match ? root[match[1]!] : undefined;
	const target = match && isObject(definitions) ? definitions[decodePointer(match[2]!)] : undefined;
	return target ? resolveLocalRef(target, root) : schema;
}

/**
 * Makes a then/else part renderable on its own:
 *  - names in `required` that the part doesn't declare are copied from the parent node,
 *    otherwise hey-api renders the part as `{ [key: string]: unknown }`;
 *  - forbidden properties (`false` / `not: {}`) become `{ enum: [] }`, which hey-api renders as `?: never`;
 *  - pure refinements of a property the parent already declares (e.g. `{ exclusiveMinimum: 0 }`) are dropped;
 *  - properties the parent requires stay required, even when only this part declares them.
 */
function makeStandalone(part: Schema, parent: Schema): Schema {
	if (part.$ref) return part;
	const properties = standaloneProperties(part, parent);
	const required = standaloneRequired(part, parent, properties);
	const standalone: Schema = { ...part };
	if (required.length) standalone.required = required;
	setOrDelete(standalone, "properties", properties);
	return withObjectType(standalone);
}

function standaloneProperties(part: Schema, parent: Schema): Schema {
	const parentProperties = propertiesOf(parent) ?? {};
	const properties: Schema = Object.fromEntries(
		Object.entries(propertiesOf(part) ?? {}).flatMap(([name, sub]): [string, unknown][] => {
			if (isForbidden(sub)) return [[name, { enum: [] }]];
			if (!isRenderable(sub) && isObject(parentProperties[name])) return [];
			return [[name, sub]];
		}),
	);
	for (const name of strings(part.required)) {
		if (!(name in properties) && isObject(parentProperties[name])) properties[name] = parentProperties[name];
	}
	return properties;
}

/** hey-api ignores `required` for properties a node doesn't declare, so the parent's requirements are repeated here. */
function standaloneRequired(part: Schema, parent: Schema, properties: Schema): string[] {
	const parentRequiredHere = strings(parent.required).filter(name => name in properties && !isForbidden(propertiesOf(part)?.[name]));
	return [...new Set([...strings(part.required), ...parentRequiredHere])];
}

/** A part with nothing hey-api can render would become `{ [key: string]: unknown }`. */
function hasRenderableContent(part: unknown): part is Schema {
	if (!isObject(part)) return false;
	if (part.$ref || part.allOf || part.anyOf || part.oneOf || part.enum || "const" in part) return true;
	return Object.values(propertiesOf(part) ?? {}).some(isRenderable);
}

/** Gives `oneOf: [{ required: ["a"] }, { required: ["b"] }]` branches the parent's declarations, so they're typed. */
function completeRequiredOnlyBranches(node: Schema): void {
	for (const combinator of ["oneOf", "anyOf"] as const) {
		if (!Array.isArray(node[combinator])) continue;
		node[combinator] = arrayOrEmpty(node[combinator]).map(branch =>
			isRequiredOnlyBranch(branch) ? makeStandalone(branch, node) : branch,
		);
	}
}

function isRequiredOnlyBranch(branch: unknown): branch is Schema {
	return isObject(branch) && !branch.type && !branch.$ref && Array.isArray(branch.required);
}

/** hey-api ignores `oneOf` / `anyOf` on a node that also has `allOf`, so they become `allOf` entries. */
function moveCombinatorsIntoAllOf(node: Schema): void {
	if (!Array.isArray(node.allOf)) return;
	const moved: Schema[] = [];
	for (const combinator of ["oneOf", "anyOf"] as const) {
		if (!Array.isArray(node[combinator])) continue;
		moved.push({ [combinator]: node[combinator] });
		Reflect.deleteProperty(node, combinator);
	}
	if (moved.length) node.allOf = [...arrayOrEmpty(node.allOf), ...moved];
}

/** `patternProperties: { "A|B|C": schema }` -> optional `A`, `B`, `C` properties; real regexes are left alone. */
function expandPatternPropertyAlternations(node: Schema): void {
	if (!isObject(node.patternProperties)) return;
	const remainingPatterns: Schema = {};
	for (const [pattern, sub] of Object.entries(node.patternProperties)) {
		const names = literalAlternatives(pattern);
		if (!names) remainingPatterns[pattern] = sub;
		else for (const name of names) ensureProperties(node)[name] ??= sub;
	}
	setOrDelete(node, "patternProperties", remainingPatterns);
	if (isObject(node.properties) && !node.type) node.type = "object";
}

/** `"^(A|B|C)$"` -> `["A", "B", "C"]`; undefined for anything that is a real regex. */
function literalAlternatives(pattern: string): string[] | undefined {
	const match = /^\^?\(?([\w\- ]+(?:\|[\w\- ]+)*)\)?\$?$/.exec(pattern);
	return match ? match[1]!.split("|") : undefined;
}

/** `{ $ref, ...siblings }` -> `{ allOf: [{ $ref }, { ...siblings }] }`; hey-api drops $ref siblings. */
function splitRefSiblings(node: Schema): void {
	if (typeof node.$ref !== "string") return;
	const { $ref, description, $comment, title, ...siblings } = node;
	dropUnrenderableProperties(siblings);
	if (Object.keys(siblings).length === 0) return;
	const annotations: Schema = {
		...(title !== undefined ? { title } : {}),
		...(description !== undefined ? { description } : {}),
	};
	if (!isRenderable(withObjectType(siblings))) {
		// Only validation keywords (minimum, pattern, ...) alongside the $ref: nothing to type.
		replaceContents(node, { ...annotations, ...($comment !== undefined ? { $comment } : {}), $ref });
		return;
	}
	replaceContents(node, { ...annotations, allOf: [{ $ref }, withObjectType(siblings)] });
}

/** Refinements of properties the $ref target declares can't be rendered and would intersect the type with `unknown`. */
function dropUnrenderableProperties(schema: Schema): void {
	const properties = propertiesOf(schema);
	if (!properties) return;
	setOrDelete(schema, "properties", Object.fromEntries(Object.entries(properties).filter(([, sub]) => isRenderable(sub))));
}

/** Whether hey-api can turn this subschema into something more specific than `unknown`. */
function isRenderable(sub: unknown): boolean {
	if (!isObject(sub)) return false;
	if (sub.$ref || sub.enum || "const" in sub || sub.allOf || sub.anyOf || sub.oneOf) return true;
	if ((sub.type && sub.type !== "object") || Object.keys(propertiesOf(sub) ?? {}).length) return true;
	if (isObject(sub.additionalProperties)) return isRenderable(sub.additionalProperties);
	return false;
}

/** `false` or `{ not: {} }`: the property must not be present. */
function isForbidden(sub: unknown): boolean {
	return sub === false || (isObject(sub) && isObject(sub.not) && Object.keys(sub.not).length === 0);
}

/** Subschemas with properties but no `type` aren't always treated as objects. */
function withObjectType(schema: Schema): Schema {
	if (schema.type || schema.$ref) return schema;
	if (schema.properties || schema.required || schema.allOf || schema.oneOf || schema.anyOf) return { type: "object", ...schema };
	return schema;
}

/** An `allOf` entry that is nothing but an if/then/else. */
function isConditionalEntry(value: unknown): value is Schema & Conditional {
	return isObject(value) && isObject(value.if) && Object.keys(value).every(key => CONDITIONAL_ENTRY_KEYS.has(key));
}

function constOrEnumValues(schema: Schema): LiteralValue[] | undefined {
	if ("const" in schema) return isLiteralValue(schema.const) ? [schema.const] : undefined;
	if (Array.isArray(schema.enum)) return arrayOrEmpty(schema.enum).filter(isLiteralValue);
	return undefined;
}

function propertiesOf(schema: Schema): Schema | undefined {
	return isObject(schema.properties) ? schema.properties : undefined;
}

function ensureProperties(schema: Schema): Schema {
	if (isObject(schema.properties)) return schema.properties;
	const created: Schema = {};
	schema.properties = created;
	return created;
}

/** Sets `schema[key]`, or removes the key when the value is empty. */
function setOrDelete(schema: Schema, key: string, value: Schema | unknown[]): void {
	if (Array.isArray(value) ? value.length : Object.keys(value).length) schema[key] = value;
	else Reflect.deleteProperty(schema, key);
}

/** Mutates rather than replaces the node, because parent schemas hold references to it. */
function replaceContents(node: Schema, next: Schema): void {
	for (const key of Object.keys(node)) Reflect.deleteProperty(node, key);
	Object.assign(node, next);
}

function isObject(value: unknown): value is Schema {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLiteralValue(value: unknown): value is LiteralValue {
	return value === null || ["string", "number", "boolean"].includes(typeof value);
}

function arrayOrEmpty(value: unknown): unknown[] {
	return Array.isArray(value) ? (value as unknown[]) : [];
}

function strings(value: unknown): string[] {
	return arrayOrEmpty(value).filter((s): s is string => typeof s === "string");
}

/** Undoes JSON Pointer escaping: `~1` is `/` and `~0` is `~`. */
function decodePointer(segment: string): string {
	return segment.replace(/~1/g, "/").replace(/~0/g, "~");
}