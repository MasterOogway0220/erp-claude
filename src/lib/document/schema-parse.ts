/**
 * Minimal reader for prisma/schema.prisma, enough for the docs' data model
 * explorer: model and enum blocks, field name, type, list/optional flags and
 * whether the field is a relation. Not a general Prisma parser: it ignores
 * attributes other than @relation/@id and does not read views or types.
 */

export interface SchemaField {
  name: string;
  type: string;
  list?: boolean;
  optional?: boolean;
  /** Type is another model. */
  relation?: boolean;
  /** Type is an enum. */
  enumType?: boolean;
  id?: boolean;
}

export interface SchemaModel {
  name: string;
  fields: SchemaField[];
  /** Has a companyId column, i.e. each row belongs to one company. */
  companyOwned?: boolean;
}

export interface SchemaEnum {
  name: string;
  values: string[];
}

export interface ParsedSchema {
  models: SchemaModel[];
  enums: SchemaEnum[];
}

const BLOCK = /^(model|enum)\s+(\w+)\s*\{([\s\S]*?)^\}/gm;

export function parseSchema(src: string): ParsedSchema {
  const blocks = [...src.matchAll(BLOCK)].map((m) => ({ kind: m[1], name: m[2], body: m[3] }));
  const modelNames = new Set(blocks.filter((b) => b.kind === "model").map((b) => b.name));
  const enumNames = new Set(blocks.filter((b) => b.kind === "enum").map((b) => b.name));

  const lines = (body: string) =>
    body
      .split("\n")
      .map((l) => l.replace(/\/\/.*$/, "").trim())
      .filter((l) => l && !l.startsWith("@@"));

  const enums: SchemaEnum[] = blocks
    .filter((b) => b.kind === "enum")
    .map((b) => ({ name: b.name, values: lines(b.body).map((l) => l.split(/\s+/)[0]) }));

  const models: SchemaModel[] = blocks
    .filter((b) => b.kind === "model")
    .map((b) => {
      const fields: SchemaField[] = [];
      for (const l of lines(b.body)) {
        const m = /^(\w+)\s+(\w+)(\[\])?(\?)?/.exec(l);
        if (!m) continue;
        fields.push({
          name: m[1],
          type: m[2],
          list: !!m[3],
          optional: !!m[4],
          relation: modelNames.has(m[2]),
          enumType: enumNames.has(m[2]),
          id: /@id\b/.test(l),
        });
      }
      return { name: b.name, fields, companyOwned: fields.some((f) => f.name === "companyId") };
    });

  return { models, enums };
}
