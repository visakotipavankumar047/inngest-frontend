import { Suspense } from "react";
import { ImportReviewView } from "@/components/imports/import-review-view";

export default function ImportReviewPage() {
  return (
    <Suspense fallback={<div className="mx-auto h-64 max-w-340 animate-pulse rounded-2xl border border-hairline bg-surface-elevated" />}>
      <ImportReviewView />
    </Suspense>
  );
}
