import { Suspense } from "react";
import InterviewEditor from "./InterviewEditor";

// The interview lives in localStorage, so the editor reads the id on the client.
export default function InterviewPage() {
  return (
    <Suspense fallback={null}>
      <InterviewEditor />
    </Suspense>
  );
}
