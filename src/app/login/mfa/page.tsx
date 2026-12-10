import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { MfaForm } from "@/components/auth/MfaForm";

export const metadata: Metadata = {
  title: "Two-factor authentication",
};

export const dynamic = "force-dynamic";

export default function MfaPage() {
  return (
    <AuthLayout
      title="One more step"
      subtitle="Two-factor authentication is enabled on this account."
    >
      <MfaForm />
    </AuthLayout>
  );
}
