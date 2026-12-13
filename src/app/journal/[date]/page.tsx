import { Suspense } from "react";
import JournalEditor from "./JournalEditor";

// Journal pages live in localStorage, so the editor reads the day on the client.
export default function JournalPage() {
  return (
    <Suspense fallback={null}>
      <JournalEditor />
    </Suspense>
  );
}
