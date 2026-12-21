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

const SECTION_IDS = [
  "work",
  "my-products",
  "films",
  "about",
  "contact",
] as const;

declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
    clarity?: (...args: unknown[]) => void;
    __clarityBlocked?: boolean;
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
      page_name:
        pathname === "/privacy"
          ? "privacy"
          : pathname === "/impressum"
            ? "impressum"
            : "portfolio",
    });
  }, [allowed, pathname]);

  return null;
}

/**
 * Production-only analytics, gated by explicit consent.
 * - `?internal=1` / `?internal=0` toggles localStorage.internal_traffic
 *   (on first load and on every client-side navigation)
 * - Unknown/rejected/internal visits load nothing and emit no custom events
 * - If consent is withdrawn or internal mode turns on after scripts loaded,
 *   GA is hard-disabled and Clarity receives a documented denial before it is
 *   stopped. A later acceptance loads a fresh tag.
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

  if (allowed && typeof window !== "undefined") {
    // Script setup runs before this component's effect, so a prior lock has
    // to be released during render or the new tag cannot install.
    restoreClarityNetwork();
    unlockClarity();
    cancelCookieSweep();
  }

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
      } else {
        window.gtag?.("consent", "update", {
          analytics_storage: "denied",
          ad_storage: "denied",
          ad_user_data: "denied",
          ad_personalization: "denied",
        });
        withdrawClarity();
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

    const flushSectionVisit = (id: string, start: number, now: number) => {
      const seconds = Math.round((now - start) / 1000);
      if (seconds < 1) return;
      // Send this visit only. GA4 sums event values, so a cumulative total
      // would count earlier visits again.
      sendSectionEvent("section_time", { section_id: id, seconds });
    };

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
          flushSectionVisit(id, start, now);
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
        flushSectionVisit(id, start, now);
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
            {`window.__clarityBlocked = false;
window.clarity = function(){(window.clarity.q=window.clarity.q||[]).push(arguments)};
(function(c,l,a,r,i,t,y){
t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
})(window, document, "clarity", "script", "${CLARITY_ID}");
window.clarity("consentv2", {
  ad_Storage: "denied",
  analytics_Storage: "granted"
});
document.documentElement.dataset.clarityConsent = "granted";`}
          </Script>
        </>
      ) : null}
    </>
  );
}

function withdrawClarity() {
  const clarity = window.clarity;
  if (typeof clarity === "function") {
    // Documented denial clears Clarity cookies. Clarity then starts a
    // cookieless session, so the tag is stopped and later requests are blocked.
    clarity("consentv2", {
      ad_Storage: "denied",
      analytics_Storage: "denied",
    });
    clarity("stop");
    document.documentElement.dataset.clarityConsent = "denied";
  }

  blockClarityNetwork();
  lockClarity();
  document
    .querySelectorAll('script[src*="clarity.ms"], script#microsoft-clarity')
    .forEach((node) => node.remove());
  scheduleCookieSweep();
}

function lockClarity() {
  window.__clarityBlocked = true;
  Object.defineProperty(window, "clarity", {
    configurable: true,
    writable: false,
    value: function clarityBlocked() {
      // Discard later start/consent calls from the withdrawn session.
    },
  });
}

function unlockClarity() {
  const descriptor = Object.getOwnPropertyDescriptor(window, "clarity");
  if (descriptor && descriptor.writable === false) {
    delete window.clarity;
  }
  window.__clarityBlocked = false;
}

let cookieSweepTimers: number[] = [];

function scheduleCookieSweep() {
  cancelCookieSweep();
  cookieSweepTimers = [0, 400, 1200].map((delay) =>
    window.setTimeout(clearAnalyticsCookies, delay),
  );
}

function cancelCookieSweep() {
  for (const timer of cookieSweepTimers) window.clearTimeout(timer);
  cookieSweepTimers = [];
}

type ClarityNetworkGuard = {
  fetch: typeof window.fetch;
  beacon: typeof navigator.sendBeacon;
  open: typeof XMLHttpRequest.prototype.open;
  send: typeof XMLHttpRequest.prototype.send;
};

let clarityNetworkGuard: ClarityNetworkGuard | null = null;

function requestIsClarity(input: unknown): boolean {
  const value =
    typeof input === "string"
      ? input
      : input instanceof URL
        ? input.href
        : typeof Request !== "undefined" && input instanceof Request
          ? input.url
          : "";
  return value.includes("clarity.ms");
}

function blockClarityNetwork() {
  if (clarityNetworkGuard) return;
  const originalFetch = window.fetch.bind(window);
  const originalBeacon = navigator.sendBeacon.bind(navigator);
  const originalOpen = XMLHttpRequest.prototype.open;
  const originalSend = XMLHttpRequest.prototype.send;
  clarityNetworkGuard = {
    fetch: window.fetch,
    beacon: navigator.sendBeacon,
    open: originalOpen,
    send: originalSend,
  };

  window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
    if (requestIsClarity(input)) {
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    return originalFetch(input, init);
  }) as typeof window.fetch;

  navigator.sendBeacon = ((url: string | URL, data?: BodyInit | null) => {
    if (requestIsClarity(url)) return true;
    return originalBeacon(url, data);
  }) as typeof navigator.sendBeacon;

  XMLHttpRequest.prototype.open = function clarityOpen(
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ) {
    Object.defineProperty(this, "__clarityRequest", {
      value: requestIsClarity(url),
      configurable: true,
    });
    return originalOpen.call(
      this,
      method,
      url,
      async ?? true,
      username,
      password,
    );
  };

  XMLHttpRequest.prototype.send = function claritySend(
    body?: Document | XMLHttpRequestBodyInit | null,
  ) {
    if (
      "__clarityRequest" in this &&
      (this as XMLHttpRequest & { __clarityRequest?: boolean }).__clarityRequest
    ) {
      return;
    }
    return originalSend.call(this, body);
  };
}

function restoreClarityNetwork() {
  if (!clarityNetworkGuard) return;
  window.fetch = clarityNetworkGuard.fetch;
  navigator.sendBeacon = clarityNetworkGuard.beacon;
  XMLHttpRequest.prototype.open = clarityNetworkGuard.open;
  XMLHttpRequest.prototype.send = clarityNetworkGuard.send;
  clarityNetworkGuard = null;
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
