import type { Metadata } from "next";
import { LoginForm } from "@/components/login/login-form";

export const metadata: Metadata = {
  title: "Log in — IngestOS",
  description: "Log in to your IngestOS workspace.",
};

export default function LoginPage() {
  return <LoginForm />;
}
