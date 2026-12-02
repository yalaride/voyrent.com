import type { Metadata } from "next";

import { AuthCallback } from "@/features/auth/auth-callback";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Sign in",
};

export default function CallbackPage() {
  return <AuthCallback />;
}
