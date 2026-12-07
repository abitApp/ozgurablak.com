"use client";

import { Suspense, useEffect, useRef, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import Script from "next/script";
import { ConsentControls } from "@/components/analytics/ConsentControls";
import { useAnalyticsPermission } from "@/lib/analytics-consent";
import { sendAnalyticsEvent } from "@/lib/analytics";
import {
  syncInternalFlagFromUrl,
} from "@/lib/internal-traffic";

/** Public Measurement ID — also set NEXT_PUBLIC_GA_ID in Vercel if preferred. */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID ?? "G-VTZ4NEKD2K";
const CLARITY_ID = "xer0ubl8wt";
const DEBUG_MODE = process.env.NEXT_PUBLIC_ANALYTICS_DEBUG === "true";

const SECTION_IDS = ["work", "my-products", "about", "contact"] as const;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
  }
}

function sendSectionEvent(
  eventName: "section_view" | "section_time",
  params: Record<string, string | number>,
) {
  sendAnalyticsEvent(eventName, params);
}

const noopSubscribe = () => () => {};

/** Re-applies `?internal=1|0` on every client-side navigation. */
function InternalTrafficWatcher() {
  const search = useSearchParams().toString();

  useEffect(() => {
    syncInternalFlagFromUrl(search ? `?${search}` : "");
  }, [search]);

  return null;
}

function ClientPageViewWatcher({ allowed }: { allowed: boolean }) {
  const pathname = usePathname();
  const previousPathRef = useRef(pathname);

  useEffect(() => {
    if (!allowed) {
      previousPathRef.current = pathname;
      return;
    }
    if (previousPathRef.current === pathname) return;
    previousPathRef.current = pathname;
    sendAnalyticsEvent("page_view", {
      page_name: pathname === "/privacy" ? "privacy" : "portfolio",
    });
  }, [allowed, pathname]);

  return null;
}

/**
 * Production-only analytics, gated by explicit consent.
 * - `?internal=1` / `?internal=0` toggles localStorage.internal_traffic
 *   (on first load and on every client-side navigation)
 * - Unknown/rejected/internal visits load nothing and emit no custom events
 * - If the flag turns on after scripts already loaded, GA is hard-disabled via
 *   `ga-disable-<ID>` and Clarity is told to stop; switching back re-enables GA
 *   and restarts Clarity (`clarity("start")`) without a reload
 */
export function SiteAnalytics() {
  // false on the server and during hydration, true afterwards (production only).
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => process.env.NODE_ENV === "production",
    () => false,
  );
  const { allowed: permissionGranted } = useAnalyticsPermission();
  const allowed = ready && permissionGranted;

  // Consent withdrawal and internal mode both hard-stop already loaded tools.
  useEffect(() => {
    if (!ready) return;
    (window as unknown as Record<string, unknown>)[`ga-disable-${GA_ID}`] =
      !allowed;

    try {
      if (allowed) {
        window.gtag?.("consent", "update", {
          analytics_storage: "granted",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        window.clarity?.("start");
        window.clarity?.("consentv2", {
          ad_Storage: "denied",
          analytics_Storage: "granted",
        });
      } else {
        window.gtag?.("consent", "update", {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        window.clarity?.("consentv2", {
          ad_Storage: "denied",
          analytics_Storage: "denied",
        });
        window.clarity?.("stop");
        clearAnalyticsCookies();
      }
    } catch {
      // best effort — tracking must never break the page
    }
  }, [ready, allowed]);

  useEffect(() => {
    if (!allowed) return;

    const viewed = new Set<string>();
    const enteredAt = new Map<string, number>();
    const totalMs = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        const now = performance.now();
        for (const entry of entries) {
          const id = entry.target.id;
          if (!id) continue;

          const visible = entry.isIntersecting;

          if (visible) {
            if (!viewed.has(id)) {
              viewed.add(id);
              sendSectionEvent("section_view", { section_id: id });
            }
            if (!enteredAt.has(id)) {
              enteredAt.set(id, now);
            }
            continue;
          }

          const start = enteredAt.get(id);
          if (start === undefined) continue;
          enteredAt.delete(id);
          const next = (totalMs.get(id) ?? 0) + (now - start);
          totalMs.set(id, next);
          sendSectionEvent("section_time", {
            section_id: id,
            seconds: Math.round(next / 1000),
          });
        }
      },
      // A central viewport band works for both short and very tall sections.
      { threshold: 0, rootMargin: "-30% 0px -50% 0px" },
    );

    for (const id of SECTION_IDS) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => {
      const now = performance.now();
      for (const [id, start] of enteredAt) {
        const next = (totalMs.get(id) ?? 0) + (now - start);
        sendSectionEvent("section_time", {
          section_id: id,
          seconds: Math.round(next / 1000),
        });
      }
      observer.disconnect();
    };
  }, [allowed]);

  return (
    <>
      {/* useSearchParams must sit in Suspense so static pages still prerender. */}
      <Suspense fallback={null}>
        <InternalTrafficWatcher />
        <ClientPageViewWatcher allowed={allowed} />
      </Suspense>
      <ConsentControls />
      {allowed ? (
        <>
          <Script
            id="_next-ga"
            src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`}
            strategy="afterInteractive"
          />
          <Script id="_next-ga-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];
function gtag(){window.dataLayer.push(arguments);}
window.gtag=gtag;
gtag('consent', 'default', {
  analytics_storage: 'granted',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied'
});
gtag('js', new Date());
gtag('config', '${GA_ID}', {
  allow_google_signals: false,
  allow_ad_personalization_signals: false${DEBUG_MODE ? ",\n  debug_mode: true" : ""}
});`}
          </Script>
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${CLARITY_ID}");
window.clarity("consentv2", {
  ad_Storage: "denied",
  analytics_Storage: "granted"
});`}
          </Script>
        </>
      ) : null}
    </>
  );
}

function clearAnalyticsCookies() {
  const names = document.cookie
    .split(";")
    .map((part) => part.split("=")[0]?.trim())
    .filter(
      (name): name is string =>
        Boolean(name) &&
        (name === "_ga" ||
          name.startsWith("_ga_") ||
          name === "_clck" ||
          name === "_clsk" ||
          name === "CLID"),
    );
  const host = window.location.hostname;
  const parent = host.startsWith("www.") ? host.slice(4) : host;

  for (const name of names) {
    for (const domain of ["", host, `.${host}`, parent, `.${parent}`]) {
      document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax${
        domain ? `; Domain=${domain}` : ""
      }`;
    }
  }
}
