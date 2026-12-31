import type { Metadata } from "next";
import { SignupForm } from "@/components/login/signup-form";

export const metadata: Metadata = {
  title: "Get Started — IngestOS",
  description: "Create your IngestOS account.",
};

export default function SignupPage() {
  return <SignupForm />;
}
