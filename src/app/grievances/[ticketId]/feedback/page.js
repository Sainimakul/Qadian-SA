import GrievanceFeedbackPage from "@/views/Public/GrievanceFeedbackPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Citizen Satisfaction Rating | ${CONSTITUENCY.en.fullName}`,
  description: "Provide feedback on the resolution of your civic grievance.",
};

export default function Page({ params }) {
  return <GrievanceFeedbackPage params={params} />;
}
