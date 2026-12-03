import GrievancesPage from "@/views/SuperAdmin/GrievancesPage";
import { CONSTITUENCY } from "@/config/constituency";

export const metadata = {
  title: `Citizen Grievances & Resolution Desk | ${CONSTITUENCY.en.fullName}`,
  description: `Track, triage, and coordinate resolution of citizen civic complaints across ${CONSTITUENCY.en.name}.`,
};

export default GrievancesPage;
