import PublicSurveyPage from "@/views/Public/PublicSurveyPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Citizen Feedback Survey | ${CONSTITUENCY.en.fullName}`,
  description: `Official public citizen survey portal for ${CONSTITUENCY.en.fullName}.`,
};

export default async function SurveyPublicPage({ params }) {
  const resolvedParams = await params;
  return <PublicSurveyPage qrToken={resolvedParams.qrToken} />;
}
