import SurveyStudioView from "@/views/Surveys/SurveyStudioView";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Edit Survey | ${CONSTITUENCY.en.fullName}`,
  description: "Edit survey questions, settings, and conditional logic.",
};

export default async function EditSurveyPage({ params }) {
  const resolvedParams = await params;
  return <SurveyStudioView surveyId={resolvedParams.id} />;
}
