/**
 * Snapshot prisma/schema.prisma for the data model explorer on
 * /document/system/deep.
 *
 *   npx tsx scripts/document/build-schema.ts                 # prisma/schema.prisma
 *   npx tsx scripts/document/build-schema.ts other.prisma    # another copy
 *
 * Writes src/lib/document/data/schema.json (model names, field names, types,
 * relations, enum values). The site never reads the schema file at runtime,
 * so this works on Vercel without file tracing. Re-run after a schema change.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseSchema } from "../../src/lib/document/schema-parse";

const root = process.cwd();
const schema = readFileSync(path.resolve(root, process.argv[2] ?? "prisma/schema.prisma"), "utf8");
const parsed = parseSchema(schema);
const out = path.join(root, "src/lib/document/data/schema.json");
// false flags are dropped to keep the snapshot small; readers treat missing as false.
writeFileSync(out, JSON.stringify(parsed, (_k, v) => (v === false ? undefined : v)) + "\n");
console.log(`Wrote ${parsed.models.length} models and ${parsed.enums.length} enums to ${path.relative(root, out)}.`);
