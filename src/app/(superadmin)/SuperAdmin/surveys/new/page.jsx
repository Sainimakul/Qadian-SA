import SurveyStudioView from "@/views/Surveys/SurveyStudioView";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Create Survey | ${CONSTITUENCY.en.fullName}`,
  description: "Create a new multilingual survey with dynamic question branching.",
};

export default function NewSurveyPage() {
  return <SurveyStudioView />;
}
