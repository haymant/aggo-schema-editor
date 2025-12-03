import { Download, FileJson } from "lucide-react";
import { type FC } from "react";
import { useTranslation } from "../../hooks/use-translation.ts";
import { cn } from "../../lib/utils.ts";
import type { JSONSchema } from "../../types/jsonSchema.ts";

/** @public */
export interface JsonSchemaVisualizerProps {
  schema: JSONSchema;
  className?: string;
  onChange?: (schema: JSONSchema) => void;
}

/** @public */
const JsonSchemaVisualizer: FC<JsonSchemaVisualizerProps> = ({
  schema,
  className,
  onChange,
}) => {
  const t = useTranslation();

  const handleDownload = () => {
    const content = JSON.stringify(schema, null, 2);
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = t.visualizerDownloadFileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden h-full flex flex-col",
        className,
        "jsonjoy",
      )}
    >
      <div className="flex items-center justify-between bg-secondary/80 backdrop-blur-xs px-4 py-2 border-b shrink-0">
        <div className="flex items-center gap-2">
          <FileJson size={18} />
          <span className="font-medium text-sm">{t.visualizerSource}</span>
        </div>
        <button
          type="button"
          onClick={handleDownload}
          className="p-1.5 hover:bg-secondary rounded-md transition-colors"
          title={t.visualizerDownloadTitle}
        >
          <Download size={16} />
        </button>
      </div>
      <div className="grow flex min-h-0">
        <pre className="w-full h-full overflow-auto bg-secondary/5 p-4 rounded text-sm">
          <code>{JSON.stringify(schema, null, 2)}</code>
        </pre>
      </div>
    </div>
  );
};

export default JsonSchemaVisualizer;
