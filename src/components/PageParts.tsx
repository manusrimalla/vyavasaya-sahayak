import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n";

export function PageHeading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="font-display text-3xl font-extrabold text-primary-deep sm:text-4xl">{title}</h1>
      {subtitle && <p className="mt-1 max-w-2xl text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function Page({ children, narrow = false }: { children: ReactNode; narrow?: boolean }) {
  return <div className={`mx-auto px-4 py-8 ${narrow ? "max-w-3xl" : "max-w-6xl"}`}>{children}</div>;
}

export function RouteError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const { L } = useI18n();
  console.error(error);
  return (
    <Page narrow>
      <h1 className="font-display text-2xl font-bold">{L("This page could not load", "ఈ పేజీ తెరుచుకోలేదు")}</h1>
      <p className="mt-2 text-muted-foreground">{L("Please check your internet and try again.", "మీ ఇంటర్నెట్ చూసి మళ్లీ ప్రయత్నించండి.")}</p>
      <button
        type="button"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
        className="mt-4 rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground"
      >
        {L("Try again", "మళ్లీ ప్రయత్నించు")}
      </button>
    </Page>
  );
}

export function RouteNotFound() {
  const { L } = useI18n();
  return (
    <Page narrow>
      <h1 className="font-display text-2xl font-bold">{L("Not found", "కనబడలేదు")}</h1>
      <Link to="/dashboard" className="mt-4 inline-block font-medium text-primary underline">
        {L("Go to dashboard", "డాష్‌బోర్డ్‌కు వెళ్ళండి")}
      </Link>
    </Page>
  );
}
