import { useState } from "react";
import { Button } from "../ui/button.tsx";
import { Input } from "../ui/input.tsx";
import { Label } from "../ui/label.tsx";
import { Link } from "lucide-react";

interface SchemaSourceLoaderProps {
  onLoad: (url: string) => void;
  currentBaseUrl?: string;
  statusMessage?: string | null;
}

export const SchemaSourceLoader = ({ onLoad, currentBaseUrl, statusMessage }: SchemaSourceLoaderProps) => {
  const [url, setUrl] = useState(currentBaseUrl || "");

  const handleLoad = () => {
    if (url) onLoad(url);
  };

  return (
    <div className="flex items-end gap-2 p-2 border-b bg-muted/10">
      <div className="grid w-full max-w-md items-center gap-1.5">
        <Label htmlFor="schema-url" className="text-xs text-muted-foreground">Schema URL / Base Path</Label>
        <div className="flex gap-2">
            <Input 
            type="text" 
            id="schema-url" 
            placeholder="https://raw.githubusercontent.com/tracodict/jschema/refs/heads/main/ep299/A/AcctSumRpt.schema.json" 
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="h-8"
            />
            <Button onClick={handleLoad} variant="outline" size="sm" className="h-8">
                <Link className="w-3 h-3 mr-2" />
                Load
            </Button>
        </div>
        {statusMessage && (
          <div className="col-span-2 text-xs text-muted-foreground mt-1">{statusMessage}</div>
        )}
      </div>
    </div>
  );
};
