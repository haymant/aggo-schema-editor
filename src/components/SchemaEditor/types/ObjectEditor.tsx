import React from "react";
import { useTranslation } from "../../../hooks/use-translation.ts";
import {
  getSchemaProperties,
  removeObjectProperty,
  updateObjectProperty,
  updatePropertyRequired,
} from "../../../lib/schemaEditor.ts";
import type { NewField, ObjectJSONSchema, JSONSchema } from "../../../types/jsonSchema.ts";
import { asObjectSchema, isBooleanSchema } from "../../../types/jsonSchema.ts";
import AddFieldButton from "../AddFieldButton.tsx";
import { Button } from "../../ui/button.tsx";
import { Plus } from "lucide-react";
import SchemaPropertyEditor from "../SchemaPropertyEditor.tsx";
import SchemaField from "../SchemaField.tsx";
import type { TypeEditorProps } from "../TypeEditor.tsx";

const ObjectEditor: React.FC<TypeEditorProps> = ({
  schema,
  validationNode,
  onChange,
  depth = 0,
  readOnly = false,
}) => {
  const t = useTranslation();

  // Get object properties
  const properties = getSchemaProperties(schema);

  // Create a normalized schema object
  const normalizedSchema: ObjectJSONSchema = isBooleanSchema(schema)
    ? { type: "object", properties: {} }
    : { ...schema, type: "object", properties: schema.properties || {} };

  // Handle adding a new property
  const handleAddProperty = (newField: NewField) => {
    // Create field schema from the new field data
    const fieldSchema = {
      type: newField.type,
      description: newField.description || undefined,
      ...(newField.validation || {}),
    } as ObjectJSONSchema;

    // Add the property to the schema
    let newSchema = updateObjectProperty(
      normalizedSchema,
      newField.name,
      fieldSchema,
    );

    // Update required status if needed
    if (newField.required) {
      newSchema = updatePropertyRequired(newSchema, newField.name, true);
    }

    // Update the schema
    onChange(newSchema);
  };

  // Handle deleting a property
  const handleDeleteProperty = (propertyName: string) => {
    const newSchema = removeObjectProperty(normalizedSchema, propertyName);
    onChange(newSchema);
  };

  // Handle property name change
  const handlePropertyNameChange = (oldName: string, newName: string) => {
    if (oldName === newName) return;

    const property = properties.find((p) => p.name === oldName);
    if (!property) return;

    const propertySchemaObj = asObjectSchema(property.schema);

    // Add property with new name
    let newSchema = updateObjectProperty(
      normalizedSchema,
      newName,
      propertySchemaObj,
    );

    if (property.required) {
      newSchema = updatePropertyRequired(newSchema, newName, true);
    }

    newSchema = removeObjectProperty(newSchema, oldName);

    onChange(newSchema);
  };

  // Handle property required status change
  const handlePropertyRequiredChange = (
    propertyName: string,
    required: boolean,
  ) => {
    const newSchema = updatePropertyRequired(
      normalizedSchema,
      propertyName,
      required,
    );
    onChange(newSchema);
  };

  const handlePropertySchemaChange = (
    propertyName: string,
    propertySchema: ObjectJSONSchema,
  ) => {
    const newSchema = updateObjectProperty(
      normalizedSchema,
      propertyName,
      propertySchema,
    );
    onChange(newSchema);
  };

  // Handle conditional schemas (if/then/else)
  const handleConditionalChange = (key: "if" | "then" | "else", newSchema: JSONSchema) => {
    onChange({
      ...normalizedSchema,
      [key]: newSchema,
    });
  };

  const handleDeleteConditional = (key: "if" | "then" | "else") => {
    const newSchema = { ...normalizedSchema };
    delete newSchema[key];
    onChange(newSchema);
  };

  const hasConditional = normalizedSchema.if || normalizedSchema.then || normalizedSchema.else;

  const handleAddConditional = () => {
    const newSchema: ObjectJSONSchema = {
      ...normalizedSchema,
      if: { type: "object", properties: {} },
      then: { type: "object", properties: {} },
    };
    onChange(newSchema);
  };

  return (
    <div className="space-y-4">
      {/* Conditional Logic Section */}
      {hasConditional && (
        <div className="border rounded-md p-3 bg-muted/10 space-y-3">
          <h4 className="text-sm font-medium text-muted-foreground">Conditional Logic</h4>
          {normalizedSchema.if && (
            <div className="pl-2 border-l-2 border-blue-200">
              <SchemaField
                name="If"
                schema={normalizedSchema.if}
                readOnly={readOnly}
                onDelete={() => handleDeleteConditional("if")}
                onEdit={(field) => handleConditionalChange("if", field.validation || {})}
                depth={depth + 1}
              />
            </div>
          )}
          {normalizedSchema.then && (
            <div className="pl-2 border-l-2 border-green-200">
              <SchemaField
                name="Then"
                schema={normalizedSchema.then}
                readOnly={readOnly}
                onDelete={() => handleDeleteConditional("then")}
                onEdit={(field) => handleConditionalChange("then", field.validation || {})}
                depth={depth + 1}
              />
            </div>
          )}
          {normalizedSchema.else && (
            <div className="pl-2 border-l-2 border-orange-200">
              <SchemaField
                name="Else"
                schema={normalizedSchema.else}
                readOnly={readOnly}
                onDelete={() => handleDeleteConditional("else")}
                onEdit={(field) => handleConditionalChange("else", field.validation || {})}
                depth={depth + 1}
              />
            </div>
          )}
        </div>
      )}

      {properties.length > 0 ? (
        <div className="space-y-2">
          {properties.map((property) => (
            <SchemaPropertyEditor
              readOnly={readOnly}
              key={property.name}
              name={property.name}
              schema={property.schema}
              required={property.required}
              validationNode={validationNode?.children[property.name]}
              onDelete={() => handleDeleteProperty(property.name)}
              onNameChange={(newName) =>
                handlePropertyNameChange(property.name, newName)
              }
              onRequiredChange={(required) =>
                handlePropertyRequiredChange(property.name, required)
              }
              onSchemaChange={(schema) =>
                handlePropertySchemaChange(property.name, schema)
              }
              depth={depth}
            />
          ))}
        </div>
      ) : (
        !hasConditional && (
          <div className="text-sm text-muted-foreground italic p-2 text-center border rounded-md">
            {t.objectPropertiesNone}
          </div>
        )
      )}

      {!readOnly && (
        <div className="mt-4 flex items-center gap-3">
          <AddFieldButton onAddField={handleAddProperty} variant="secondary" />
          {!hasConditional && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleAddConditional}
              className="gap-2"
            >
              <Plus size={14} />
              Add Conditional
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

export default ObjectEditor;
