import { Suspense } from "react";
import { ColumnMappingView } from "@/components/imports/column-mapping-view";

export default function ImportMappingPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-340 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />}>
      <ColumnMappingView />
    </Suspense>
  );
}
