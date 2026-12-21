"use client";

import Image from "next/image";
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import type { CreativeFilm } from "@/content/films";
import { trackFilmComplete, trackFilmPlay } from "@/lib/analytics";

const FADE_MS = 300;

type FilmYTPlayer = {
  pauseVideo: () => void;
  destroy: () => void;
};

type FilmYTNamespace = {
  Player: new (
    element: HTMLElement | string,
    options?: {
      events?: {
        onStateChange?: (event: { data: number }) => void;
      };
    },
  ) => FilmYTPlayer;
  PlayerState: { PLAYING: number; ENDED: number };
};

function getFocusable(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    ),
  ).filter(
    (el) =>
      !el.hasAttribute("disabled") &&
      el.tabIndex !== -1 &&
      el.tagName !== "IFRAME",
  );
}

function loadYouTubeIframeApi(): Promise<FilmYTNamespace> {
  const win = window as unknown as {
    YT?: FilmYTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  };

  if (win.YT?.Player) {
    return Promise.resolve(win.YT);
  }

  return new Promise((resolve, reject) => {
    const previous = win.onYouTubeIframeAPIReady;
    win.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (win.YT?.Player) resolve(win.YT);
      else reject(new Error("YouTube API unavailable"));
    };

    if (
      !document.querySelector(
        'script[src="https://www.youtube.com/iframe_api"]',
      )
    ) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => reject(new Error("YouTube API failed to load"));
      document.head.appendChild(tag);
    }
  });
}

function youtubeNocookieSrc(videoId: string) {
  const origin =
    typeof window !== "undefined"
      ? `&origin=${encodeURIComponent(window.location.origin)}`
      : "";
  return `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&rel=0&playsinline=1&autoplay=0${origin}`;
}

function FilmPoster({ film }: { film: CreativeFilm }) {
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[1.1rem] border border-[#43362F] bg-[#211B18]">
      {film.thumbnail.kind === "image" ? (
        <Image
          src={film.thumbnail.src}
          alt={film.thumbnail.alt}
          width={film.thumbnail.width}
          height={film.thumbnail.height}
          sizes="(max-width: 768px) 92vw, min(64rem, 100vw)"
          className="absolute inset-0 h-full w-full object-cover object-center"
          draggable={false}
        />
      ) : (
        <div
          id={`${film.thumbnail.id}-modal`}
          className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_40%,rgba(200,145,80,0.16),transparent_70%),linear-gradient(160deg,#1a1511,#0c0907)]"
          aria-hidden="true"
        />
      )}
    </div>
  );
}

