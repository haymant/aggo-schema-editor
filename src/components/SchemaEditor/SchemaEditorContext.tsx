import { createContext, useContext } from "react";
import type { JSONSchema } from "../../types/jsonSchema.ts";

export interface ExternalSchema {
  id: string; // URL or File path
  schema: JSONSchema;
}

export interface SchemaEditorContextType {
  definitions: Record<string, JSONSchema>;
  updateDefinition: (name: string, schema: JSONSchema) => void;
  removeDefinition: (name: string) => void;
  renameDefinition: (oldName: string, newName: string) => void;
  rootSchema: JSONSchema;
  externalSchemas: ExternalSchema[];
  addExternalSchema: (id: string, schema: JSONSchema) => void;
  removeExternalSchema: (id: string) => void;
}

export const SchemaEditorContext = createContext<SchemaEditorContextType | null>(null);

export const useSchemaEditor = () => {
  const context = useContext(SchemaEditorContext);
  // Context might be null if used outside (e.g. tests without provider), handle gracefully or throw
  // For now, we return null or throw.
  return context;
};

interface SchemaNavigationContextType {
  navigate: (refName: string) => void;
}

export const SchemaNavigationContext = createContext<SchemaNavigationContextType | null>(null);

export const useSchemaNavigation = () => {
  return useContext(SchemaNavigationContext);
};
