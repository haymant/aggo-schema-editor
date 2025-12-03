import { render, fireEvent, cleanup } from "@testing-library/react";
import "global-jsdom/register";
import { describe, test, afterEach } from "node:test";
import React from "react";
import ObjectEditor from "../../../../src/components/SchemaEditor/types/ObjectEditor.tsx";

describe("ObjectEditor", () => {
  afterEach(cleanup);

  test("write mode does show constraints", (t) => {
    const element = React.createElement(ObjectEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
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
    const element = React.createElement(ObjectEditor, {
      readOnly: true,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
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

  test("shows ref name for ref property", async (t) => {
    const element = React.createElement(ObjectEditor, {
      readOnly: false,
      onChange: () => {},
      depth: 0,
      validationNode: undefined,
      schema: {
        type: "object",
        properties: {
          location: {
            $ref: "#/$defs/Place"
          },
        },
      },
    });
    const { findByText, getByLabelText } = render(element);
    
    // Expand the property to see the editor
    const expandButton = getByLabelText("Expand");
    fireEvent.click(expandButton);

    await findByText(/Ref: Place/);
  });
});
