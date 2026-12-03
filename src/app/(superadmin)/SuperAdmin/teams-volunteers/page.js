import VolunteerTeamPerformancePage from "@/views/SuperAdmin/VolunteerTeamPerformancePage";
import React, { Suspense } from "react";

export const metadata = {
  title: "Volunteer & Team Performance | Constituency Management",
};

export default function Page() {
  return (
    <Suspense fallback={null}>
      <VolunteerTeamPerformancePage />
    </Suspense>
  );
}
