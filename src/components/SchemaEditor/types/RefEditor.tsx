import { Edit2, Link } from "lucide-react";
import React from "react";
import { Badge } from "../../../components/ui/badge.tsx";
import { Button } from "../../../components/ui/button.tsx";
import { Input } from "../../../components/ui/input.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
  SelectLabel,
} from "../../../components/ui/select.tsx";
import { useSchemaEditor, useSchemaNavigation } from "../SchemaEditorContext.tsx";
import type { JSONSchema } from "../../../types/jsonSchema.ts";

interface RefEditorProps {
  refName?: string;
  schema?: JSONSchema;
  onChange?: (schema: JSONSchema) => void;
  readOnly?: boolean;
}

const RefEditor: React.FC<RefEditorProps> = ({ refName: propRefName, schema, onChange, readOnly }) => {
  const context = useSchemaEditor();
  const navigation = useSchemaNavigation();

  const currentRef = typeof schema === "object" ? schema.$ref : undefined;
  const [customRef, setCustomRef] = React.useState(currentRef ?? "");
  React.useEffect(() => {
    setCustomRef(currentRef ?? "");
  }, [currentRef]);
  // Use propRefName if available (legacy/simple mode), otherwise derive from schema
  const refName = propRefName || (currentRef ? currentRef.split("/").pop() : undefined);

  if (!context) {
    // Fallback if no context (e.g. tests)
    return <Badge variant="secondary">Ref: {refName}</Badge>;
  }

  const { definitions, rootSchema, externalSchemas } = context;
  const definitionSchema = refName ? definitions[refName] : undefined;
  const definitionNames = Object.keys(definitions);
  const defsKey = (rootSchema as any).definitions ? "definitions" : "$defs";

  // Determine the selected value for the dropdown
  // If we have a full ref, use it. If we only have a name (propRefName), assume local.
  const selectedValue = currentRef || (propRefName ? `#/${defsKey}/${propRefName}` : undefined);

  // navigate function is available on the context directly

  const handleRefChange = (newRef: string) => {
    if (onChange) {
      onChange({ $ref: newRef });
    }
  };

  const handleCustomRefSubmit = () => {
    const value = customRef.trim();
    if (!value) {
      return;
    }
    handleRefChange(value);
  };

  const handleCustomKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      handleCustomRefSubmit();
    }
  };

  const renderCustomInput = () => (
    <div className="flex w-full max-w-md gap-2">
      <Input
        value={customRef}
        onChange={(event) => setCustomRef(event.target.value)}
        onKeyDown={handleCustomKeyDown}
        placeholder="Paste reference URL or path"
      />
      <Button
        type="button"
        variant="secondary"
        disabled={!customRef.trim()}
        onClick={handleCustomRefSubmit}
      >
        Use Reference
      </Button>
    </div>
  );

  if (!refName && onChange) {
     return (
       <div className="flex w-full max-w-md flex-col gap-2">
         <Select onValueChange={handleRefChange}>
           <SelectTrigger className="w-full">
             <SelectValue placeholder="Select definition" />
           </SelectTrigger>
           <SelectContent>
             <SelectGroup>
               <SelectLabel>Local Definitions</SelectLabel>
               {definitionNames.map((name) => (
                 <SelectItem key={name} value={`#/${defsKey}/${name}`}>
                   {name}
                 </SelectItem>
               ))}
             </SelectGroup>
             {externalSchemas && externalSchemas.length > 0 && (
               <SelectGroup>
                 <SelectLabel>External Schemas</SelectLabel>
                 {externalSchemas.map((ext) => (
                   <SelectItem key={ext.id} value={ext.id}>
                     {ext.id}
                   </SelectItem>
                 ))}
               </SelectGroup>
             )}
           </SelectContent>
         </Select>
         {renderCustomInput()}
       </div>
     );
  }

  if (!refName) {
      return <Badge variant="outline">No Reference</Badge>;
  }

  return (
    <div className="flex w-full max-w-xl flex-col gap-2">
      <div className="flex items-center gap-2">
        {onChange && !readOnly ? (
           <Select value={selectedValue} onValueChange={handleRefChange}>
             <SelectTrigger className="h-8 w-auto min-w-[160px]">
               <div className="flex items-center gap-2">
                  <Link size={12} className="text-muted-foreground" />
                  <span className="truncate max-w-[200px]">{refName || currentRef}</span>
               </div>
             </SelectTrigger>
             <SelectContent>
               <SelectGroup>
                 <SelectLabel>Local Definitions</SelectLabel>
                 {definitionNames.map((name) => (
                   <SelectItem key={name} value={`#/${defsKey}/${name}`}>
                     {name}
                   </SelectItem>
                 ))}
               </SelectGroup>
               {externalSchemas && externalSchemas.length > 0 && (
                 <SelectGroup>
                   <SelectLabel>External Schemas</SelectLabel>
                   {externalSchemas.map((ext) => (
                     <SelectItem key={ext.id} value={ext.id}>
                       {ext.id}
                     </SelectItem>
                   ))}
                 </SelectGroup>
               )}
             </SelectContent>
           </Select>
        ) : (
          <Badge variant={definitionSchema ? "secondary" : "destructive"}>
              Ref: {refName} {definitionSchema ? "" : "(Missing)"}
          </Badge>
        )}
        
        {!readOnly && navigation && (definitionSchema || currentRef) && (
          <Button 
            variant="ghost" 
            size="icon" 
            className="h-6 w-6"
            onClick={(event) => {
              event.stopPropagation();
              // Determine what kind of ref this is
              if (definitionSchema) {
                // local definition
                navigation.navigate(refName!);
                return;
              }
              const ext = externalSchemas && externalSchemas.find(s => s.id === currentRef);
              const isUri = currentRef && /^(https?:|file:)/i.test(currentRef);
              const isRelative = currentRef && !isUri && currentRef.indexOf('/') !== -1;
              if (ext && navigation.openExternalSchema) {
                navigation.openExternalSchema(ext.id);
                return;
              }
              if (isUri && navigation.openExternalUri) {
                navigation.openExternalUri(currentRef!);
                return;
              }
              if (isRelative && navigation.openLocalFile) {
                navigation.openLocalFile(currentRef!);
                return;
              }
              // Fallback: try to navigate to name if present
              if (refName && navigation.navigate) {
                navigation.navigate(refName);
                return;
              }
            }}
            title={`Edit definition: ${refName}`}
          >
            <Edit2 size={12} />
          </Button>
        )}
      </div>

      {onChange && !readOnly && renderCustomInput()}
    </div>
  );
};

export default RefEditor;
