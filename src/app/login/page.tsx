import type { Metadata } from "next";
import { AuthLayout } from "@/components/AuthLayout";
import { LoginForm } from "@/components/auth/LoginForm";
import { devMailboxEnabled, githubEnabled } from "@/lib/env";

export const metadata: Metadata = {
  title: "Sign in",
};

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Use a passkey, your password, or a one-time email code."
    >
      <LoginForm
        githubEnabled={githubEnabled()}
        devMailbox={devMailboxEnabled()}
        initialError={error}
      />
    </AuthLayout>
  );
}
