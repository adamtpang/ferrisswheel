import { Suspense } from "react";
import AuditEditor from "./AuditEditor";

// The audit lives in localStorage, so the editor reads the id on the client.
export default function AuditPage() {
  return (
    <Suspense fallback={null}>
      <AuditEditor />
    </Suspense>
  );
}
