import { Suspense } from "react";
import { SchemaEditorView } from "@/components/schemas/schema-editor-view";

export default function SchemaEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
      }
    >
      <SchemaEditorView />
    </Suspense>
  );
}
