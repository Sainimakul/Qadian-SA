import SurveyResultsView from "@/views/Surveys/SurveyResultsView";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Survey Results | ${CONSTITUENCY.en.fullName}`,
  description: "Aggregated survey results and response analytics with privacy protection.",
};

export default async function SurveyResultsPage({ params }) {
  const resolvedParams = await params;
  return <SurveyResultsView surveyId={resolvedParams.id} />;
}
