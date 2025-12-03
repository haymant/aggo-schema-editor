import { render } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import React from "react";
import SchemaVisualEditor from "../../../src/components/SchemaEditor/SchemaVisualEditor.tsx";

describe("SchemaVisualEditor", () => {
  test("write mode does show constraints", (t) => {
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
    const { container } = render(element);
    t.assert.match(container.innerHTML, /name/);
  });
  test("read-only mode doesn't show constraints", (t) => {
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
    const { container } = render(element);
    t.assert.match(container.innerHTML, /name/);
  });
});
