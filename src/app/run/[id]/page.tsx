import { Suspense } from "react";
import RunEditor from "./RunEditor";

// The run lives in localStorage, so the editor reads the id on the client.
export default function RunPage() {
  return (
    <Suspense fallback={null}>
      <RunEditor />
    </Suspense>
  );
}
