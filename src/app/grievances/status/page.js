import GrievanceStatusPage from "@/views/Public/GrievanceStatusPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Track Grievance Status | ${CONSTITUENCY.en.fullName}`,
  description: "Check the real-time resolution progress of your civic complaint using your Ticket ID.",
};

export default function Page() {
  return <GrievanceStatusPage />;
}
