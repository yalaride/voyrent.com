"use client";

import { Check, Mail, Phone } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { useTranslations } from "next-intl";

import LayoutWrapper from "@/components/layout/LayoutWrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ContactScreen() {
  const t = useTranslations("Contact");
  const footer = useTranslations("Footer");
  const formId = useId();
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "");
    const name = String(data.get("name") ?? "");
    const message = String(data.get("message") ?? "");
    if (name.trim().length < 2) {
      setError(t("nameShort"));
      return;
    }
    if (!email.includes("@") || !email.includes(".")) {
      setError(t("emailInvalid"));
      return;
    }
    if (message.trim().length < 8) {
      setError(t("messageShort"));
      return;
    }
    setError("");
    setSent(true);
  }

  const email = footer("contactEmail");
  const phone = footer("contactPhone");

  return (
    <section className="w-full bg-background-primary">
      <LayoutWrapper className="flex flex-col gap-12 py-12 lg:flex-row lg:items-start lg:justify-between lg:pt-[var(--spacing-space-80)] lg:pb-[280px]">
        {/* Left side data section (540 x 328, gap: 32) */}
        <div className="flex w-full min-w-0 flex-col gap-8 lg:flex-1 lg:max-w-[540px]">
          <h1 className="text-3xl font-semibold leading-[1.16] tracking-[-0.02em] text-text-primary sm:text-4xl lg:text-h2">
            {t("title")}
          </h1>

          <p className="text-body text-justify text-text-secondary">
            {t("body")}
          </p>

          {/* Email and phone container (209 x 104, gap: 20) */}
          <div className="flex flex-col gap-[var(--spacing-space-20)]">
            <ContactRow
              label={t("emailLabel")}
              href={`mailto:${email}`}
              icon={<Mail />}
            >
              {email}
            </ContactRow>
            <ContactRow
              label={t("phoneLabel")}
              href={`tel:${phone.replace(/\s/g, "")}`}
              icon={<Phone />}
            >
              {phone}
            </ContactRow>
          </div>
        </div>

        {/* Right side form (530 x 369, radius: 16, gap: 24) */}
        <div className="w-full rounded-[var(--radius-16)] bg-background-primary lg:flex-1 lg:max-w-[530px]">
          {sent ? (
            <div className="flex items-start gap-3 p-6">
              <Check
                className="mt-0.5 size-5 shrink-0 text-primary"
                aria-hidden
              />
              <p className="text-body text-text-primary">{t("success")}</p>
            </div>
          ) : (
            <form
              onSubmit={submit}
              className="flex flex-col gap-[var(--spacing-space-24)]"
              noValidate
            >
              {/* First row: 530 x 52, gap: 12 */}
              <div className="grid gap-[var(--spacing-space-12)] sm:grid-cols-2">
                <FloatingField id={`${formId}-name`} label={t("name")}>
                  <Input
                    id={`${formId}-name`}
                    name="name"
                    required
                    autoComplete="name"
                    placeholder={t("namePlaceholder")}
                    className={floatingInputClass}
                  />
                </FloatingField>

                <FloatingField id={`${formId}-email`} label={t("email")}>
                  <Input
                    id={`${formId}-email`}
                    name="email"
                    type="email"
                    required
                    autoComplete="email"
                    placeholder={t("emailPlaceholder")}
                    className={floatingInputClass}
                  />
                </FloatingField>
              </div>

              <FloatingField id={`${formId}-phone`} label={t("phone")}>
                <Input
                  id={`${formId}-phone`}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  placeholder={t("phonePlaceholder")}
                  className={floatingInputClass}
                />
              </FloatingField>

              <FloatingField id={`${formId}-message`} label={t("message")}>
                <Textarea
                  id={`${formId}-message`}
                  name="message"
                  required
                  rows={4}
                  placeholder={t("messagePlaceholder")}
                  className={floatingTextareaClass}
                />
              </FloatingField>

              {error ? (
                <p className="text-body-small text-danger">{error}</p>
              ) : null}

              <Button
                type="submit"
                className="h-[var(--spacing-dim-44)] w-full cursor-pointer rounded-[var(--radius-999)] bg-primary text-body font-medium text-text-inverse transition-colors hover:bg-primary/90 sm:w-auto sm:px-8"
              >
                {t("submit")}
              </Button>
            </form>
          )}
        </div>
      </LayoutWrapper>
    </section>
  );
}

const floatingInputClass =
  "h-[52px] border-border-default bg-background-primary px-3 py-[13px] text-body font-medium text-text-primary shadow-none placeholder:text-body placeholder:font-normal placeholder:text-text-disabled hover:border-primary focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary dark:bg-background-primary";

const floatingTextareaClass =
  "min-h-[149px] resize-none border-border-default bg-background-primary p-3 text-body font-medium text-text-primary shadow-none placeholder:text-body placeholder:font-normal placeholder:text-text-disabled hover:border-primary focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary dark:bg-background-primary";

function FloatingField({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      {children}
      <Label
        htmlFor={id}
        className="pointer-events-none absolute -top-2.5 start-3 z-10 bg-background-primary px-1.5 text-caption font-medium text-text-secondary"
      >
        {label}
      </Label>
    </div>
  );
}

function ContactRow({
  label,
  href,
  icon,
  children,
}: {
  label: string;
  href: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-[var(--spacing-space-12)]">
      <span className="shrink-0 text-primary [&_svg]:size-6" aria-hidden>
        {icon}
      </span>
      <div className="flex min-w-0 flex-col gap-[var(--spacing-space-4)]">
        <p className="text-[13px] font-medium leading-[1.1] text-justify text-text-secondary">
          {label}
        </p>
        <a
          className="block truncate text-body font-medium leading-[1.5] text-justify text-text-primary transition-colors hover:text-primary"
          href={href}
        >
          {children}
        </a>
      </div>
    </div>
  );
}
