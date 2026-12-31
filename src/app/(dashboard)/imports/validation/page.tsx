import { Suspense } from "react";
import { DataValidationView } from "@/components/imports/data-validation-view";

export default function ImportValidationPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-340 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />}>
      <DataValidationView />
    </Suspense>
  );
}
