import { Suspense } from "react";
import TripEditor from "./TripEditor";

// Plans live in localStorage, so the editor reads them on the client.
export default function TripPage() {
  return (
    <Suspense fallback={null}>
      <TripEditor />
    </Suspense>
  );
}
