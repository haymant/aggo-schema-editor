import { Badge } from "../ui/badge.tsx";
import { Button } from "../ui/button.tsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog.tsx";
import { Input } from "../ui/input.tsx";
import { Label } from "../ui/label.tsx";
import { ChevronRight, FileJson, Home, Pencil, Plus, Trash2 } from "lucide-react";
import { type FC, useCallback, useEffect, useMemo, useRef, useState } from "react";

import { renameSchemaDefinition } from "../../lib/schemaEditor.ts";
import { cn } from "../../lib/utils.ts";
import type { JSONSchema } from "../../types/jsonSchema.ts";
import {
  SchemaEditorContext,
  SchemaNavigationContext,
  type SchemaEditorContextType,
  useSchemaEditor,
} from "./SchemaEditorContext.tsx";
import TypeEditor from "./TypeEditor.tsx";

type DefinitionsMap = Record<string, JSONSchema>;

const extractDefinitions = (schema: JSONSchema): DefinitionsMap => {
  if (schema && typeof schema === "object") {
    const obj = schema as Record<string, unknown>;
    return (obj.$defs || obj.definitions || {}) as DefinitionsMap;
  }
  return {};
};

const prepareEditableSchema = (schema: JSONSchema) => {
  if (schema && typeof schema === "object") {
    const draft: Record<string, unknown> = { ...schema };

    if (draft.$defs) {
      draft.$defs = { ...(draft.$defs as DefinitionsMap) };
      return { draft, defsKey: "$defs" as const };
    }

    if (draft.definitions) {
      draft.definitions = { ...(draft.definitions as DefinitionsMap) };
      return { draft, defsKey: "definitions" as const };
    }

    draft.$defs = {};
    return { draft, defsKey: "$defs" as const };
  }

  return {
    draft: { type: "object", $defs: {} } as Record<string, unknown>,
    defsKey: "$defs" as const,
  };
};

/** @public */
export interface SchemaVisualEditorProps {
  schema: JSONSchema;
  readOnly: boolean;
  onChange: (schema: JSONSchema) => void;
  // Optional host integration hook: return content or void if host manages its own UI
  onOpenInHost?: (path: string) => Promise<string | JSONSchema | void>;
  onSaveInHost?: (path: string, content: string) => Promise<void>;
}

