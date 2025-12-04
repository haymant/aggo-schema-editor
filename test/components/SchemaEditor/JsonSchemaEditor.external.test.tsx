import { render, fireEvent, within, waitFor } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import React from "react";
import JsonSchemaEditor from "../../../src/components/SchemaEditor/JsonSchemaEditor.tsx";
import assert from "node:assert/strict";

describe("JsonSchemaEditor external schema behavior", () => {
  test("breadcrumb shows filename for opened external schema", async () => {
    const testUri = "https://raw.githubusercontent.com/tracodict/jschema/refs/heads/main/ep299/A/AcctSumRpt.schema.json";
    // Mock network fetch so loader can successfully load the external schema
    (globalThis as any).fetch = async (url: string) => {
      return {
        ok: true,
        json: async () => ({ type: "object", properties: { x: { type: "string" } } }),
      };
    };
    let hostOpenCalled = false;
    const onOpenInHost = async (path: string) => {
      hostOpenCalled = true;
      return JSON.stringify({ type: "object", properties: { x: { type: "string" } } });
    };

    const { container } = render(
      React.createElement(JsonSchemaEditor, {
        schema: { type: "object", properties: { user_ext: { $ref: testUri } } },
        readOnly: false,
        setSchema: () => {},
        onOpenInHost,
      }),
    );

    // Wait for property to appear (deref completed) - find the property name button
    const propertyBtns = await within(container).findAllByRole('button', { name: /user_ext/ });
    // Expand the property by clicking the chevron (first button in the row)
    const expandBtn = propertyBtns[0]?.closest('.json-field-row')?.querySelector('button');
    if (expandBtn) fireEvent.click(expandBtn);
    // Wait for the RefEditor to render and find the edit button
    await waitFor(() => {
      const editBtn = document.querySelector('button[title*="AcctSumRpt.schema.json"]') as HTMLElement;
      if (!editBtn) throw new Error('Could not find inline edit button for AcctSumRpt.schema.json');
    });
    const editBtn = document.querySelector('button[title*="AcctSumRpt.schema.json"]') as HTMLElement;
    fireEvent.click(editBtn);
    // Wait for async openExternalSchema to complete and breadcrumb to show
    await waitFor(() => {
      const breadcrumbText = container.textContent || '';
      if (!breadcrumbText.includes('AcctSumRpt.schema.json')) {
        throw new Error('Breadcrumb not showing filename yet');
      }
    }, { timeout: 3000 });
  });

  test("editing external schema does not overwrite main schema", async () => {
    const testUri = "https://raw.githubusercontent.com/tracodict/jschema/refs/heads/main/ep299/A/AcctSumRpt.schema.json";
    let setSchemaCalled = false;
    const setSchema = () => { setSchemaCalled = true; };
    // Mock fetch for loader
    (globalThis as any).fetch = async (url: string) => {
      return {
        ok: true,
        json: async () => ({ type: "object", properties: { x: { type: "string" } } }),
      };
    };
    const onOpenInHost = async (path: string) => {
      return JSON.stringify({ type: "object", properties: { x: { type: "string" } } });
    };

    const { container } = render(
      React.createElement(JsonSchemaEditor, {
        schema: { type: "object", properties: { user_ext: { $ref: testUri } } },
        readOnly: false,
        setSchema,
        onOpenInHost,
      }),
    );

    // Wait for property to appear (deref completed) - find the property name button
    const propertyBtns = await within(container).findAllByRole('button', { name: /user_ext/ });
    // Expand the property by clicking the chevron (first button in the row)
    const expandBtn = propertyBtns[0]?.closest('.json-field-row')?.querySelector('button');
    if (expandBtn) fireEvent.click(expandBtn);
    // Wait for the RefEditor to render and find the edit button
    await waitFor(() => {
      const editBtn = document.querySelector('button[title*="AcctSumRpt.schema.json"]') as HTMLElement;
      if (!editBtn) throw new Error('Could not find inline edit button for AcctSumRpt.schema.json');
    });
    const editBtn = document.querySelector('button[title*="AcctSumRpt.schema.json"]') as HTMLElement;
    fireEvent.click(editBtn);

    // Wait for async openExternalSchema to complete and breadcrumb to show
    await waitFor(() => {
      const breadcrumbText = container.textContent || '';
      if (!breadcrumbText.includes('AcctSumRpt.schema.json')) {
        throw new Error('Breadcrumb not showing filename yet');
      }
    }, { timeout: 3000 });

    // Now edit the external schema by adding a new definition using the Add Definition button in the header
    // Use the first Add Definition button we can find since we're now in the external schema view
    const addDefinitionBtns = await within(container).findAllByText(/Add Definition/);
    const addDefinitionBtn = addDefinitionBtns[0] as HTMLElement;
    if (!addDefinitionBtn) throw new Error('Could not find Add Definition button');
    fireEvent.click(addDefinitionBtn);

    // setSchema should not have been called
    assert.strictEqual(setSchemaCalled, false);
  });
});

