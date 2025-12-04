import "global-jsdom/register";
import React from "react";
import { describe, test } from "node:test";
import { render, fireEvent } from "@testing-library/react";
import RefEditor from "../../../src/components/SchemaEditor/types/RefEditor.tsx";
import {
  SchemaEditorContext,
  type SchemaEditorContextType,
  SchemaNavigationContext,
} from "../../../src/components/SchemaEditor/SchemaEditorContext.tsx";
import type { JSONSchema } from "../../../src/types/jsonSchema.ts";

describe("RefEditor", () => {
  test("shows edit button for local definition and navigates", () => {
    const contextValue: SchemaEditorContextType = {
      definitions: { Name: { type: "object" } },
      updateDefinition: () => {},
      removeDefinition: () => {},
      renameDefinition: () => {},
      rootSchema: {},
      externalSchemas: [],
      addExternalSchema: () => {},
      removeExternalSchema: () => {},
    };

    const navigateCalls: string[] = [];
    const navigation = { navigate: (refName: string) => navigateCalls.push(refName) };

    const { container } = render(
      <SchemaEditorContext.Provider value={contextValue}>
        <SchemaNavigationContext.Provider value={navigation as any}>
          <RefEditor refName="Name" schema={{ $ref: "#/$defs/Name" }} onChange={() => {}} />
        </SchemaNavigationContext.Provider>
      </SchemaEditorContext.Provider>,
    );

    const button = container.querySelector('button[title="Edit definition: Name"]');
    if (!button) throw new Error('Expected edit button to be present');
    fireEvent.click(button);
    if (navigateCalls.length !== 1 || navigateCalls[0] !== "Name") throw new Error('Expected navigate to have been called for Name');
  });

  test("shows edit button for external URI and opens via navigation.openExternalUri", async () => {
    const testUri = "https://raw.githubusercontent.com/tracodict/jschema/refs/heads/main/ep299/A/AcctSumRpt.schema.json";
    const schema: JSONSchema = { $ref: testUri } as any;
    const contextValue: SchemaEditorContextType = {
      definitions: {},
      updateDefinition: () => {},
      removeDefinition: () => {},
      renameDefinition: () => {},
      rootSchema: {},
      externalSchemas: [{ id: testUri, schema: { type: "object" } }],
      addExternalSchema: () => {},
      removeExternalSchema: () => {},
    };

    let opened: string | undefined = undefined;
    const navigation = {
      navigate: (_: string) => {},
      openExternalUri: (uri: string) => { opened = uri; },
      openExternalSchema: (id: string) => { opened = id; },
    } as any;

    const { container } = render(
      <SchemaEditorContext.Provider value={contextValue}>
        <SchemaNavigationContext.Provider value={navigation}>
          <RefEditor schema={schema} onChange={() => {}} />
        </SchemaNavigationContext.Provider>
      </SchemaEditorContext.Provider>,
    );

    const button = container.querySelector('button[title*="schema.json"]');
    if (!button) throw new Error('Expected edit button to be present for external URI (schema.json)');
    fireEvent.click(button);
    if (opened !== testUri) throw new Error(`Expected openExternalUri/openExternalSchema to be called with ${testUri}, got ${opened}`);
  });

  test("shows edit button for relative path and calls openLocalFile", () => {
    const relPath = "./schemas/user.json";
    const contextValue: SchemaEditorContextType = {
      definitions: {},
      updateDefinition: () => {},
      removeDefinition: () => {},
      renameDefinition: () => {},
      rootSchema: {},
      externalSchemas: [],
      addExternalSchema: () => {},
      removeExternalSchema: () => {},
    };

    let opened: string | undefined = undefined;
    const navigation = {
      navigate: (_: string) => {},
      openLocalFile: (path: string) => { opened = path; },
    } as any;

    const { container } = render(
      <SchemaEditorContext.Provider value={contextValue}>
        <SchemaNavigationContext.Provider value={navigation}>
          <RefEditor schema={{ $ref: relPath } as any} onChange={() => {}} />
        </SchemaNavigationContext.Provider>
      </SchemaEditorContext.Provider>,
    );

    const button = container.querySelector('button[title*="user.json"]');
    if (!button) throw new Error('Expected edit button to be present for relative path (user.json)');
    fireEvent.click(button);
    if (opened !== relPath) throw new Error(`Expected openLocalFile to be called with ${relPath}, got ${opened}`);
  });
});
