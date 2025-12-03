import React, { lazy, Suspense } from "react";
import type { JSONSchema, ObjectJSONSchema } from "../../../types/jsonSchema.ts";
import { asObjectSchema } from "../../../types/jsonSchema.ts";
import SchemaField from "../SchemaField.tsx";
import type { ValidationTreeNode } from "../../../types/validation.ts";

const ObjectEditor = lazy(() => import("./ObjectEditor.tsx"));

interface ConditionalEditorProps {
  schema: JSONSchema;
  onChange: (schema: ObjectJSONSchema) => void;
  readOnly: boolean;
  depth?: number;
  validationNode?: ValidationTreeNode;
}

const ConditionalEditor: React.FC<ConditionalEditorProps> = ({
  schema,
  onChange,
  readOnly,
  depth = 0,
  validationNode,
}) => {
  const objectSchema = asObjectSchema(schema);
  const hasProperties = objectSchema.properties && Object.keys(objectSchema.properties).length > 0;

  const handleSchemaChange = (key: "if" | "then" | "else", newSchema: JSONSchema) => {
    onChange({
      ...objectSchema,
      [key]: newSchema,
    });
  };

  const handleDeleteSchema = (key: "if" | "then" | "else") => {
    const newSchema = { ...objectSchema };
    delete newSchema[key];
    onChange(newSchema);
  };

  return (
    <div className="flex flex-col gap-4 mt-2">
      {/* Render properties if they exist (mixed schema) */}
      {hasProperties && (
        <div className="border-b pb-4 mb-2">
          <h4 className="text-sm font-medium mb-2 text-muted-foreground">Properties</h4>
          <Suspense fallback={<div>Loading properties...</div>}>
            <ObjectEditor
              schema={schema}
              onChange={onChange}
              readOnly={readOnly}
              depth={depth}
              validationNode={validationNode}
            />
          </Suspense>
        </div>
      )}

      <div className="flex flex-col gap-4 pl-4 border-l-2 border-teal-100">
        {objectSchema.if && (
          <div className="relative group">
            <div className="text-xs font-bold text-teal-600 mb-1 uppercase">If</div>
            <SchemaField
              name="Condition"
              schema={objectSchema.if}
              readOnly={readOnly}
              onDelete={() => handleDeleteSchema("if")}
              onEdit={(field) => handleSchemaChange("if", field.validation || {})}
              depth={depth + 1}
            />
          </div>
        )}

        {objectSchema.then && (
          <div className="relative group">
            <div className="text-xs font-bold text-teal-600 mb-1 uppercase">Then</div>
            <SchemaField
              name="Result"
              schema={objectSchema.then}
              readOnly={readOnly}
              onDelete={() => handleDeleteSchema("then")}
              onEdit={(field) => handleSchemaChange("then", field.validation || {})}
              depth={depth + 1}
            />
          </div>
        )}

        {objectSchema.else && (
          <div className="relative group">
            <div className="text-xs font-bold text-teal-600 mb-1 uppercase">Else</div>
            <SchemaField
              name="Alternative"
              schema={objectSchema.else}
              readOnly={readOnly}
              onDelete={() => handleDeleteSchema("else")}
              onEdit={(field) => handleSchemaChange("else", field.validation || {})}
              depth={depth + 1}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default ConditionalEditor;
