import GrievanceSubmitPage from "@/views/Public/GrievanceSubmitPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Report a Civic Grievance | ${CONSTITUENCY.en.fullName}`,
  description: `Submit civic complaints regarding sanitation, roads, electricity, or water supply directly to ${CONSTITUENCY.en.name} constituency administration.`,
};

export default function Page() {
  return <GrievanceSubmitPage />;
}
