"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  setAnalyticsConsent,
  useAnalyticsPermission,
  type AnalyticsConsent,
} from "@/lib/analytics-consent";

const buttonBase =
  "inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-full border px-5 text-sm font-medium tracking-wide transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]";

function ChoiceButtons({
  onChoose,
}: {
  onChoose: (choice: Exclude<AnalyticsConsent, null>) => void;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={() => onChoose("denied")}
        className={`${buttonBase} border-ink/35 text-ink hover:border-ink/60 hover:bg-ink/5`}
      >
        Reject analytics
      </button>
      <button
        type="button"
        onClick={() => onChoose("granted")}
        className={`${buttonBase} border-accent bg-accent text-[#0c0907] hover:bg-[#d6a467]`}
      >
        Accept analytics
      </button>
    </div>
  );
}

export function ConsentControls() {
  const { consent, internal } = useAnalyticsPermission();
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (preferencesOpen && !dialog.open) dialog.showModal();
    if (!preferencesOpen && dialog.open) dialog.close();
  }, [preferencesOpen]);

  const choose = (choice: Exclude<AnalyticsConsent, null>) => {
    setAnalyticsConsent(choice);
    setPreferencesOpen(false);
  };

  if (internal) return null;

  return (
    <>
      {consent === null ? (
        <aside
          aria-label="Analytics privacy choice"
          className="fixed inset-x-4 bottom-4 z-[120] mx-auto max-w-[46rem] rounded-[1.15rem] border border-line bg-[#14110f] p-5 text-ink shadow-[0_18px_60px_rgba(0,0,0,0.5)] sm:p-6"
        >
          <h2 className="text-lg font-semibold tracking-tight">
            Optional analytics
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            With your permission, Google Analytics and Microsoft Clarity help
            improve this portfolio. Rejecting has no effect on the site.
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            No analytics loads before you choose.{" "}
            <Link
              href="/privacy"
              className="text-accent underline underline-offset-4 hover:text-[#d6a467]"
            >
              Read the privacy policy
            </Link>
            .
          </p>
          <div className="mt-5">
            <ChoiceButtons onChoose={choose} />
          </div>
        </aside>
      ) : (
        <button
          type="button"
          onClick={() => setPreferencesOpen(true)}
          className="fixed bottom-4 left-4 z-[90] inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-[#14110f]/95 px-4 text-xs font-medium tracking-wide text-ink-muted transition-colors hover:border-ink/40 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
        >
          Privacy settings
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="analytics-preferences-title"
        onCancel={(event) => {
          event.preventDefault();
          setPreferencesOpen(false);
        }}
        onClose={() => setPreferencesOpen(false)}
        className="m-auto w-[min(34rem,calc(100%-2rem))] rounded-[1.15rem] border border-line bg-[#14110f] p-0 text-ink shadow-[0_18px_70px_rgba(0,0,0,0.65)] backdrop:bg-black/75"
      >
        <div className="p-5 sm:p-6">
          <div className="flex items-start justify-between gap-5">
            <div>
              <h2
                id="analytics-preferences-title"
                className="text-xl font-semibold tracking-tight"
              >
                Analytics preferences
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Current choice:{" "}
                <span className="text-ink">
                  {consent === "granted" ? "Accepted" : "Rejected"}
                </span>
                . You can change or withdraw it at any time.
              </p>
            </div>
            <button
              type="button"
              aria-label="Close privacy settings"
              onClick={() => setPreferencesOpen(false)}
              className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-line text-xl text-ink transition-colors hover:border-ink/50"
            >
              ×
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-ink-muted">
            Analytics is optional. Advertising storage stays disabled. See the{" "}
            <Link
              href="/privacy"
              onClick={() => setPreferencesOpen(false)}
              className="text-accent underline underline-offset-4 hover:text-[#d6a467]"
            >
              privacy policy
            </Link>{" "}
            for providers and data details.
          </p>

          <div className="mt-6">
            <ChoiceButtons onChoose={choose} />
          </div>
        </div>
      </dialog>
    </>
  );
}
