import React, { lazy, Suspense } from "react";
import { getEditorSchemaType } from "../../lib/utils.ts";
import type { EditorSchemaType } from "../../types/editor.ts";
import type {
  JSONSchema,
  ObjectJSONSchema,
} from "../../types/jsonSchema.ts";
import { withObjectSchema } from "../../types/jsonSchema.ts";
import type { ValidationTreeNode } from "../../types/validation.ts";

// Lazy load specific type editors to avoid circular dependencies
const StringEditor = lazy(() => import("./types/StringEditor.tsx"));
const NumberEditor = lazy(() => import("./types/NumberEditor.tsx"));
const BooleanEditor = lazy(() => import("./types/BooleanEditor.tsx"));
const ObjectEditor = lazy(() => import("./types/ObjectEditor.tsx"));
const ArrayEditor = lazy(() => import("./types/ArrayEditor.tsx"));
const CompositionEditor = lazy(() => import("./types/CompositionEditor.tsx"));
const RefEditor = lazy(() => import("./types/RefEditor.tsx"));
const ConditionalEditor = lazy(() => import("./types/ConditionalEditor.tsx"));

export interface TypeEditorProps {
  schema: JSONSchema;
  readOnly: boolean;
  validationNode: ValidationTreeNode | undefined;
  onChange: (schema: ObjectJSONSchema) => void;
  depth?: number;
}

const TypeEditor: React.FC<TypeEditorProps> = ({
  schema,
  validationNode,
  onChange,
  depth = 0,
  readOnly = false,
}) => {
  const refName = withObjectSchema(schema, (s) => s.$ref?.split("/").pop(), undefined);

  if (refName) {
    return (
      <Suspense fallback={<div>Loading editor...</div>}>
        <RefEditor 
          refName={refName} 
          schema={schema}
          onChange={onChange}
          readOnly={readOnly} 
        />
      </Suspense>
    );
  }

  const type = withObjectSchema(
    schema,
    (s) => getEditorSchemaType(s),
    "string" as EditorSchemaType,
  );

  if (type === "ref") {
    return (
      <Suspense fallback={<div>Loading editor...</div>}>
        <RefEditor 
          schema={schema}
          onChange={onChange}
          readOnly={readOnly} 
        />
      </Suspense>
    );
  }

  return (
    <Suspense fallback={<div>Loading editor...</div>}>
      {type === "string" && (
        <StringEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {type === "number" && (
        <NumberEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {type === "integer" && (
        <NumberEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
          integer
        />
      )}
      {type === "boolean" && (
        <BooleanEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {type === "object" && (
        <ObjectEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {type === "array" && (
        <ArrayEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {(type === "oneOf" || type === "anyOf" || type === "allOf") && (
        <CompositionEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
      {type === "conditional" && (
        <ConditionalEditor
          readOnly={readOnly}
          schema={schema}
          onChange={onChange}
          depth={depth}
          validationNode={validationNode}
        />
      )}
    </Suspense>
  );
};

export default TypeEditor;
