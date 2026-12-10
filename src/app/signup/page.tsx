import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { SignupForm } from "@/components/auth/SignupForm";

export const metadata: Metadata = {
  title: "Create account",
};

export const dynamic = "force-dynamic";

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="One email address, one password, one code. Then you are in."
    >
      <SignupForm />
    </AuthLayout>
  );
}
