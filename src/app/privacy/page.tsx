import type { Metadata } from "next";
import Link from "next/link";
import { controller } from "@/content/legal";

export const metadata: Metadata = {
  title: "Privacy — Özgür Ablak",
  description:
    "Privacy information for optional analytics and YouTube film embeds on the Özgür Ablak portfolio.",
};

const textLink =
  "text-accent underline underline-offset-4 hover:text-[#d6a467]";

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
          functionality.           Film players from YouTube stay unloaded until you
          press Play on a film thumbnail.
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
              {controller.name} is the controller for this portfolio and its
              optional analytics. Privacy questions and data-rights requests
              can be sent to{" "}
              <a href={`mailto:${controller.email}`} className={textLink}>
                {controller.email}
              </a>
              .
            </p>
            {/* Postal address renders from controller.postalAddress. */}
            {controller.postalAddress ? (
              <p className="mt-3 whitespace-pre-line">{controller.postalAddress}</p>
            ) : null}
            <div className="mt-4 space-y-3">
              <p>
                The supervisory authority for a private controller established
                in Nordrhein-Westfalen is the Landesbeauftragte für Datenschutz
                und Informationsfreiheit Nordrhein-Westfalen (LDI NRW).
              </p>
              <p>
                Postal address: Postfach 20 04 44, 40102 Düsseldorf, Germany.
                Visitor address: Kavalleriestraße 2–4, 40213 Düsseldorf.
                Telephone: +49 211 38424-0. Email:{" "}
                <a href="mailto:poststelle@ldi.nrw.de" className={textLink}>
                  poststelle@ldi.nrw.de
                </a>
                . Website:{" "}
                <a href="https://www.ldi.nrw.de/kontakt" className={textLink}>
                  ldi.nrw.de/kontakt
                </a>
                .
              </p>
            </div>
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
                section, project and interaction events. For this property,
                Google signals are off and user-provided data collection is
                off. Advertising storage, ad-user data and ad personalisation
                signals are denied. The site does not send email addresses,
                phone numbers or postal addresses to Google.
              </p>
              <p>
                <strong className="text-ink">Microsoft Clarity</strong>{" "}
                (project ID <code>xer0ubl8wt</code>) provides interaction
                analytics and session replay after consent. In this project,
                cookies are off, so page views are not linked into a
                multi-page session. Masking is Balanced: Microsoft masks
                content it classifies as sensitive, including numbers and
                email addresses, and input fields and dropdowns are masked in
                every mode. Masked content is not uploaded. Bot detection is
                on, so Clarity excludes traffic it identifies as automated
                from its session counts and analytics.
              </p>
              <p>
                These services may process event timestamps, interaction
                categories, browser and device information, referrer
                information and network information such as an IP address.
                Custom events do not send email addresses, mail links,
                destination URLs or visitor identities.
              </p>
            </div>
          </section>

          <section aria-labelledby="youtube-heading">
            <h2
              id="youtube-heading"
              className="text-xl font-semibold text-ink"
            >
              YouTube film embeds
            </h2>
            <div className="mt-3 space-y-4">
              <p>
                Creative Films on this portfolio are hosted on YouTube. The
                site shows a local thumbnail and a short notice first. A
                YouTube player is requested only after you press{" "}
                <strong className="text-ink">Play</strong> on a film
                thumbnail. Until then, this site does not contact YouTube for
                that film.
              </p>
              <p>
                After you press Play, the embed is requested from{" "}
                <code>youtube-nocookie.com</code>, Google’s privacy-enhanced
                YouTube embed domain. Google may process technical data needed
                to deliver the player, such as your IP address, browser and
                device information, and the playback request. Google’s
                processing is described in{" "}
                <a
                  href="https://policies.google.com/privacy"
                  className={textLink}
                  rel="noreferrer"
                  target="_blank"
                >
                  Google’s privacy policy
                </a>
                .
              </p>
              <p>
                Playing a film is a separate choice from optional Google
                Analytics and Microsoft Clarity. Rejecting analytics does not
                load YouTube, and playing a film does not turn analytics on.
                Closing the film stops playback and removes the player from
                the page.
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
            <div className="mt-3 space-y-4">
              <p>
                <strong className="text-ink">Google Analytics retention</strong>{" "}
                for property <code>G-VTZ4NEKD2K</code> is 14 months for event
                data and 14 months for user data. Google deletes stored
                user-level and event-level data after the selected period.
                Google states that this retention control does not change how
                long standard aggregated reports are kept.
              </p>
              <p>
                <strong className="text-ink">Microsoft Clarity retention</strong>{" "}
                follows Microsoft’s published periods: playback data for 30
                days, labeled or favorited sessions for 9 months, click data
                for 9 months, and heatmaps for 9 months. Microsoft deletes
                that data, including backups, after the period.
              </p>
              <p>
                <strong className="text-ink">Google transfers.</strong> For
                people in the European Economic Area, Google’s measurement
                terms name Google Ireland Limited as the end controller.
                Sending this site’s analytics data to Google Ireland is a
                transfer inside the EEA. Google’s terms state that controller
                standard contractual clauses are not required for that
                transfer because Google Ireland Limited is established in
                Ireland. Where Google then transfers European personal
                information to the United States for these analytics products,
                Google states that it relies on the EU–US Data Privacy
                Framework, and that it may use the European Commission’s
                standard contractual clauses when it is not using that
                framework.
              </p>
              <p>
                <strong className="text-ink">Microsoft transfers.</strong>{" "}
                Microsoft states that Clarity customers in the EU contract
                with Microsoft Ireland Operations Limited, and that this
                company has standard contractual clauses with Microsoft
                Corporation in the United States for transfers between them.
                Clarity states that its data is stored in Microsoft data
                centers in the United States.
              </p>
              <p>
                This site can delete the analytics cookies it can read on its
                own domain. With Clarity cookies turned off for this project,
                Clarity is not set to store its own cookies. Cookies set on a
                provider domain are outside this site’s control.
              </p>
            </div>
          </section>

          <section aria-labelledby="rights-heading">
            <h2 id="rights-heading" className="text-xl font-semibold text-ink">
              Your rights
            </h2>
            <p className="mt-3">
              Depending on the circumstances, you may request access,
              correction, deletion, restriction, portability or objection.
              You may also complain to the LDI NRW at the address above.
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
            Last updated: 21 December 2026
          </p>
        </div>
      </article>
    </main>
  );
}
