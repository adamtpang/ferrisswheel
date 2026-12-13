import { Suspense } from "react";
import FocusEditor from "./FocusEditor";

// Plans live in localStorage, so the editor reads the day on the client.
export default function FocusPage() {
  return (
    <Suspense fallback={null}>
      <FocusEditor />
    </Suspense>
  );
}
