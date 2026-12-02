"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { loadSession } from "@/features/auth/session";
import { startSignIn } from "@/features/auth/start-sign-in";

type Profile = {
  email: string;
  firstName: string;
  lastName: string;
  status: "active" | "disabled";
  createdAt: string;
};

type View =
  | { kind: "loading" }
  | { kind: "signedOut" }
  | { kind: "error" }
  | { kind: "ready"; profile: Profile };

export function AccountScreen() {
  const t = useTranslations("Account");
  const locale = useLocale();
  const [view, setView] = useState<View>({ kind: "loading" });

  useEffect(() => {
    let cancelled = false;
    loadProfile()
      .then((next) => {
        if (!cancelled) setView(next);
      })
      .catch(() => {
        if (!cancelled) setView({ kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="mx-auto grid w-full max-w-lg gap-8 px-4 py-16">
      <h1 className="text-2xl font-semibold text-text-primary">{t("title")}</h1>
      {view.kind === "loading" ? <p className="text-body text-text-secondary">{t("loading")}</p> : null}
      {view.kind === "signedOut" ? (
        <div className="grid gap-4">
          <p className="text-body text-text-secondary">{t("signedOut")}</p>
          <Button type="button" className="w-fit" onClick={() => void startSignIn()}>
            {t("signIn")}
          </Button>
        </div>
      ) : null}
      {view.kind === "error" ? (
        <div className="grid gap-4">
          <p className="text-body text-text-secondary">{t("unavailable")}</p>
          <Button type="button" variant="outline" className="w-fit" onClick={() => window.location.reload()}>
            {t("retry")}
          </Button>
        </div>
      ) : null}
      {view.kind === "ready" ? <ProfileDetails profile={view.profile} locale={locale} /> : null}
    </main>
  );
}

function ProfileDetails({ profile, locale }: { profile: Profile; locale: string }) {
  const t = useTranslations("Account");
  const joined = new Date(profile.createdAt);
  const joinedLabel = Number.isNaN(joined.getTime())
    ? profile.createdAt
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium" }).format(joined);
  const rows = [
    [t("firstName"), profile.firstName],
    [t("lastName"), profile.lastName],
    [t("email"), profile.email],
    [t("status"), profile.status === "active" ? t("active") : t("disabled")],
    [t("memberSince"), joinedLabel],
  ];

  return (
    <dl className="divide-y divide-border-subtle overflow-hidden rounded-2xl border border-border-default bg-background-primary">
      {rows.map(([label, value]) => (
        <div key={label} className="grid gap-1 px-5 py-4">
          <dt className="text-body-small text-text-secondary">{label}</dt>
          <dd className="text-body font-medium text-text-primary">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

async function loadProfile(): Promise<View> {
  const session = await loadSession();
  if (!session) return { kind: "signedOut" };
  const response = await fetch("/api/v1/account", {
    headers: { Authorization: `Bearer ${session.accessToken}` },
    cache: "no-store",
  });
  const body = (await response.json().catch(() => null)) as { success?: boolean; data?: Profile } | null;
  if (!response.ok || !body?.success || !body.data) {
    if (response.status === 401) return { kind: "signedOut" };
    return { kind: "error" };
  }
  return { kind: "ready", profile: body.data };
}
