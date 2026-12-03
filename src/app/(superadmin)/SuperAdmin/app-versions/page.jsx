import PasswordProtection from "@/components/PasswordProtection";
import AppVersionManagementPage from "@/views/SuperAdmin/AppVersionManagementPage";

export const metadata = {
  title: "App Version Management",
};

export default function Page() {
  return (
    <PasswordProtection>
      <AppVersionManagementPage />
    </PasswordProtection>
  );
}
