"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { finishSignIn } from "@/features/auth/complete-sign-in";
import { startSignIn } from "@/features/auth/start-sign-in";

let exchangeStarted = false;

export function AuthCallback() {
  const t = useTranslations("Auth");
  const [error, setError] = useState(false);

  useEffect(() => {
    if (exchangeStarted) return;
    exchangeStarted = true;
    finishSignIn()
      .then((result) => {
        if ("stay" in result) window.location.replace(result.stay);
      })
      .catch(() => {
        exchangeStarted = false;
        window.history.replaceState(null, "", "/callback");
        setError(true);
      });
  }, []);

  if (!error) {
    return <main className="min-h-dvh bg-background" aria-busy="true" aria-live="polite" />;
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-background px-6 text-text-primary">
      <div className="grid max-w-sm justify-items-center gap-4 text-center">
        <p className="text-body">{t("failed")}</p>
        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={() => {
              void startSignIn();
            }}
          >
            {t("tryAgain")}
          </Button>
          <Button asChild variant="outline">
            <Link href="/">{t("home")}</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
