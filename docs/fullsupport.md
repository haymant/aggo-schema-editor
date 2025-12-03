# Execution Plan: Full JSON Schema Support & Migration

This plan outlines the steps to upgrade `aggo-schema-editor` to support JSON Schema draft-2020-12, implement missing visual editor features (including `$ref` resolution, `oneOf`/`anyOf`/`allOf`), add comprehensive unit tests, and replace the Monaco editor with a lightweight alternative.

## Phase 1: Default to Draft 2020-12 & Schema Migration

1.  **Update Schema Inference Default:**
    *   Modify `src/lib/schema-inference.ts` to set the default `$schema` to `https://json-schema.org/draft/2020-12/schema`.
2.  **Migrate Example Schema:**
    *   Update `demo/utils/schemaExample.ts` to use the 2020-12 draft URI.
    *   Rename `definitions` to `$defs`.
    *   Update all `$ref` paths from `#/definitions/...` to `#/$defs/...`.
    *   Add examples of new features (`oneOf`, `allOf`, `patternProperties`, etc.) to the example schema to showcase the new capabilities.
3.  **Verify Ajv Compatibility:**
    *   Ensure `src/utils/jsonValidator.ts` configures Ajv correctly for 2020-12 (Ajv v8+ supports this by default, but explicit configuration might be needed for strict mode or formats).

## Phase 2: Schema Dereferencing (Core Feature)

1.  **Install Dependencies:**
    *   `npm install @apidevtools/json-schema-ref-parser`
2.  **Create Dereference Utility:**
    *   Create `src/utils/schemaResolver.ts`.
    *   Implement `dereferenceSchema(schema: JSONSchema): Promise<JSONSchema>` using `@apidevtools/json-schema-ref-parser`.
    *   Implement `normalizeSchemaForEditor(schema: JSONSchema)` to handle backward compatibility (mapping `definitions` to `$defs` before dereferencing).
3.  **Integrate into Editor:**
    *   Update `src/components/SchemaEditor/JsonSchemaEditor.tsx` to asynchronously dereference the input `schema` prop.
    *   Store the `resolvedSchema` in state and pass it to `SchemaVisualEditor` and `JsonSchemaVisualizer`.
    *   Show a loading state while dereferencing.
4.  **Integrate into Validator:**
    *   Update `src/components/features/JsonValidator.tsx` (and `src/utils/jsonValidator.ts`) to dereference the schema before validation to ensure all external and internal refs are resolved.

## Phase 3: Visual Editor Features

1.  **`oneOf` / `anyOf` Support:**
    *   Create `src/components/SchemaEditor/types/OneOfEditor.tsx` (and `AnyOfEditor.tsx`).
    *   Implement a UI (dropdown or radio buttons) to switch between schema variants.
    *   Render the selected schema variant using `TypeEditor`.
    *   Update `src/components/SchemaEditor/TypeEditor.tsx` to detect `oneOf`/`anyOf` and render the appropriate editor.
2.  **`allOf` Support:**
    *   Create `src/components/SchemaEditor/types/AllOfEditor.tsx`.
    *   Implement logic to merge properties from all subschemas in `allOf`.
    *   Render the merged schema as a single object editor.
3.  **`patternProperties` & `additionalProperties`:**
    *   Update `src/components/SchemaEditor/types/ObjectEditor.tsx`.
    *   Add UI to define dynamic properties (key-value pairs) where keys match a pattern or are arbitrary (if `additionalProperties` is a schema).
    *   Validate property names against `propertyNames` schema if present.
4.  **Array Improvements:**
    *   Update `src/components/SchemaEditor/types/ArrayEditor.tsx` to handle tuple validation (arrays of schemas in `items`) if needed, though 2020-12 prefers `prefixItems`.
    *   Ensure array items that were `$ref`s (now dereferenced) render correctly as their resolved types (e.g., `Place` objects instead of text).

## Phase 4: Unit Tests

1.  **Dereference Tests:**
    *   Create `test/utils/schemaResolver.test.ts` to verify `dereferenceSchema` correctly resolves local and nested references.
2.  **Component Tests:**
    *   Create `test/components/SchemaEditor/OneOfEditor.test.tsx`.
    *   Create `test/components/SchemaEditor/AllOfEditor.test.tsx`.
    *   Update `test/components/SchemaEditor/types/ArrayEditor.test.tsx` to test resolved reference rendering.
3.  **Validation Tests:**
    *   Update `test/jsonValidator.test.js` to test validation against the new 2020-12 features and dereferenced schemas.

## Phase 5: Remove Monaco Editor

1.  **Create Replacement Component:**
    *   Create `src/components/ui/TextAreaEditor.tsx` using a simple `<textarea>` with basic styling to match the app theme.
2.  **Replace Usages:**
    *   Replace `Editor` from `@monaco-editor/react` in `src/components/features/JsonValidator.tsx` with `TextAreaEditor`.
    *   Replace `Editor` in `src/components/SchemaEditor/JsonSchemaVisualizer.tsx` with `TextAreaEditor`.
3.  **Cleanup:**
    *   Remove `src/hooks/use-monaco-theme.ts`.
    *   Uninstall `@monaco-editor/react` and `monaco-editor`.
    *   Verify build size reduction.

## Execution Start

I will begin by installing the necessary dependency and creating the dereference utility, then updating the example schema to showcase the new features.