export function FilmModal({
  film,
  open,
  onClose,
}: {
  film: CreativeFilm;
  open: boolean;
  onClose: () => void;
}) {
  const dialogId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const playerRef = useRef<FilmYTPlayer | null>(null);
  const playedRef = useRef(false);
  const completedRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [playerRequested, setPlayerRequested] = useState(false);

  const stopPlayback = useCallback(() => {
    try {
      playerRef.current?.pauseVideo();
    } catch {
      // Player may already be gone.
    }
    try {
      playerRef.current?.destroy();
    } catch {
      // ignore
    }
    playerRef.current = null;
    if (iframeRef.current) {
      iframeRef.current.src = "about:blank";
    }
  }, []);

  const handleClose = useCallback(() => {
    stopPlayback();
    onClose();
  }, [onClose, stopPlayback]);

  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      playedRef.current = false;
      completedRef.current = false;
      const mountId = window.setTimeout(() => {
        setPlayerRequested(false);
        setMounted(true);
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => setVisible(true));
        });
      }, 0);
      return () => window.clearTimeout(mountId);
    }

    stopPlayback();
    const hideId = window.setTimeout(() => {
      setVisible(false);
    }, 0);
    const timer = window.setTimeout(() => {
      setMounted(false);
      setPlayerRequested(false);
      const opener = openerRef.current;
      if (opener && typeof opener.focus === "function") {
        opener.focus();
      }
      openerRef.current = null;
    }, FADE_MS);
    return () => {
      window.clearTimeout(hideId);
      window.clearTimeout(timer);
    };
  }, [open, stopPlayback]);

  useEffect(() => {
    if (!mounted || !visible) return;
    closeBtnRef.current?.focus();
  }, [mounted, visible]);

  useEffect(() => {
    if (!playerRequested) return;
    closeBtnRef.current?.focus();
  }, [playerRequested]);

  useEffect(() => {
    if (!mounted) return;

    const restoreFocusFromPlayer = () => {
      window.setTimeout(() => {
        const iframe = iframeRef.current;
        if (!iframe || document.activeElement !== iframe) return;
        // Cross-origin YouTube iframes swallow keydown, so Escape and Tab
        // would otherwise stop working after a click in the player.
        dialogRef.current?.focus();
      }, 0);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;

      const focusable = getFocusable(dialogRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (event.shiftKey) {
        if (active === first || !dialogRef.current.contains(active)) {
          event.preventDefault();
          last?.focus();
        }
      } else if (active === last || !dialogRef.current.contains(active)) {
        event.preventDefault();
        first?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("blur", restoreFocusFromPlayer);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("blur", restoreFocusFromPlayer);
      document.body.style.overflow = previous;
    };
  }, [mounted, handleClose]);

  useEffect(() => {
    if (!playerRequested) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let cancelled = false;

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !iframeRef.current) return;
        playerRef.current = new YT.Player(iframeRef.current, {
          events: {
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING && !playedRef.current) {
                playedRef.current = true;
                trackFilmPlay({ film_id: film.id, film_title: film.title });
              }
              if (event.data === YT.PlayerState.ENDED && !completedRef.current) {
                completedRef.current = true;
                trackFilmComplete({
                  film_id: film.id,
                  film_title: film.title,
                });
              }
            },
          },
        });
      })
      .catch(() => {
        // Playback can still start from the iframe controls; skip play/complete
        // events when the API is unavailable rather than guessing.
      });

    return () => {
      cancelled = true;
      stopPlayback();
    };
  }, [playerRequested, film.id, film.title, stopPlayback]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex cursor-default items-center justify-center bg-black/75 p-3 transition-opacity duration-300 ease-out sm:p-5 md:bg-black/60 md:p-7 md:backdrop-blur-[2px] ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        id={dialogId}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${dialogId}-title`}
        tabIndex={-1}
        className={`relative flex max-h-[min(92vh,54rem)] w-full max-w-[68rem] cursor-default flex-col overflow-hidden rounded-[1.35rem] text-[#F3EEE8] outline-none transition-[opacity,transform] duration-300 ease-out ${
          visible ? "translate-y-0 opacity-100" : "translate-y-1.5 opacity-0"
        }`}
        style={{
          background: "#171412",
          border: "2px solid rgba(243, 238, 232, 0.14)",
          boxShadow:
            "0 24px 70px rgba(0, 0, 0, 0.55), 0 0 40px rgba(0, 0, 0, 0.45), 0 0 80px rgba(0, 0, 0, 0.35), 0 0 120px rgba(0, 0, 0, 0.25)",
        }}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
          <div className="min-w-0 pr-3">
            <p
              className="text-[0.82rem] font-medium tracking-wide"
              style={{ color: "#C89150" }}
            >
              {film.category}
            </p>
            <h2
              id={`${dialogId}-title`}
              className="mt-2 text-[clamp(1.35rem,2.6vw,2.1rem)] font-semibold leading-[1.18] tracking-tight text-[#F3EEE8]"
            >
              {film.title}
            </h2>
            {film.subtitle ? (
              <p className="mt-1.5 text-sm leading-snug text-[#BDB0A5]">
                {film.subtitle}
              </p>
            ) : null}
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={handleClose}
            className="case-study-close-btn inline-flex h-9 w-9 shrink-0 origin-center cursor-pointer items-center justify-center rounded-full border border-solid text-[1.15rem] leading-none text-[#F3EEE8] outline-none transition-[border-color] duration-150 ease-out focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
            aria-label="Close film"
          >
            <span aria-hidden="true" className="block leading-none">
              ×
            </span>
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-4 pb-6 sm:px-7 sm:pb-7">
          {playerRequested ? (
            <div className="relative mx-auto aspect-video w-[min(100%,calc((100dvh-24rem)*16/9))] overflow-hidden rounded-[1.1rem] border border-[#43362F] bg-[#211B18]">
              <iframe
                ref={iframeRef}
                title={`${film.title} player`}
                src={youtubeNocookieSrc(film.youtubeId)}
                className="absolute inset-0 h-full w-full max-w-full border-0"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                tabIndex={-1}
                referrerPolicy="strict-origin-when-cross-origin"
              />
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className="relative mx-auto w-[min(100%,calc((100dvh-24rem)*16/9))]">
                <FilmPoster film={film} />
                <button
                  type="button"
                  onClick={() => setPlayerRequested(true)}
                  className="absolute inset-0 cursor-pointer rounded-[1.1rem] bg-black/25 transition-colors hover:bg-black/35"
                  aria-label={`Load YouTube player for ${film.title}`}
                >
                  <span
                    className={`absolute inline-flex size-16 items-center justify-center rounded-full border border-white/30 bg-black/50 text-white/90 ${
                      film.playIcon
                        ? "-translate-x-1/2 -translate-y-1/2"
                        : "top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
                    }`}
                    style={
                      film.playIcon
                        ? { left: film.playIcon.left, top: film.playIcon.top }
                        : undefined
                    }
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="ml-0.5 size-7 fill-current"
                      aria-hidden="true"
                    >
                      <path d="M8.4 5.8v12.4L19 12 8.4 5.8z" />
                    </svg>
                  </span>
                </button>
              </div>
              <div className="rounded-[1.1rem] border border-[#43362F] bg-[#211B18] px-4 py-4 sm:px-5">
                <p className="text-[0.9rem] leading-[1.6] text-[#F3EEE8]">
                  This film is hosted on YouTube. The player loads only after
                  you choose to continue. Loading it contacts YouTube
                  (youtube-nocookie.com) and may allow Google to process
                  technical data such as your IP address. This choice is
                  separate from optional analytics.
                </p>
                <button
                  type="button"
                  onClick={() => setPlayerRequested(true)}
                  className="mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-ink/40 px-5 text-sm font-medium tracking-wide text-ink transition-colors hover:border-accent hover:bg-accent hover:text-[#0c0907]"
                >
                  Load YouTube player
                </button>
              </div>
            </div>
          )}

          <p className="mt-5 max-w-[42rem] text-[0.95rem] leading-[1.65] text-[#F3EEE8]">
            {film.description}
          </p>
          <p className="mt-4 inline-flex items-center rounded-full border border-[#C89150] px-3.5 py-1.5 text-[0.72rem] tracking-wide text-[#F3EEE8]">
            {film.label}
          </p>
        </div>
      </div>
    </div>,
    document.body,
  );
}
