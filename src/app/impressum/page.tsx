import type { Metadata } from "next";
import Link from "next/link";
import { controller } from "@/content/legal";

export const metadata: Metadata = {
  title: "Impressum — Özgür Ablak",
  description: "Provider identification for the Özgür Ablak portfolio.",
};

const textLink =
  "text-accent underline underline-offset-4 hover:text-[#d6a467]";

export default function ImpressumPage() {
  return (
    <main className="min-h-screen bg-surface px-5 pt-28 pb-24 text-ink md:px-8 md:pt-36">
      <article className="mx-auto max-w-[48rem]">
        <p className="text-sm font-medium tracking-[0.12em] text-accent uppercase">
          Legal
        </p>
        <h1 className="mt-4 text-[clamp(2.2rem,6vw,4.5rem)] font-semibold leading-none tracking-tight">
          Impressum
        </h1>
        <p className="mt-6 max-w-[42rem] text-base leading-relaxed text-ink-muted">
          Provider identification under § 5 of the German Digitale-Dienste-Gesetz
          (DDG).
        </p>

        <div className="mt-12 space-y-10 text-[0.98rem] leading-[1.75] text-ink-muted">
          <section aria-labelledby="provider-heading">
            <h2 id="provider-heading" className="text-xl font-semibold text-ink">
              Provider
            </h2>
            <p className="mt-3 text-ink">{controller.name}</p>
            {/* Postal address renders from controller.postalAddress in
                src/content/legal.ts. LOCAL ENTRY REQUIRED. */}
            {controller.postalAddress ? (
              <p className="mt-3 whitespace-pre-line">{controller.postalAddress}</p>
            ) : null}
            <p className="mt-3">
              Email:{" "}
              <a href={`mailto:${controller.email}`} className={textLink}>
                {controller.email}
              </a>
            </p>
          </section>

          <section aria-labelledby="analytics-notice-heading">
            <h2
              id="analytics-notice-heading"
              className="text-xl font-semibold text-ink"
            >
              Analytics
            </h2>
            <p className="mt-3">
              Optional analytics are described in the{" "}
              <Link href="/privacy" className={textLink}>
                privacy policy
              </Link>
              . The controller named there is the same person.
            </p>
          </section>
        </div>

        <div className="mt-14 border-t border-line pt-7">
          <Link
            href="/#top"
            className="inline-flex min-h-11 items-center rounded-full border border-ink/30 px-5 text-sm font-medium text-ink transition-colors hover:border-accent hover:text-accent"
          >
            Back to portfolio
          </Link>
        </div>
      </article>
    </main>
  );
}
