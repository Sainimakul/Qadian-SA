import LoginPage from "@/views/Auth/LoginPage";
import React from "react";

export const metadata = {
  title: "SuperAdmin Login | Constituency Management Platform",
  description: "Secure gateway for Constituency SuperAdmin & Tenant Administration",
};

export default function RootPage() {
  return <LoginPage />;
}
