import SurveysDashboardView from "@/views/Surveys/SurveysDashboardView";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Surveys | ${CONSTITUENCY.en.fullName}`,
  description: "Survey builder and citizen response management.",
};

export default function SurveysPage() {
  return <SurveysDashboardView />;
}
