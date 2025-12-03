import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { Translation } from "../i18n/translation-keys.ts";
import type { ObjectJSONSchema } from "../types/jsonSchema.ts";
import type { EditorSchemaType } from "../types/editor.ts";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const getEditorSchemaType = (schema: ObjectJSONSchema): EditorSchemaType => {
  if (schema.$ref !== undefined) return "ref";
  if (schema.oneOf) return "oneOf";
  if (schema.anyOf) return "anyOf";
  if (schema.allOf) return "allOf";
  if (schema.if) return "conditional";
  
  if (Array.isArray(schema.type)) {
    return schema.type[0] as EditorSchemaType;
  }
  return (schema.type as EditorSchemaType) || "object";
};

// Helper functions for backward compatibility
export const getTypeColor = (type: EditorSchemaType): string => {
  switch (type) {
    case "string":
      return "text-blue-500 bg-blue-50";
    case "number":
    case "integer":
      return "text-purple-500 bg-purple-50";
    case "boolean":
      return "text-green-500 bg-green-50";
    case "object":
      return "text-orange-500 bg-orange-50";
    case "array":
      return "text-pink-500 bg-pink-50";
    case "null":
      return "text-gray-500 bg-gray-50";
    case "oneOf":
    case "anyOf":
    case "allOf":
      return "text-yellow-600 bg-yellow-50";
    case "ref":
      return "text-indigo-500 bg-indigo-50";
    case "conditional":
      return "text-teal-600 bg-teal-50";
    default:
      return "text-gray-500 bg-gray-50";
  }
};

// Get type display label
export const getTypeLabel = (t: Translation, type: EditorSchemaType): string => {
  switch (type) {
    case "string":
      return t.schemaTypeString;
    case "number":
    case "integer":
      return t.schemaTypeNumber;
    case "boolean":
      return t.schemaTypeBoolean;
    case "object":
      return t.schemaTypeObject;
    case "array":
      return t.schemaTypeArray;
    case "null":
      return t.schemaTypeNull;
    case "oneOf":
      return "One Of";
    case "anyOf":
      return "Any Of";
    case "allOf":
      return "All Of";
    case "ref":
      return "Reference";
    case "conditional":
      return "Conditional";
    default:
      return type;
  }
};
