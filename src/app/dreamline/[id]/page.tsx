import { Suspense } from "react";
import DreamlineEditor from "./DreamlineEditor";

// The dreamline lives in localStorage, so the editor reads the id on the client.
export default function DreamlinePage() {
  return (
    <Suspense fallback={null}>
      <DreamlineEditor />
    </Suspense>
  );
}
