import { Suspense } from "react";
import SkillEditor from "./SkillEditor";

// Plans live in localStorage, so the editor reads them on the client.
export default function SkillPlanPage() {
  return (
    <Suspense fallback={null}>
      <SkillEditor />
    </Suspense>
  );
}
