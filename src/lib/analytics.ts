import { analyticsMaySend } from "@/lib/analytics-consent";
import { isInternalTraffic } from "@/lib/internal-traffic";

type AnalyticsValue = string | number;

export type ModalAnalyticsPayload = {
  modal_type: "case_study" | "work";
  modal_id: string;
  modal_title: string;
};

export type ProjectAnalyticsPayload = {
  project_id: string;
  project_name: string;
};

export type CarouselSlidePayload = ProjectAnalyticsPayload & {
  carousel_id: "selected_works";
  slide_id: string;
  slide_title: string;
  slide_index: number;
};

export type ProjectStoryPayload = ProjectAnalyticsPayload & {
  story_id: string;
  story_title: string;
  story_index: number;
};

export type CaseStudySectionPayload = ProjectAnalyticsPayload & {
  section_id: string;
  section_title: string;
  section_index: number;
};

export type ContactClickPayload = {
  contact_method: "email" | "copy_email";
};

export type ExternalLinkPayload = {
  link_type:
    | "linkedin"
    | "cv"
    | "app_store"
    | "google_play"
    | "portfolio_reference";
  destination_category: "social" | "document" | "app_store" | "reference";
};

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function sendAnalyticsEvent(
  eventName: string,
  payload: Record<string, AnalyticsValue>,
): boolean {
  // Never queue a pre-consent event for later delivery.
  if (
    typeof window === "undefined" ||
    isInternalTraffic() ||
    !analyticsMaySend()
  ) {
    return false;
  }

  if (typeof window.gtag !== "function") {
    window.dataLayer = window.dataLayer ?? [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  window.gtag("event", eventName, payload);
  return true;
}

/** Fire when a case-study or Other Works modal opens / switches content. */
export function trackModalView(payload: ModalAnalyticsPayload) {
  sendAnalyticsEvent("modal_view", payload);
}

/** Fire when that modal closes. */
export function trackModalClose(payload: ModalAnalyticsPayload) {
  sendAnalyticsEvent("modal_close", payload);
}

/** Compatibility event is modal_view; this is the canonical project-open event. */
export function trackProjectOpen(payload: ProjectAnalyticsPayload) {
  sendAnalyticsEvent("project_open", payload);
}

/** Selected Works carousel only — story tabs and modal sections have own events. */
export function trackCarouselSlideView(payload: CarouselSlidePayload) {
  sendAnalyticsEvent("carousel_slide_view", payload);
}

/** Challenge / Approach / Impact tab becomes visible on the active project card. */
export function trackProjectStoryView(payload: ProjectStoryPayload) {
  sendAnalyticsEvent("project_story_view", payload);
}

/** A case-study modal section finishes its soft content switch. */
export function trackCaseStudySectionView(payload: CaseStudySectionPayload) {
  sendAnalyticsEvent("case_study_section_view", payload);
}

export function trackProjectTimeSpent(
  payload: ProjectAnalyticsPayload & { time_seconds: number },
) {
  sendAnalyticsEvent("project_time_spent", payload);
}

export function trackContactClick(payload: ContactClickPayload) {
  sendAnalyticsEvent("contact_click", payload);
}

export function trackExternalLinkClick(payload: ExternalLinkPayload) {
  sendAnalyticsEvent("external_link_click", payload);
}

export type FilmAnalyticsPayload = {
  film_id: string;
  film_title: string;
};

/** Fire when a Creative Films modal opens. */
export function trackFilmOpen(payload: FilmAnalyticsPayload) {
  sendAnalyticsEvent("film_open", payload);
}

/** Fire only when the YouTube player reports PLAYING. */
export function trackFilmPlay(payload: FilmAnalyticsPayload) {
  sendAnalyticsEvent("film_play", payload);
}

/** Fire only when the YouTube player reports ENDED. */
export function trackFilmComplete(payload: FilmAnalyticsPayload) {
  sendAnalyticsEvent("film_complete", payload);
}
