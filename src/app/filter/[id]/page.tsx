import { Suspense } from "react";
import FilterEditor from "./FilterEditor";

// Requests live in localStorage, so the editor reads them on the client.
export default function FilterPage() {
  return (
    <Suspense fallback={null}>
      <FilterEditor />
    </Suspense>
  );
}
