"use client";

import { useEffect, useState } from "react";
import { UserRoundIcon } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { loadSession } from "@/features/auth/session";
import { signOut } from "@/features/auth/sign-out";
import { startSignIn } from "@/features/auth/start-sign-in";
import { accountLabel } from "@/features/auth/token";
import { Link } from "@/i18n/navigation";

const triggerClass =
  "size-6 border-none bg-transparent p-0 text-body font-medium leading-[1.5] text-text-inverse transition-colors hover:bg-white/10 hover:text-text-inverse group-data-[transparent=false]:text-text-primary group-data-[transparent=false]:hover:bg-primary/10 group-data-[transparent=false]:hover:text-primary in-data-[mega-menu-open=true]:text-text-primary in-data-[mega-menu-open=true]:hover:bg-primary/10 in-data-[mega-menu-open=true]:hover:text-primary lg:h-9 lg:w-auto lg:gap-2 lg:px-2";

export function AccountButton() {
  const t = useTranslations("Header");
  const [label, setLabel] = useState<string | null | undefined>(undefined);

  useEffect(() => {
    let cancelled = false;
    loadSession().then((session) => {
      if (!cancelled) setLabel(session ? accountLabel(session.idToken) : null);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (label === undefined) {
    return <span className="size-6 shrink-0 lg:h-9 lg:w-24" aria-hidden="true" />;
  }

  if (label === null) {
    return (
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className={triggerClass}
        aria-label={t("signIn")}
        onClick={() => {
          void startSignIn();
        }}
      >
        <UserRoundIcon className="size-6 shrink-0" aria-hidden="true" />
        <span className="hidden whitespace-nowrap lg:inline">{t("signIn")}</span>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="sm" className={triggerClass} aria-label={label}>
          <UserRoundIcon className="size-6 shrink-0" aria-hidden="true" />
          <span className="hidden max-w-32 truncate whitespace-nowrap lg:inline">
            {label || t("account")}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <Link href="/account">{t("profile")}</Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => signOut()}>{t("signOut")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
