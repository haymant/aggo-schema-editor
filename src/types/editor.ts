import type { SchemaType } from "./jsonSchema";

export type CompositionType = "oneOf" | "anyOf" | "allOf";
export type EditorSchemaType = SchemaType | CompositionType | "ref" | "conditional";
