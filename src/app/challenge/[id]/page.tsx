import { Suspense } from "react";
import ChallengeEditor from "./ChallengeEditor";

// Challenges live in localStorage, so the editor reads them on the client.
export default function ChallengePage() {
  return (
    <Suspense fallback={null}>
      <ChallengeEditor />
    </Suspense>
  );
}
