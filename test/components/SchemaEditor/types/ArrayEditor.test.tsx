import { render } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import React from "react";
import ArrayEditor from "../../../../src/components/SchemaEditor/types/ArrayEditor.tsx";

describe("ArrayEditor", () => {
  test("write mode does show constraints", (t) => {
    const element = React.createElement(ArrayEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
      schema: {
        type: "array",
        items: {
          type: "string",
        },
      },
    });
    const { container } = render(element);
    t.assert.match(container.innerHTML, /input/);
  });
  test("read-only mode doesn't show constraints", (t) => {
    const element = React.createElement(ArrayEditor, {
      readOnly: true,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
      schema: {
        type: "array",
        items: {
          type: "string",
        },
      },
    });
    const { container } = render(element);
    t.assert.match(container.innerHTML, /Item Type/i);
  });

  test("shows ref name for ref items", async (t) => {
    const element = React.createElement(ArrayEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
      schema: {
        type: "array",
        items: {
          $ref: "#/$defs/Place"
        },
      },
    });
    const { findByText } = render(element);
    await findByText(/Ref: Place/);
  });
});
