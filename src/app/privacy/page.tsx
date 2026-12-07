import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy — Özgür Ablak",
  description:
    "Privacy information for optional analytics on the Özgür Ablak portfolio.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-surface px-5 pt-28 pb-24 text-ink md:px-8 md:pt-36">
      <article className="mx-auto max-w-[48rem]">
        <p className="text-sm font-medium tracking-[0.12em] text-accent uppercase">
          Privacy
        </p>
        <h1 className="mt-4 text-[clamp(2.2rem,6vw,4.5rem)] font-semibold leading-none tracking-tight">
          Your choice comes first.
        </h1>
        <p className="mt-6 max-w-[42rem] text-base leading-relaxed text-ink-muted">
          This portfolio does not load optional analytics until you accept
          them. You can reject or withdraw consent without losing any site
          functionality.
        </p>

        <div className="mt-12 space-y-10 text-[0.98rem] leading-[1.75] text-ink-muted">
          <section aria-labelledby="controller-heading">
            <h2
              id="controller-heading"
              className="text-xl font-semibold text-ink"
            >
              Controller and contact
            </h2>
            <p className="mt-3">
              Özgür Ablak is responsible for this portfolio and its optional
              analytics. Privacy questions or data-rights requests can be sent
              to the contact address shown in the site’s Connect section.
            </p>
          </section>

          <section aria-labelledby="choice-heading">
            <h2 id="choice-heading" className="text-xl font-semibold text-ink">
              Your analytics choice
            </h2>
            <p className="mt-3">
              Your Accept or Reject choice is stored locally in your browser
              under <code>analytics_consent_v1</code>. This preference is
              necessary to remember your request and is not used for
              advertising. Use the persistent Privacy settings control to
              change or withdraw your choice.
            </p>
          </section>

          <section aria-labelledby="providers-heading">
            <h2
              id="providers-heading"
              className="text-xl font-semibold text-ink"
            >
              Optional providers
            </h2>
            <div className="mt-3 space-y-4">
              <p>
                <strong className="text-ink">Google Analytics 4</strong>{" "}
                (measurement ID <code>G-VTZ4NEKD2K</code>) measures page,
                section, project and interaction events. Advertising storage,
                ad-user data and ad personalisation signals are denied.
              </p>
              <p>
                <strong className="text-ink">Microsoft Clarity</strong>{" "}
                (project ID <code>xer0ubl8wt</code>) provides interaction
                analytics and session replay after consent. Sensitive form
                values are not intentionally collected by this portfolio.
              </p>
              <p>
                These services may process event timestamps, interaction
                categories, browser/device information, referrer information
                and network information such as an IP address. Custom events
                do not send email addresses, mail links, destination URLs or
                visitor identities.
              </p>
            </div>
          </section>

          <section aria-labelledby="basis-heading">
            <h2 id="basis-heading" className="text-xl font-semibold text-ink">
              Purpose and legal basis
            </h2>
            <p className="mt-3">
              Analytics is used to understand which portfolio content is
              useful and where the experience can improve. Processing and
              access to analytics storage are based on your consent under
              Article 6(1)(a) GDPR and the applicable German ePrivacy rules.
              You may withdraw consent at any time with effect for the future.
            </p>
          </section>

          <section aria-labelledby="recipients-heading">
            <h2
              id="recipients-heading"
              className="text-xl font-semibold text-ink"
            >
              Recipients, transfers and retention
            </h2>
            <p className="mt-3">
              Analytics data is processed by Google and Microsoft and may be
              handled outside the European Economic Area under the safeguards
              offered by those providers. Provider account retention settings
              must be verified before this change is released; this notice
              must then be updated with the confirmed periods.
            </p>
          </section>

          <section aria-labelledby="rights-heading">
            <h2 id="rights-heading" className="text-xl font-semibold text-ink">
              Your rights
            </h2>
            <p className="mt-3">
              Depending on the circumstances, you may request access,
              correction, deletion, restriction, portability or objection,
              and you may complain to a competent data-protection authority.
              Withdrawal does not affect processing that occurred before it.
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
          <p className="mt-5 text-xs text-ink-muted">
            Last updated: 7 December 2026
          </p>
        </div>
      </article>
    </main>
  );
}