test("saving external remote schema uses temp buffer and calls onSaveInHost", async () => {
  const testUri = "https://example.com/ext.json";
  let setSchemaCalled = false;
  const setSchema = () => { setSchemaCalled = true; };
  const onOpenInHost = async (path: string) => {
    // return content and a buffer path
    return { content: JSON.stringify({ type: 'object', $defs: {} }), bufferPath: `temp:remote-${Math.random().toString(36).slice(2)}.json` } as any;
  };
  let saved: { id?: string; content?: string } = {};
  const onSaveInHost = async (path: string, content: string) => {
    saved = { id: path, content };
  };

  // Mock fetch in case loader is used, otherwise onOpenInHost will handle
  (globalThis as any).fetch = async (url: string) => ({ ok: true, json: async () => ({ type: 'object', $defs: {} }) });
  const { container } = render(
    React.createElement(JsonSchemaEditor, {
      schema: { type: "object", properties: { user_ext: { $ref: testUri } } },
      readOnly: false,
      setSchema,
      onOpenInHost,
      onSaveInHost,
    }),
  );

  // Wait for ref property to render, then expand the property and find edit button
  const propertyBtns = await within(container).findAllByRole('button', { name: /user_ext/ });
  // Expand the property by clicking the chevron (first button in the row)
  const expandBtn = propertyBtns[0]?.closest('.json-field-row')?.querySelector('button');
  if (expandBtn) fireEvent.click(expandBtn);
  // Wait for the RefEditor to render and find the edit button - title is based on $ref filename (ext.json)
  await waitFor(() => {
    const editBtn = document.querySelector('button[title*="ext.json"]') as HTMLElement;
    if (!editBtn) throw new Error('Could not find inline edit button for ext.json');
  });
  const editBtn = document.querySelector('button[title*="ext.json"]') as HTMLElement;
  fireEvent.click(editBtn);
  // Wait for async openExternalSchema to complete and breadcrumb to show
  await waitFor(() => {
    const breadcrumbText = container.textContent || '';
    if (!breadcrumbText.includes('ext.json')) {
      throw new Error('Breadcrumb not showing filename yet');
    }
  }, { timeout: 3000 });

  // Click Add Definition to modify content - use the first Add Definition button we can find
  const addBtnsRemote = await within(container).findAllByText(/Add Definition/);
  const addBtn = addBtnsRemote[0] as HTMLElement;
  if (!addBtn) throw new Error('Add Definition button not found in container');
  fireEvent.click(addBtn);

  // setSchema should not have been called
  assert.strictEqual(setSchemaCalled, false);

  // Now click Save - use findAllByText since there may be multiple (mobile/desktop)
  const saveBtns = await within(container).findAllByText(/Save/);
  const saveBtn = saveBtns[0] as HTMLElement;
  if (!saveBtn) throw new Error('Save button not found');
  fireEvent.click(saveBtn);
  // onSaveInHost should be called
  assert.strictEqual(typeof saved.id, 'string');
  assert.ok(saved.content && saved.content.length > 0);
});
test("saving external local file path calls onSaveInHost with same path and doesn't modify main schema", async () => {
  const testPath = "/tmp/user_ext.json";
  let setSchemaCalled = false;
  const setSchema = () => { setSchemaCalled = true; };
  const onOpenInHost = async (path: string) => {
    return { content: JSON.stringify({ type: 'object', $defs: {} }), bufferPath: path } as any;
  };
  let saved: { id?: string; content?: string } = {};
  const onSaveInHost = async (path: string, content: string) => {
    saved = { id: path, content };
  };

  // Mock fetch for loader to load local path if needed
  (globalThis as any).fetch = async (url: string) => ({ ok: true, json: async () => ({ type: 'object', $defs: {} }) });
  const { container } = render(
    React.createElement(JsonSchemaEditor, {
      schema: { type: "object", properties: { user_ext: { $ref: testPath } } },
      readOnly: false,
      setSchema,
      onOpenInHost,
      onSaveInHost,
    }),
  );

  // Wait for ref property to render, then expand the property and find edit button
  const propertyBtns = await within(container).findAllByRole('button', { name: /user_ext/ });
  // Expand the property by clicking the chevron (first button in the row)
  const expandBtn = propertyBtns[0]?.closest('.json-field-row')?.querySelector('button');
  if (expandBtn) fireEvent.click(expandBtn);
  // Wait for the RefEditor to render and find the edit button - title is based on $ref filename (user_ext.json)
  await waitFor(() => {
    const editBtnLocal = document.querySelector('button[title*="user_ext.json"]') as HTMLElement;
    if (!editBtnLocal) throw new Error('Could not find inline edit button for user_ext.json');
  });
  const editBtnLocal = document.querySelector('button[title*="user_ext.json"]') as HTMLElement;
  fireEvent.click(editBtnLocal);
  // Wait for async openExternalSchema to complete and breadcrumb to show
  await waitFor(() => {
    const breadcrumbText = container.textContent || '';
    if (!breadcrumbText.includes('user_ext.json')) {
      throw new Error('Breadcrumb not showing filename yet');
    }
  }, { timeout: 3000 });

  // Click Add Definition to modify content - use the first Add Definition button we can find
  const addBtnsLocal = await within(container).findAllByText(/Add Definition/);
  const addBtn = addBtnsLocal[0] as HTMLElement;
  if (!addBtn) throw new Error('Could not find Add Definition button in container');
  fireEvent.click(addBtn);

  // setSchema should not have been called
  assert.strictEqual(setSchemaCalled, false);

  // Now click Save - use findAllByText since there may be multiple (mobile/desktop)
  const saveBtns = await within(container).findAllByText(/Save/);
  const saveBtn = saveBtns[0] as HTMLElement;
  if (!saveBtn) throw new Error('Save button not found');
  fireEvent.click(saveBtn);
  // onSaveInHost should be called
  assert.strictEqual(saved.id, testPath);
  assert.ok(saved.content && saved.content.length > 0);
});
