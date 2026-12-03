import SurveyViewerPage from "@/views/Surveys/SurveyViewerPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Ground Survey Verification | ${CONSTITUENCY.en.fullName}`,
  description: `Browse and verify ground survey intelligence reports across villages and booths in ${CONSTITUENCY.en.name} constituency.`,
};

export default function SurveysPage() {
  return <SurveyViewerPage />;
}
