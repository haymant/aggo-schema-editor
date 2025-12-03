import { Maximize2, Loader2 } from "lucide-react";
import {
  type FC,
  type MouseEvent as ReactMouseEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs.tsx";
import { useTranslation } from "../../hooks/use-translation.ts";
import { renameSchemaDefinition } from "../../lib/schemaEditor.ts";
import { cn } from "../../lib/utils.ts";
import type { JSONSchema } from "../../types/jsonSchema.ts";
import { dereferenceSchema } from "../../utils/schemaResolver.ts";
import { SchemaEditorContext, type ExternalSchema } from "./SchemaEditorContext.tsx";
import JsonSchemaVisualizer from "./JsonSchemaVisualizer.tsx";
import SchemaVisualEditor from "./SchemaVisualEditor.tsx";
import { SchemaSourceLoader } from "./SchemaSourceLoader.tsx";

/** @public */
export interface JsonSchemaEditorProps {
  schema?: JSONSchema;
  readOnly?: boolean;
  setSchema: (schema: JSONSchema) => void;
  className?: string;
}

/** @public */
const JsonSchemaEditor: FC<JsonSchemaEditorProps> = ({
  schema = { type: "object" },
  readOnly = false,
  setSchema,
  className,
}) => {
  const [internalSchema, setInternalSchema] = useState<JSONSchema>(schema);

  useEffect(() => {
    setInternalSchema(schema);
  }, [schema]);

  // Handle schema changes and propagate to parent if needed
  const handleSchemaChange = useCallback(
    (newSchema: JSONSchema) => {
      setInternalSchema(newSchema);
      setSchema(newSchema);
    },
    [setSchema],
  );

  const [externalSchemas, setExternalSchemas] = useState<ExternalSchema[]>([]);

  const addExternalSchema = (id: string, schema: JSONSchema) => {
    setExternalSchemas(prev => {
      if (prev.some(s => s.id === id)) return prev;
      return [...prev, { id, schema }];
    });
  };

  const removeExternalSchema = (id: string) => {
    setExternalSchemas(prev => prev.filter(s => s.id !== id));
  };

  const [baseFilePath, setBaseFilePath] = useState<string>("");
  const [loadMessage, setLoadMessage] = useState<string | null>(null);

  const handleLoadUrl = async (url: string) => {
    setBaseFilePath(url);
    // If it looks like a URL, try to fetch it
    if (url.startsWith("http://") || url.startsWith("https://")) {
        try {
            const response = await fetch(url);
                if (response.ok) {
                    const json = await response.json();
                    handleSchemaChange(json);
                    try {
                      const resolved = await dereferenceSchema(json, url);
                      // simple containsRef check
                      const containsRef = (obj: any): boolean => {
                        if (obj && typeof obj === "object") {
                          if ("$ref" in obj) return true;
                          for (const k of Object.keys(obj)) {
                            const v = obj[k];
                            if (containsRef(v)) return true;
                          }
                        }
                        return false;
                      };
                      if (containsRef(resolved)) {
                        setLoadMessage("Loaded schema, but some references couldn't be dereferenced in the browser (maybe blocked by CORS or local file references).");
                      } else {
                        setLoadMessage("Schema loaded and resolved.");
                      }
                    } catch (e) {
                      setLoadMessage("Loaded schema, but failed to resolve external references.");
                    }
                }
        } catch (e) {
            console.error("Failed to fetch schema", e);
        }
    }
  };

  const definitions =
    (internalSchema as any)?.$defs ||
    (internalSchema as any)?.definitions ||
    {};

  const updateDefinition = (name: string, newDef: JSONSchema) => {
    const newSchema = (typeof internalSchema === "object"
      ? { ...internalSchema }
      : internalSchema
        ? {}
        : { not: {} }) as any;
    const defsKey = newSchema.$defs ? "$defs" : "definitions";
    
    // Ensure definitions object exists
    if (!newSchema[defsKey]) {
        // Prefer $defs if creating new
        if (!newSchema.definitions) {
            newSchema.$defs = {};
            // Update key if we just created $defs
            if (defsKey === "definitions") {
                 // This branch shouldn't be reached if logic is correct, but for safety
            }
        }
    }
    
    // Re-evaluate key in case we created it
    const targetKey = newSchema.$defs ? "$defs" : "definitions";
    if (!newSchema[targetKey]) newSchema[targetKey] = {};

    newSchema[targetKey] = {
      ...newSchema[targetKey],
      [name]: newDef
    };
    handleSchemaChange(newSchema as JSONSchema);
  };

  const removeDefinition = (name: string) => {
    const newSchema = (typeof internalSchema === "object"
      ? { ...internalSchema }
      : internalSchema
        ? {}
        : { not: {} }) as any;

    const targetKey = newSchema.$defs ? "$defs" : "definitions";
    if (!newSchema[targetKey]) return;

    const { [name]: _removed, ...remaining } = newSchema[targetKey];
    newSchema[targetKey] = remaining;
    handleSchemaChange(newSchema as JSONSchema);
  };

  const renameDefinition = (oldName: string, newName: string) => {
    const updatedSchema = renameSchemaDefinition(
      internalSchema,
      oldName,
      newName,
    );
    if (updatedSchema !== internalSchema) {
      handleSchemaChange(updatedSchema);
    }
  };

  const t = useTranslation();

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [leftPanelWidth, setLeftPanelWidth] = useState(50); // percentage
  const [resolvedSchema, setResolvedSchema] = useState<JSONSchema | null>(null);
  const [isResolving, setIsResolving] = useState(false);
  const resizeRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);

  // Dereference schema when it changes
  useEffect(() => {
    let isMounted = true;

    const resolve = async () => {
      if (!internalSchema) {
        if (isMounted) setResolvedSchema(null);
        return;
      }

      setIsResolving(true);
      try {
        const resolved = await dereferenceSchema(internalSchema, baseFilePath);
        if (isMounted) {
          setResolvedSchema(resolved);
        }
      } catch (error) {
        console.error("Error resolving schema:", error);
        // Fallback to original schema if resolution fails
        if (isMounted) {
          setResolvedSchema(internalSchema);
        }
      } finally {
        if (isMounted) {
          setIsResolving(false);
        }
      }
    };

    resolve();

    return () => {
      isMounted = false;
    };
  }, [internalSchema, baseFilePath]);

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const fullscreenClass = isFullscreen
    ? "fixed inset-0 z-50 bg-background"
    : "";

  const handleMouseDown = (e: ReactMouseEvent) => {
    e.preventDefault();
    isDraggingRef.current = true;
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseMove = (e: MouseEvent) => {
    if (!isDraggingRef.current || !containerRef.current) return;

    const containerRect = containerRef.current.getBoundingClientRect();
    const newWidth =
      ((e.clientX - containerRect.left) / containerRect.width) * 100;

    // Limit the minimum and maximum width
    if (newWidth >= 20 && newWidth <= 80) {
      setLeftPanelWidth(newWidth);
    }
  };

  const handleMouseUp = () => {
    isDraggingRef.current = false;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  if (isResolving && !resolvedSchema) {
    return (
      <div className={cn("flex items-center justify-center h-[500px] w-full border rounded-md bg-secondary/10", className)}>
        <div className="flex flex-col items-center gap-2 text-muted-foreground">
          <Loader2 className="h-8 w-8 animate-spin" />
          <p>Resolving schema references...</p>
        </div>
      </div>
    );
  }

  // Use resolved schema for visual editor, but keep original for JSON view/editing if desired
  // For now, we pass resolved schema to visual editor so it can render fields correctly.
  // Note: Editing the resolved schema might be tricky if we want to save back to $ref structure.
  // For this implementation, we assume visual editing operates on the resolved structure.
  const schemaToRender = resolvedSchema || internalSchema;

  return (
    <SchemaEditorContext.Provider
      value={{
        definitions,
        updateDefinition,
        removeDefinition,
        renameDefinition,
        rootSchema: internalSchema,
        externalSchemas,
        addExternalSchema,
        removeExternalSchema,
      }}
    >
      <div
        className={cn(
          "json-editor-container w-full",
          fullscreenClass,
          className,
          "jsonjoy",
        )}
      >
        <SchemaSourceLoader onLoad={handleLoadUrl} currentBaseUrl={baseFilePath} statusMessage={loadMessage} />
        {/* For mobile screens - show as tabs */}
        <div className="block lg:hidden w-full">
        <Tabs defaultValue="visual" className="w-full">
          <div className="flex items-center justify-between px-4 py-3 border-b w-full">
            <h3 className="font-medium">{t.schemaEditorTitle}</h3>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleFullscreen}
                className="p-1.5 rounded-md hover:bg-secondary transition-colors"
                aria-label="Toggle fullscreen"
              >
                <Maximize2 size={16} />
              </button>
              <TabsList className="grid grid-cols-2 w-[200px]">
                <TabsTrigger value="visual">
                  {t.schemaEditorEditModeVisual}
                </TabsTrigger>
                <TabsTrigger value="json">
                  {t.schemaEditorEditModeJson}
                </TabsTrigger>
              </TabsList>
            </div>
          </div>

          <TabsContent
            value="visual"
            className={cn(
              "focus:outline-hidden w-full",
              isFullscreen ? "h-screen" : "h-[500px]",
            )}
          >
            <SchemaVisualEditor
              readOnly={readOnly}
              schema={schemaToRender}
              onChange={handleSchemaChange}
            />
          </TabsContent>

          <TabsContent
            value="json"
            className={cn(
              "focus:outline-hidden w-full",
              isFullscreen ? "h-screen" : "h-[500px]",
            )}
          >
            <JsonSchemaVisualizer
              schema={internalSchema}
              onChange={handleSchemaChange}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* For large screens - show side by side */}
      <div
        ref={containerRef}
        className={cn(
          "hidden lg:flex lg:flex-col w-full",
          isFullscreen ? "h-screen" : "h-[600px]",
        )}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b w-full shrink-0">
          <h3 className="font-medium">{t.schemaEditorTitle}</h3>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-1.5 rounded-md hover:bg-secondary transition-colors"
            aria-label={t.schemaEditorToggleFullscreen}
          >
            <Maximize2 size={16} />
          </button>
        </div>
        <div className="flex flex-row w-full grow min-h-0">
          <div
            className="h-full min-h-0"
            style={{ width: `${leftPanelWidth}%` }}
          >
            <SchemaVisualEditor
              readOnly={readOnly}
              schema={schemaToRender}
              onChange={handleSchemaChange}
            />
          </div>
          {/** biome-ignore lint/a11y/noStaticElementInteractions: What exactly does this div do? */}
          <div
            ref={resizeRef}
            className="w-1 bg-border hover:bg-primary cursor-col-resize shrink-0"
            onMouseDown={handleMouseDown}
          />
          <div
            className="h-full min-h-0"
            style={{ width: `${100 - leftPanelWidth}%` }}
          >
            <JsonSchemaVisualizer
              schema={internalSchema}
              onChange={handleSchemaChange}
            />
          </div>
        </div>
      </div>
      </div>
    </SchemaEditorContext.Provider>
  );
};

export default JsonSchemaEditor;
