import { render, fireEvent, within, waitFor } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import React from "react";
import { SchemaEditorContext } from "../../../src/components/SchemaEditor/SchemaEditorContext.tsx";
import SchemaVisualEditor from "../../../src/components/SchemaEditor/SchemaVisualEditor.tsx";
import type { JSONSchema } from "../../../src/types/jsonSchema.ts";
import assert from "node:assert/strict";

describe("SchemaVisualEditor with external host context", () => {
  test("root schema changes call updateExternalSchema instead of onChange", async () => {
    const externalSchema: JSONSchema = { type: "object", properties: { name: { type: "string" } } };
    let updateCalled = false;
    const updateExternalSchema = (id: string, schema: JSONSchema) => {
      updateCalled = true;
    };
    let onChangeCalled = false;
    const onChange = (schema: JSONSchema) => {
      onChangeCalled = true;
    };

    const contextValue = {
      definitions: {},
      updateDefinition: () => {},
      removeDefinition: () => {},
      renameDefinition: () => {},
      rootSchema: externalSchema,
      externalSchemas: [],
      addExternalSchema: () => {},
      removeExternalSchema: () => {},
      updateExternalSchema,
      openExternalSchema: async () => {},
      openLocalFile: async () => {},
      baseFilePath: "file:///tmp/external.json",
    } as any;

    const { container, findByText, findByLabelText } = render(
      React.createElement(SchemaEditorContext.Provider, { value: contextValue },
        React.createElement(SchemaVisualEditor, { schema: externalSchema, readOnly: false, onChange }),
      ),
    );

    // Edit existing property name - ensure this triggers updateExternalSchema
    // Ensure we are indeed in the external context by checking the breadcrumb filename
    await within(container).findByText('external.json');
    // Toggle required on the property to trigger a root schema change
    const requiredButton = await within(container).findByRole('button', { name: /Required|Optional/ });
    fireEvent.click(requiredButton);

    // After toggling, ensure updateExternalSchema was called and onChange was not
    await waitFor(() => assert.strictEqual(updateCalled, true));
    assert.strictEqual(onChangeCalled, false);
  });
});
