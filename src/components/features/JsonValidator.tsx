import { AlertCircle, Check } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog.tsx";
import {
  formatTranslation,
  useTranslation,
} from "../../hooks/use-translation.ts";
import type { JSONSchema } from "../../types/jsonSchema.ts";
import {
  type ValidationResult,
  validateJson,
} from "../../utils/jsonValidator.ts";

/** @public */
export interface JsonValidatorProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schema: JSONSchema;
}

/** @public */
export function JsonValidator({
  open,
  onOpenChange,
  schema,
}: JsonValidatorProps) {
  const t = useTranslation();
  const [jsonInput, setJsonInput] = useState("");
  const [validationResult, setValidationResult] =
    useState<ValidationResult | null>(null);
  const [resolvedSchema, setResolvedSchema] = useState<JSONSchema | null>(null);
  const editorRef = useRef<HTMLTextAreaElement | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  // No monaco support: remove monaco-specific refs and options

  // Dereference schema when it changes
  useEffect(() => {
    // For validation in the browser, avoid attempting to dereference the schema using the ref-parser
    // which may trigger Node-only code paths in some cases. Using the original schema is acceptable
    // for Ajv validation; external refs can still be resolved by the main editor if loaded.
    setResolvedSchema(schema);
    return;
  }, [schema]);

  const validateJsonAgainstSchema = useCallback(() => {
    if (!jsonInput.trim()) {
      setValidationResult(null);
      return;
    }

    // Use resolved schema for validation if available, otherwise fallback to original
    const schemaToUse = resolvedSchema || schema;
    const result = validateJson(jsonInput, schemaToUse);
    setValidationResult(result);
  }, [jsonInput, schema, resolvedSchema]);

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      validateJsonAgainstSchema();
    }, 500);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [validateJsonAgainstSchema]);

  const handleEditorChange = (value: string) => {
    setJsonInput(value || "");
  };

  const goToError = (line: number, column: number) => {
    if (editorRef.current) {
      const lines = (editorRef.current.value || "").split("\n");
      const targetLineIndex = Math.max(0, Math.min(line - 1, lines.length - 1));
      // compute the index position
      let index = 0;
      for (let i = 0; i < targetLineIndex; i++) {
        index += lines[i].length + 1; // +1 for newline
      }
      index += Math.max(0, column - 1);
      editorRef.current.focus();
      editorRef.current.selectionStart = index;
      editorRef.current.selectionEnd = index + 1;
      editorRef.current.scrollTop = Math.max(0, targetLineIndex * 20);
    }
  };

  // Create a modified version of defaultEditorOptions for the editor
  // textareas no longer need editor options

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-5xl max-h-[700px] flex flex-col jsonjoy">
        <DialogHeader>
          <DialogTitle>{t.validatorTitle}</DialogTitle>
          <DialogDescription>{t.validatorDescription}</DialogDescription>
        </DialogHeader>
        <div className="flex-1 flex flex-col md:flex-row gap-4 py-4 overflow-hidden h-[600px]">
          <div className="flex-1 flex flex-col h-full">
            <div className="text-sm font-medium mb-2">{t.validatorContent}</div>
            <div className="border rounded-md flex-1 h-full">
              <textarea
                ref={editorRef}
                value={jsonInput}
                onChange={(e) => handleEditorChange(e.target.value)}
                placeholder="Paste or edit JSON to validate"
                className="w-full h-full p-3 bg-background text-sm font-mono whitespace-pre overflow-auto"
              />
            </div>
          </div>

          <div className="flex-1 flex flex-col h-full">
            <div className="text-sm font-medium mb-2">
              {t.validatorCurrentSchema}
            </div>
            <div className="border rounded-md flex-1 h-full">
              <pre className="h-full p-3 whitespace-pre overflow-auto text-sm"><code>{JSON.stringify(schema, null, 2)}</code></pre>
            </div>
          </div>
        </div>

        {validationResult && (
          <div
            className={`rounded-md p-4 ${validationResult.valid ? "bg-green-50 border border-green-200" : "bg-red-50 border border-red-200"} transition-all duration-300 ease-in-out`}
          >
            <div className="flex items-center">
              {validationResult.valid ? (
                <>
                  <Check className="h-5 w-5 text-green-500 mr-2" />
                  <p className="text-green-700 font-medium">
                    {t.validatorValid}
                  </p>
                </>
              ) : (
                <>
                  <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
                  <p className="text-red-700 font-medium">
                    {validationResult.errors.length === 1
                      ? validationResult.errors[0].path === "/"
                        ? t.validatorErrorInvalidSyntax
                        : t.validatorErrorSchemaValidation
                      : formatTranslation(t.validatorErrorCount, {
                          count: validationResult.errors.length,
                        })}
                  </p>
                </>
              )}
            </div>

            {!validationResult.valid &&
              validationResult.errors &&
              validationResult.errors.length > 0 && (
                <div className="mt-3 max-h-[200px] overflow-y-auto">
                  {validationResult.errors[0] && (
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-red-700">
                        {validationResult.errors[0].path === "/"
                          ? t.validatorErrorPathRoot
                          : validationResult.errors[0].path}
                      </span>
                      {validationResult.errors[0].line && (
                        <span className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">
                          {validationResult.errors[0].column
                            ? formatTranslation(
                                t.validatorErrorLocationLineAndColumn,
                                {
                                  line: validationResult.errors[0].line,
                                  column: validationResult.errors[0].column,
                                },
                              )
                            : formatTranslation(
                                t.validatorErrorLocationLineOnly,
                                { line: validationResult.errors[0].line },
                              )}
                        </span>
                      )}
                    </div>
                  )}
                  <ul className="space-y-2">
                    {validationResult.errors.map((error, index) => (
                      <button
                        key={`error-${error.path}-${index}`}
                        type="button"
                        className="w-full text-left bg-white border border-red-100 rounded-md p-3 shadow-xs hover:shadow-md transition-shadow duration-200 cursor-pointer"
                        onClick={() =>
                          error.line &&
                          error.column &&
                          goToError(error.line, error.column)
                        }
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <p className="text-sm font-medium text-red-700">
                              {error.path === "/"
                                ? t.validatorErrorPathRoot
                                : error.path}
                            </p>
                            <p className="text-sm text-gray-600 mt-1">
                              {error.message}
                            </p>
                          </div>
                          {error.line && (
                            <div className="text-xs bg-gray-100 px-2 py-1 rounded text-gray-600">
                              {error.column
                                ? formatTranslation(
                                    t.validatorErrorLocationLineAndColumn,
                                    { line: error.line, column: error.column },
                                  )
                                : formatTranslation(
                                    t.validatorErrorLocationLineOnly,
                                    { line: error.line },
                                  )}
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </ul>
                </div>
              )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
