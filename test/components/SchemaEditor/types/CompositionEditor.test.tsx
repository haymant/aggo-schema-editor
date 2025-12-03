import { render, fireEvent, cleanup } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test, afterEach } from "node:test";
import React from "react";
import CompositionEditor from "../../../../src/components/SchemaEditor/types/CompositionEditor.tsx";

describe("CompositionEditor", () => {
  afterEach(cleanup);

  test("renders oneOf correctly", (t) => {
    const element = React.createElement(CompositionEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      schema: {
        oneOf: [
          { type: "string" },
          { type: "number" },
        ],
      },
    });
    const { container } = render(element);
    // Check if the text "One Of" is present in the rendered output
    // Note: The actual text might depend on translation, but assuming default is English or key is used
    // If translation returns key, it might be "oneOf" or similar.
    // Let's check for the presence of the dropdown or some indicator.
    // Based on CompositionEditor.tsx, it renders a SchemaField for each item.
    // And a button to add new item.
    
    // Let's just check if it renders without crashing for now, and maybe check for some class names or structure.
    // Or check if the snapshot matches (if I can get snapshot working).
    
    // Since snapshot is failing, I'll just check if container has child nodes.
    t.assert.ok(container.firstChild);
    // And maybe check if it contains the text "string" and "number" which are the types of the items.
    // But SchemaField might not render the type name directly if it's a complex editor.
    // However, TypeDropdown renders the type name.
    
    // Let's check if the container HTML contains "string" and "number"
    t.assert.match(container.innerHTML, /Text/);
    t.assert.match(container.innerHTML, /Number/);
  });

  test("renders anyOf correctly", (t) => {
    const element = React.createElement(CompositionEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      schema: {
        anyOf: [
          { type: "string" },
          { type: "number" },
        ],
      },
    });
    const { container } = render(element);
    t.assert.ok(container.firstChild);
    t.assert.match(container.innerHTML, /Text/);
    t.assert.match(container.innerHTML, /Number/);
  });

  test("renders allOf correctly", (t) => {
    const element = React.createElement(CompositionEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      schema: {
        allOf: [
          { type: "string" },
          { type: "number" },
        ],
      },
    });
    const { container } = render(element);
    t.assert.ok(container.firstChild);
    t.assert.match(container.innerHTML, /Text/);
    t.assert.match(container.innerHTML, /Number/);
  });

  test("adds new item correctly", (t) => {
    const onChange = t.mock.fn();
    const element = React.createElement(CompositionEditor, {
      readOnly: false,
      onChange,
      depth: 0,
      schema: {
        oneOf: [
          { type: "string" },
        ],
      },
    });
    const { getByText } = render(element);
    
    const addButton = getByText("Add Option");
    fireEvent.click(addButton);
    
    t.assert.strictEqual(onChange.mock.callCount(), 1);
    const newSchema = onChange.mock.calls[0].arguments[0];
    t.assert.strictEqual(newSchema.oneOf.length, 2);
    t.assert.strictEqual(newSchema.oneOf[1].type, "string"); // Default new item type
  });
});
