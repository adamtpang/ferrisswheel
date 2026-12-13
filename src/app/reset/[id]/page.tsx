import { Suspense } from "react";
import ResetEditor from "./ResetEditor";

// Resets live in localStorage, so the editor reads them on the client.
export default function ResetPage() {
  return (
    <Suspense fallback={null}>
      <ResetEditor />
    </Suspense>
  );
}
