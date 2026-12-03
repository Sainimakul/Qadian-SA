import { Suspense } from "react";
import VotersPage from "@/views/SuperAdmin/VotersPage";

export default function Page() {
  return (
    <Suspense>
      <VotersPage />
    </Suspense>
  );
}
