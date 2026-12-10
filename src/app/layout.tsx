import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "OneZion Accounts — a reference implementation",
    template: "%s · OneZion Accounts",
  },
  description:
    "Open-source reference implementation of email OTP, passkeys, TOTP two-factor authentication, session control, audit logging and privacy-first account management.",
  applicationName: "OneZion Accounts",
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
