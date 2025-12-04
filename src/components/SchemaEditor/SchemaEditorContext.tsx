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
  // If the editor is currently displaying an external schema as the root, this is the file path/URL
  baseFilePath?: string;
  externalSchemas: ExternalSchema[];
  addExternalSchema: (id: string, schema: JSONSchema) => void;
  removeExternalSchema: (id: string) => void;
  // Opens an external schema for editing/loading in the host/editor
  openExternalSchema?: (id: string) => Promise<void>;
  // Attempts to open a local file path from a $ref
  openLocalFile?: (path: string) => Promise<void>;
  // Update external schema content (when edited in a modal)
  updateExternalSchema?: (id: string, schema: JSONSchema) => void;
  // Save an external schema buffer (host should persist to disk or temp file)
  saveExternalSchema?: (id: string, content: JSONSchema) => Promise<void>;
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
  // Open external schema in editor (web modal or host integration)
  openExternalSchema?: (id: string) => Promise<void>;
  // Open external schema by URI (fetch and load)
  openExternalUri?: (uri: string) => Promise<void>;
  // Open local file (host integration or fetch fallback)
  openLocalFile?: (path: string) => Promise<void>;
}

export const SchemaNavigationContext = createContext<SchemaNavigationContextType | null>(null);

export const useSchemaNavigation = () => {
  return useContext(SchemaNavigationContext);
};