/** @public */
const SchemaVisualEditor: FC<SchemaVisualEditorProps> = ({
  schema,
  readOnly,
  onChange,
  onOpenInHost,
  onSaveInHost,
}) => {
  const parentContext = useSchemaEditor();
  const hasExternalContext = Boolean(parentContext);

  const [localRootSchema, setLocalRootSchema] = useState<JSONSchema>(schema);
  const [externalSchemas, setExternalSchemas] = useState<Array<{id:string; schema:JSONSchema}>>([]);
  const [baseFilePath, setBaseFilePath] = useState<string | undefined>(undefined);
  const hostOpenerRef = useRef<((path:string) => Promise<string|JSONSchema|void>)|null>(null);
  const hostSaverRef = useRef<((path:string, content:string) => Promise<void>)|null>(null);

  useEffect(() => {
    if (!hasExternalContext) {
      setLocalRootSchema(schema);
    }
  }, [schema, hasExternalContext]);

  // Setup a default VS Code webview bridge if onOpenInHost isn't provided
  useEffect(() => {
    if (onOpenInHost) return;
    try {
      const anyWindow = window as any;
      const acquire = typeof anyWindow !== 'undefined' && typeof anyWindow.acquireVsCodeApi === 'function' ? anyWindow.acquireVsCodeApi() : null;
      if (!acquire) return;
      const vscodeApi = acquire;
      const pending: Record<string, (content: string) => void> = {};
      const onMessage = (event: MessageEvent) => {
        const data = event.data;
        if (data?.command === 'openFileResponse' && data.id && pending[data.id]) {
          pending[data.id](data.content);
          delete pending[data.id];
        }
      };
      window.addEventListener('message', onMessage);
      hostOpenerRef.current = (path: string) => {
        const id = Math.random().toString(36).slice(2);
        return new Promise((resolve) => {
          pending[id] = (content: string) => resolve(content);
          vscodeApi.postMessage({ command: 'openFile', path, id });
        });
      };
      hostSaverRef.current = (path: string, content: string) => {
        const id = Math.random().toString(36).slice(2);
        vscodeApi.postMessage({ command: 'saveFile', path, id, content });
        return Promise.resolve();
      };
      return () => window.removeEventListener('message', onMessage);
    } catch (e) {
      // ignore
    }
  }, [onOpenInHost]);

  const baseSchema = hasExternalContext ? schema : localRootSchema;

  const applyDefinitionUpdate = useCallback(
    (updater: (defs: DefinitionsMap) => DefinitionsMap) => {
      if (hasExternalContext) {
        return;
      }
      setLocalRootSchema((prev) => {
        const { draft, defsKey } = prepareEditableSchema(prev);
        const existing = (draft[defsKey] as DefinitionsMap) || {};
        const updatedDefs = updater(existing);
        const nextSchema = {
          ...draft,
          [defsKey]: updatedDefs,
        } as JSONSchema;

        onChange(nextSchema);
        return nextSchema;
      });
    },
    [hasExternalContext, onChange],
  );

  const updateDefinitionFallback = useCallback(
    (name: string, definition: JSONSchema) => {
      applyDefinitionUpdate((defs) => ({
        ...defs,
        [name]: definition,
      }));
    },
    [applyDefinitionUpdate],
  );

  const removeDefinitionFallback = useCallback(
    (name: string) => {
      applyDefinitionUpdate((defs) => {
        const { [name]: _removed, ...rest } = defs;
        return rest;
      });
    },
    [applyDefinitionUpdate],
  );

  const renameDefinitionFallback = useCallback(
    (oldName: string, newName: string) => {
      if (hasExternalContext) {
        return;
      }
      setLocalRootSchema((prev) => {
        const nextSchema = renameSchemaDefinition(prev, oldName, newName);
        if (nextSchema === prev) {
          return prev;
        }
        onChange(nextSchema);
        return nextSchema;
      });
    },
    [hasExternalContext, onChange],
  );

  const fallbackContext = useMemo<SchemaEditorContextType | null>(() => {
    if (hasExternalContext) {
      return null;
    }
    const addExternal = (id: string, schema: JSONSchema) => {
      setExternalSchemas((prev) => {
        if (prev.some((s) => s.id === id)) return prev;
        return [...prev, { id, schema }];
      });
    };
    const removeExternal = (id: string) => {
      setExternalSchemas((prev) => prev.filter((s) => s.id !== id));
    };
    const updateExternal = (id: string, schema: JSONSchema) => {
      setExternalSchemas((prev) => prev.map((s) => (s.id === id ? { id, schema } : s)));
      if (baseFilePath === id) handleRootSchemaChange(schema);
    };

    return {
      definitions: extractDefinitions(localRootSchema),
      updateDefinition: updateDefinitionFallback,
      removeDefinition: removeDefinitionFallback,
      renameDefinition: renameDefinitionFallback,
      rootSchema: localRootSchema,
      baseFilePath,
      externalSchemas,
      addExternalSchema: addExternal,
      removeExternalSchema: removeExternal,
      updateExternalSchema: updateExternal,
      saveExternalSchema: async (id: string, content: JSONSchema) => {
        const contentStr = JSON.stringify(content, null, 2);
        if (typeof onSaveInHost === 'function') {
          await onSaveInHost(id, contentStr);
          return;
        }
        if (hostSaverRef.current) {
          await hostSaverRef.current(id, contentStr);
          return;
        }
      },
      openExternalSchema: async (id: string) => {
        const existing = externalSchemas.find((s) => s.id === id);
        if (existing) {
          setBaseFilePath(id);
          handleRootSchemaChange(existing.schema);
          return;
        }
        // Try host opener first
        if (onOpenInHost) {
          const res = await onOpenInHost(id);
          if (res) {
            try {
              const parsed = typeof res === "string" ? JSON.parse(res) : res;
              addExternal(id, parsed as JSONSchema);
              setBaseFilePath(id);
              handleRootSchemaChange(parsed as JSONSchema);
              return;
            } catch (_e) {
              // ignore parse
            }
          }
        } else if (hostOpenerRef.current) {
          const res = await hostOpenerRef.current(id);
          if (res) {
            try {
              const parsed = typeof res === "string" ? JSON.parse(res) : res;
              addExternal(id, parsed as JSONSchema);
              setBaseFilePath(id);
              handleRootSchemaChange(parsed as JSONSchema);
              return;
            } catch (_e) {
              // ignore parse
            }
          }
        }
        // fallback fetch
        try {
          const response = await fetch(id);
          if (response.ok) {
            const json = await response.json();
            addExternal(id, json);
            setBaseFilePath(id);
            handleRootSchemaChange(json);
          }
        } catch (_e) {
          // ignore fetch errors
        }
      },
      openLocalFile: async (path: string) => {
        // if host provided, call it
        if (onOpenInHost) {
          const res = await onOpenInHost(path);
          if (res) {
            try {
              const parsed = typeof res === "string" ? JSON.parse(res) : res;
              addExternal(path, parsed as JSONSchema);
              setBaseFilePath(path);
              handleRootSchemaChange(parsed as JSONSchema);
              return;
            } catch (_e) {
              // ignore parse
            }
          }
          return; // assume host handled it
        }
        if (hostOpenerRef.current) {
          const res = await hostOpenerRef.current(path);
          if (res) {
            try {
              const parsed = typeof res === "string" ? JSON.parse(res) : res;
              addExternal(path, parsed as JSONSchema);
              setBaseFilePath(path);
              handleRootSchemaChange(parsed as JSONSchema);
              return;
            } catch (_e) {
              // ignore parse
            }
          }
          return;
        }
        // fallback fetch using window base
        try {
          const maybeUrl = new URL(path, typeof window !== 'undefined' ? window.location.href : '');
          const response = await fetch(maybeUrl.toString());
          if (response.ok) {
            const json = await response.json();
            addExternal(path, json);
            setBaseFilePath(path);
            handleRootSchemaChange(json);
          }
        } catch (_e) {
          try {
            const response = await fetch(path);
            if (response.ok) {
              const json = await response.json();
              addExternal(path, json);
              setBaseFilePath(path);
              handleRootSchemaChange(json);
            }
          } catch (_e) {
            // ignore fetch failure
          }
        }
      },
    };
  }, [
    hasExternalContext,
    localRootSchema,
    renameDefinitionFallback,
    removeDefinitionFallback,
    updateDefinitionFallback,
    externalSchemas,
  ]);

  const context = parentContext ?? fallbackContext;
  const EditorContextProvider = SchemaEditorContext.Provider;

  const [navPath, setNavPath] = useState<
    Array<{ label: string; refName?: string }>
  >([{ label: "Root" }]);

  useEffect(() => {
    const external = context?.baseFilePath || baseFilePath;
    if (external) {
      const filename = (external as string).split('/').pop() as string;
      setNavPath([{ label: "Root" }, { label: filename }]);
      return;
    }
    setNavPath([{ label: "Root" }]);
  }, [schema, context?.baseFilePath, baseFilePath]);

  if (!context) {
    return null;
  }

  const navigate = (refName: string) => {
    setNavPath((prev) => [...prev, { label: refName, refName }]);
  };

  const navigateTo = (index: number) => {
    setNavPath((prev) => prev.slice(0, index + 1));
  };

  const handleAddDefinition = () => {
    if (readOnly) {
      return;
    }

    let counter = 1;
    let newName = `NewDefinition${counter}`;
    while (context.definitions[newName]) {
      counter += 1;
      newName = `NewDefinition${counter}`;
    }

    context.updateDefinition(newName, { type: "object", title: newName });
    navigate(newName);
  };

  const handleRootSchemaChange = useCallback(
    (nextSchema: JSONSchema) => {
      if (!hasExternalContext) {
        setLocalRootSchema(nextSchema);
        onChange(nextSchema);
        return;
      }
      // When hosted inside a parent context (e.g., JsonSchemaEditor), prefer updating the external schema
      // if a base file path is set. Otherwise, fall back to onChange which updates the main schema.
      if (parentContext?.baseFilePath && parentContext.updateExternalSchema) {
        parentContext.updateExternalSchema(parentContext.baseFilePath, nextSchema);
        // Keep visual view updated (parent will decide how to persist)
        return;
      }
      onChange(nextSchema);
    },
    [hasExternalContext, onChange, parentContext],
  );

  const currentNav = navPath[navPath.length - 1];
  let currentSchema = baseSchema;
  let handleCurrentChange: (next: JSONSchema) => void = handleRootSchemaChange;

  if (currentNav.refName) {
    const definition = context.definitions[currentNav.refName];
    if (definition) {
      currentSchema = definition;
      handleCurrentChange = (next) =>
        context.updateDefinition(currentNav.refName!, next);
    } else {
      currentSchema = {};
      handleCurrentChange = () => {};
    }
  }

  const definitionsEntries = Object.entries(context.definitions);

  const [actionDialog, setActionDialog] = useState<{
    type: "rename" | "delete";
    name: string;
  } | null>(null);
  const [renameInput, setRenameInput] = useState("");

  const handleRenameClick = (name: string) => {
    if (readOnly) return;
    setRenameInput(name);
    setActionDialog({ type: "rename", name });
  };

  const handleDeleteClick = (name: string) => {
    if (readOnly) return;
    setActionDialog({ type: "delete", name });
  };

  const handleConfirmAction = () => {
    if (!actionDialog) return;

    if (actionDialog.type === "delete") {
      if (currentNav.refName === actionDialog.name) {
        navigateTo(0);
      }
      context.removeDefinition(actionDialog.name);
    } else if (actionDialog.type === "rename") {
      const trimmed = renameInput.trim();
      if (!trimmed || trimmed === actionDialog.name) {
        setActionDialog(null);
        return;
      }
      if (context.definitions[trimmed]) {
        return;
      }
      context.renameDefinition(actionDialog.name, trimmed);
      setNavPath((prev) =>
        prev.map((item) =>
          item.refName === actionDialog.name
            ? { ...item, label: trimmed, refName: trimmed }
            : item,
        ),
      );
    }
    setActionDialog(null);
  };

  const content = (
    <SchemaNavigationContext.Provider
      value={{
        navigate,
        openExternalSchema: context.openExternalSchema,
        openExternalUri: context.openExternalSchema,
        openLocalFile: context.openLocalFile,
      }}>
      <div className="flex flex-col h-full jsonjoy">
        <div className="flex items-center justify-between px-4 py-2 border-b bg-secondary/10 text-sm shrink-0">
          <div className="flex items-center gap-1 overflow-x-auto whitespace-nowrap">
            {navPath.map((item, index) => (
              <div key={`${item.label}-${index}`} className="flex items-center">
                {index > 0 && (
                  <ChevronRight
                    size={14}
                    className="mx-1 text-muted-foreground"
                  />
                )}
                <button
                  type="button"
                  onClick={() => navigateTo(index)}
                  className={cn(
                    "hover:underline flex items-center gap-1",
                    index === navPath.length - 1
                      ? "font-semibold text-foreground cursor-default hover:no-underline"
                      : "text-muted-foreground hover:text-primary",
                  )}
                  disabled={index === navPath.length - 1}
                >
                  {index === 0 && <Home size={14} />}
                  {item.label}
                </button>
              </div>
            ))}
          </div>

          {!readOnly && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 ml-2"
              onClick={handleAddDefinition}
            >
              <Plus size={14} />
              Add Definition
            </Button>
          )}
          {context?.baseFilePath && context?.saveExternalSchema && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 gap-1 ml-2"
              onClick={() => {
                // Save current base schema
                const id = context.baseFilePath!;
                context.saveExternalSchema?.(id, baseSchema);
              }}
            >
              Save
            </Button>
          )}
        </div>

        <div className="grow overflow-auto p-4">
          <TypeEditor
            schema={currentSchema}
            onChange={handleCurrentChange}
            readOnly={readOnly}
            validationNode={undefined}
            depth={0}
          />

          {navPath.length === 1 && definitionsEntries.length > 0 && (
            <div className="mt-8 border-t pt-4">
              <h3 className="text-sm font-semibold mb-3 text-muted-foreground uppercase tracking-wider">
                Definitions
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {definitionsEntries.map(([name, definition]) => (
                  <div
                    key={name}
                    onClick={() => navigate(name)}
                    className="relative flex items-center gap-2 p-3 rounded-md border bg-card hover:bg-accent/50 cursor-pointer transition-colors group"
                  >
                    <FileJson
                      size={16}
                      className="text-muted-foreground group-hover:text-primary"
                    />
                    <span className="font-medium truncate">{name}</span>
                    <Badge
                      variant="secondary"
                      className="ml-auto text-xs font-normal"
                    >
                      {(definition as any).type || "unknown"}
                    </Badge>
                    {!readOnly && (
                      <div
                        className="absolute right-0 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        style={{ top: "calc(50% - 15px)", transform: "translate(-50%, -50%)" }}
                      >
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleRenameClick(name);
                          }}
                          className="p-1 rounded text-muted-foreground hover:text-primary"
                          title={`Rename definition ${name}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            handleDeleteClick(name);
                          }}
                          className="p-1 rounded text-destructive"
                          title={`Delete definition ${name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <Dialog
          open={!!actionDialog}
          onOpenChange={(open) => !open && setActionDialog(null)}
        >
          <DialogContent className="jsonjoy">
            <DialogHeader>
              <DialogTitle>
                {actionDialog?.type === "rename"
                  ? "Rename Definition"
                  : "Delete Definition"}
              </DialogTitle>
              <DialogDescription>
                {actionDialog?.type === "rename"
                  ? "Enter a new name for the definition."
                  : `Are you sure you want to delete definition '${actionDialog?.name}'? This action cannot be undone.`}
              </DialogDescription>
            </DialogHeader>

            {actionDialog?.type === "rename" && (
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="name" className="text-right">
                    Name
                  </Label>
                  <Input
                    id="name"
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    className="col-span-3"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        handleConfirmAction();
                      }
                    }}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setActionDialog(null)}
              >
                Cancel
              </Button>
              <Button
                variant={actionDialog?.type === "delete" ? "destructive" : "default"}
                onClick={handleConfirmAction}
              >
                {actionDialog?.type === "rename" ? "Rename" : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </SchemaNavigationContext.Provider>
  );

  if (!hasExternalContext && fallbackContext) {
    return (
      <EditorContextProvider value={fallbackContext}>
        {content}
      </EditorContextProvider>
    );
  }

  return content;
};

export default SchemaVisualEditor;
