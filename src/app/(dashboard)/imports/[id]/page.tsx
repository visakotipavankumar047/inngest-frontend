import { Suspense } from "react";
import { ImportDetailsView } from "@/components/imports/import-details-view";

export default function ImportDetailsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-64 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />
      }
    >
      <ImportDetailsView />
    </Suspense>
  );
}
