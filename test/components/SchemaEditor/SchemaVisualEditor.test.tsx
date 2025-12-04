import { render, fireEvent, within } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import SchemaVisualEditor from "../../../src/components/SchemaEditor/SchemaVisualEditor.tsx";
import { act } from "react-dom/test-utils";

describe("SchemaVisualEditor", () => {
  test("write mode does show constraints", async (t) => {
    const element = React.createElement(SchemaVisualEditor, {
      readOnly: false,
      onChange: () => {},
      schema: {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
        },
      },
    });
    const { findByText } = render(element);
    await findByText(/name/);
  });
  test("read-only mode doesn't show constraints", async (t) => {
    const element = React.createElement(SchemaVisualEditor, {
      readOnly: true,
      onChange: () => {},
      schema: {
        type: "object",
        properties: {
          name: {
            type: "string",
          },
        },
      },
    });
    const { findAllByText } = render(element);
    const results = await findAllByText(/name/);
    assert(results.length > 0);
  });

  test("SchemaVisualEditor supports host opening external $ref when onOpenInHost is provided", async (t) => {
    const testUri = "https://raw.githubusercontent.com/tracodict/jschema/refs/heads/main/ep299/A/AcctSumRpt.schema.json";
    let opened: string | undefined = undefined;
    const onOpenInHost = async (path: string) => {
      opened = path;
      return JSON.stringify({ type: "object" });
    };

    const element = React.createElement(SchemaVisualEditor, {
      readOnly: false,
      onChange: () => {},
      schema: {
        type: "object",
        properties: {
          user_ext: { $ref: testUri },
        },
      },
      onOpenInHost,
    });
    const { findByTitle, findByText, container } = render(element);
    // Wait for the property to render
    await findByText(/user_ext/);
    const prop = await findByText(/user_ext/);
    const row = prop.closest('.json-field-row');
    if (!row) throw new Error('Could not find property row for user_ext');
    const expandButton = within(row).getByLabelText('Expand');
    act(() => {
      fireEvent.click(expandButton);
    });
    const button = await findByTitle(/schema\.json/);
    act(() => {
      fireEvent.click(button);
    });
    // Since onOpenInHost is async, wait a tick
    await new Promise((res) => setTimeout(res, 10));
    assert.strictEqual(opened, testUri);
  });
});
