import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { VerifyForm } from "@/components/auth/VerifyForm";
import { devMailboxEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: "Verify email",
};

export const dynamic = "force-dynamic";

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string }>;
}) {
  const { email } = await searchParams;
  if (!email) redirect("/login");

  return (
    <AuthLayout
      title="Check your email"
      subtitle="Enter the six-digit code we sent. The code expires in ten minutes."
    >
      <VerifyForm email={email} devMailbox={devMailboxEnabled()} />
    </AuthLayout>
  );
}
