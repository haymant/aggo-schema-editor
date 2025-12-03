import $RefParser from "@apidevtools/json-schema-ref-parser";
import type { JSONSchema } from "../types/jsonSchema.ts";

/**
 * Normalizes a schema for the editor, handling backward compatibility
 * (e.g., mapping 'definitions' to '$defs').
 */
export function normalizeSchemaForEditor(schema: JSONSchema): JSONSchema {
  if (typeof schema !== "object" || schema === null) {
    return schema;
  }

  const newSchema = { ...schema } as any;

  // Map 'definitions' to '$defs' for draft-2019-09+ compatibility
  if ("definitions" in newSchema && !("$defs" in newSchema)) {
    newSchema.$defs = newSchema.definitions;
    delete newSchema.definitions;
  }

  // Recursively normalize sub-schemas if needed, but for now top-level is most critical
  // for the ref parser to find definitions.
  // Note: $RefParser handles 'definitions' automatically for older drafts,
  // but we normalize for our internal consistency if we want to move to 2020-12.

  return newSchema as JSONSchema;
}

/**
 * Dereferences a JSON Schema, resolving all $ref pointers to their actual schema objects.
 * This allows the visual editor to render the full structure without needing to handle $ref lookup logic in every component.
 */
export async function dereferenceSchema(schema: JSONSchema, baseFilePath?: string): Promise<JSONSchema> {
  let dereferenced: any;
  let fetchedRemote: any | undefined = undefined;

  const containsRef = (obj: any): boolean => {
    if (obj && typeof obj === "object") {
      if ("$ref" in obj) return true;
      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (containsRef(v)) return true;
      }
    }
    return false;
  };

  try {
    // We clone the schema to avoid mutating the original input
    const schemaClone = JSON.parse(JSON.stringify(schema));
    
    // If baseFilePath is provided, set it as the $id of the schema so relative refs resolve against it.
    // We prefer the in-memory schema object over loading from the file path directly,
    // because the user might have unsaved changes in the editor.
    if (baseFilePath) {
        // We use a specific property or just $id. 
        // Note: If the schema already has an $id, overriding it might be risky, 
        // but usually the baseFilePath (location) overrides the internal ID for resolution purposes.
        // However, for $RefParser, passing the object with an $id is the way to go.
        // We only set it if it's not present or if we want to force the context.
        // For now, let's force it if provided, as the user explicitly set the "Base Path".
        schemaClone.$id = baseFilePath;
    }

    // Provide options to the ref parser. In browser, disable the Node file resolver (which uses Buffer/fs)
    // to avoid "Buffer is not defined" errors in environments without Node polyfills.
    const options: any = { resolve: {} };
    if (typeof window !== "undefined") {
      // Running in a browser; avoid Node 'file' resolver
      options.resolve.file = false;
      // Prefer http/https resolvers when resolving relative refs in browser
      options.resolve.http = options.resolve.http || {};
      options.resolve.https = options.resolve.https || {};
      // Prefer http resolvers over file
      options.resolveOrder = ["http", "https"];
      // Provide fetch-based http/https resolvers to avoid Buffer usage in browsers
      const httpResolver = {
        order: 1,
        canRead: (file: any) => {
          return /^(https?):\/\//i.test(file.url);
        },
        read: async (file: any) => {
          const res = await fetch(file.url);
          if (!res.ok) throw new Error(`Failed to fetch ${file.url}: ${res.status}`);
          // Return text (parser will parse JSON if appropriate), avoid Buffer usage
          return res.text();
        },
      };
      options.resolve.http = httpResolver;
      options.resolve.https = httpResolver;
    }

    // @ts-ignore - $RefParser types might conflict slightly with our strict JSONSchema type
    try {
      // If baseFilePath is an http URL, fetch it first to avoid some Node-only code paths
      if (baseFilePath && (baseFilePath.startsWith("http://") || baseFilePath.startsWith("https://")) && typeof window !== "undefined") {
        const resp = await fetch(baseFilePath);
        const remoteSchema = await resp.json();
        remoteSchema.$id = baseFilePath;
        fetchedRemote = remoteSchema;
        // If there are no $refs in the fetched schema, there's nothing to dereference.
        // Avoid calling $RefParser in that case to reduce using resolvers that rely on Node APIs.
        if (!containsRef(remoteSchema)) {
          dereferenced = remoteSchema;
        } else {
          dereferenced = await $RefParser.bundle(remoteSchema, options);
        }
      } else {
        dereferenced = await $RefParser.bundle(schemaClone, options);
      }
    } catch (e: any) {
      // Known issue: some bundled resolvers rely on Node Buffer in environments without polyfills.
      // If the error mentions Buffer and we have a remote baseFilePath, try fetching the remote JSON
      // and bundle the in-memory object instead.
      if (
        (typeof window !== "undefined") &&
        baseFilePath &&
        (baseFilePath.startsWith("http://") || baseFilePath.startsWith("https://")) &&
        e && e.message && e.message.includes("Buffer is not defined")
      ) {
        try {
          const resp = await fetch(baseFilePath);
          const remote = await resp.json();
          // set $id to the base url for resolution context
          remote.$id = baseFilePath;
          // If the fetched remote doesn't contain $ref, just return it. Otherwise try bundling again.
          if (!containsRef(remote)) {
            dereferenced = remote;
          } else {
            dereferenced = await $RefParser.bundle(remote, options);
          }
        } catch (e2) {
          // If bundling fails again, fall back to returning the fetched remote if present
          if (fetchedRemote) {
            console.warn("Formatter: dereference fallback after bundling failed: returning fetched schema.");
            dereferenced = fetchedRemote;
          } else {
            throw e2;
          }
        }
      } else if (e && e.message && e.message.includes("Buffer is not defined") && fetchedRemote) {
        // If it's a Buffer error but we already had a fetched remote, fallback
        console.warn("Buffer is not defined error encountered; returning fetched remote schema without bundling.");
        dereferenced = fetchedRemote;
      } else {
        throw e;
      }
    }

    // Normalize after dereferencing (e.g. definitions -> $defs)
    // This ensures that the parser can resolve refs pointing to 'definitions' before we rename it.
    const normalized = normalizeSchemaForEditor(dereferenced as JSONSchema);

    return normalized;
    } catch (error) {
      // If we fetched a remote schema and the error is a Node 'Buffer' related error in a browser environment,
      // fallback to returning the fetched schema while warning instead of throwing a noisy error.
      if (fetchedRemote && error && (error as any).message && (error as any).message.includes("Buffer is not defined")) {
        console.warn("Dereferencing failed in browser due to Node-only resolver (Buffer). Returning fetched schema without dereferencing.");
        return fetchedRemote as JSONSchema;
      }

      // Otherwise, warn but return input schema to avoid exceptions bubbling up in the UI.
      console.warn("Failed to dereference schema:", (error as any)?.message ?? error);
      return schema as JSONSchema;
    }
}
