import React, { lazy, Suspense } from "react";
import { Plus } from "lucide-react";
import { Button } from "../../ui/button.tsx";
import type { JSONSchema, ObjectJSONSchema } from "../../../types/jsonSchema.ts";
import { asObjectSchema } from "../../../types/jsonSchema.ts";
import SchemaField from "../SchemaField.tsx";
import { getEditorSchemaType } from "../../../lib/utils.ts";
import type { ValidationTreeNode } from "../../../types/validation.ts";

const ObjectEditor = lazy(() => import("./ObjectEditor.tsx"));

interface CompositionEditorProps {
  schema: JSONSchema;
  onChange: (schema: ObjectJSONSchema) => void;
  readOnly: boolean;
  depth?: number;
  validationNode?: ValidationTreeNode;
}

const CompositionEditor: React.FC<CompositionEditorProps> = ({
  schema,
  onChange,
  readOnly,
  depth = 0,
  validationNode,
}) => {
  const objectSchema = asObjectSchema(schema);
  const type = getEditorSchemaType(objectSchema);
  
  if (type !== "oneOf" && type !== "anyOf" && type !== "allOf") {
    return null;
  }

  const subSchemas = (objectSchema[type] as JSONSchema[]) || [];
  const hasProperties = objectSchema.properties && Object.keys(objectSchema.properties).length > 0;

  const handleAddSchema = () => {
    const newSubSchemas = [...subSchemas, { type: "string" }];
    onChange({
      ...objectSchema,
      [type]: newSubSchemas,
    });
  };

  const handleDeleteSchema = (index: number) => {
    const newSubSchemas = subSchemas.filter((_, i) => i !== index);
    onChange({
      ...objectSchema,
      [type]: newSubSchemas,
    });
  };

  const handleEditSchema = (index: number, newSchema: JSONSchema) => {
    const newSubSchemas = [...subSchemas];
    newSubSchemas[index] = newSchema;
    onChange({
      ...objectSchema,
      [type]: newSubSchemas,
    });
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

      <div className="flex flex-col gap-2">
        <h4 className="text-sm font-medium text-muted-foreground capitalize">{type} Options</h4>
        <div className="flex flex-col gap-2 pl-4 border-l-2 border-muted">
          {subSchemas.map((subSchema, index) => (
            <div key={index} className="relative group">
              <SchemaField
                name={`Option ${index + 1}`}
                schema={subSchema}
                readOnly={readOnly}
                onDelete={() => handleDeleteSchema(index)}
                onEdit={(field) => handleEditSchema(index, field.validation || {})}
                depth={depth + 1}
              />
            </div>
          ))}
        </div>
      </div>
      
      {!readOnly && (
        <Button
          variant="outline"
          size="sm"
          onClick={handleAddSchema}
          className="w-fit gap-2"
        >
          <Plus size={14} />
          Add Option
        </Button>
      )}
    </div>
  );
};

export default CompositionEditor;
