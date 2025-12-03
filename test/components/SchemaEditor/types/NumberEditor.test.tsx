import { render } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test } from "node:test";
import React from "react";
import NumberEditor from "../../../../src/components/SchemaEditor/types/NumberEditor.tsx";

describe("NumberEditor", () => {
  test("write mode does show constraints", (t) => {
    const element = React.createElement(NumberEditor, {
      readOnly: false,
      onChange: () => {},
      schema: {
        type: "number",
      },
    });
    const { container } = render(element);
    t.assert.match(container.innerHTML, /input/);
  });
  test("read-only mode doesn't show constraints", (t) => {
    const element = React.createElement(NumberEditor, {
      readOnly: true,
      onChange: () => {},
      schema: {
        type: "number",
      },
    });
    const { container } = render(element);
    t.assert.match(container.innerHTML, /No constraint/i);
  });
});
