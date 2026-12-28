"use client";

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
const AUTOPLAY_CHECK_MS = 1800;

type FilmYTPlayer = {
  playVideo: () => void;
  pauseVideo: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  getPlayerState: () => number;
  destroy: () => void;
};

type FilmYTNamespace = {
  Player: new (
    element: HTMLElement | string,
    options?: {
      events?: {
        onReady?: (event: { target: FilmYTPlayer }) => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    },
  ) => FilmYTPlayer;
  PlayerState: {
    UNSTARTED: number;
    ENDED: number;
    PLAYING: number;
    PAUSED: number;
    BUFFERING: number;
    CUED: number;
  };
};

function getFocusable(root: HTMLElement) {
  return Array.from(
    root.querySelectorAll<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), video, [tabindex]:not([tabindex="-1"])',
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
  return `https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&rel=0&playsinline=1&autoplay=1${origin}`;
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
  const playSoundBtnRef = useRef<HTMLButtonElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);
  const playerRef = useRef<FilmYTPlayer | null>(null);
  const playedRef = useRef(false);
  const completedRef = useRef(false);
  const playerErrorRef = useRef(false);

  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [needsSoundGesture, setNeedsSoundGesture] = useState(false);
  const [embedNonce, setEmbedNonce] = useState(0);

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
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
  }, []);

  const handleClose = useCallback(() => {
    stopPlayback();
    onClose();
  }, [onClose, stopPlayback]);

  const nudgeCloseIcon = useCallback(() => {
    const el = closeBtnRef.current;
    if (!el) return;
    el.classList.remove("case-study-close-nudge");
    // Force reflow so the animation can restart on every outside click.
    void el.offsetWidth;
    el.classList.add("case-study-close-nudge");
    const onEnd = () => {
      el.classList.remove("case-study-close-nudge");
      el.removeEventListener("animationend", onEnd);
    };
    el.addEventListener("animationend", onEnd);
  }, []);

  const playWithSound = useCallback(() => {
    const video = videoRef.current;
    if (video) {
      void video
        .play()
        .then(() => {
          setNeedsSoundGesture(false);
        })
        .catch(() => {
          setNeedsSoundGesture(true);
        });
      return;
    }

    const player = playerRef.current;
    try {
      player?.unMute();
      player?.playVideo();
    } catch {
      // Fall through to a fresh embed request with this click as the gesture.
    }

    window.setTimeout(() => {
      let playing = false;
      try {
        playing = playerRef.current?.getPlayerState() === 1;
      } catch {
        playing = false;
      }
      if (playing) {
        setNeedsSoundGesture(false);
        return;
      }
      setEmbedNonce(Date.now());
    }, 250);
  }, []);

  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement as HTMLElement | null;
      playedRef.current = false;
      completedRef.current = false;
      playerErrorRef.current = false;
      const mountId = window.setTimeout(() => {
        setNeedsSoundGesture(false);
        setEmbedNonce(0);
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
      setNeedsSoundGesture(false);
      setEmbedNonce(0);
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
    if (!needsSoundGesture) return;
    playSoundBtnRef.current?.focus();
  }, [needsSoundGesture]);

  useEffect(() => {
    if (!mounted) return;

    const restoreFocusFromPlayer = () => {
      window.setTimeout(() => {
        const iframe = iframeRef.current;
        if (!iframe || document.activeElement !== iframe) return;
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
    if (!mounted || !film.youtubeId) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    let cancelled = false;
    let autoplayTimer = 0;

    const markPlaying = () => {
      playedRef.current = true;
      setNeedsSoundGesture(false);
      trackFilmPlay({ film_id: film.id, film_title: film.title });
    };

    const scheduleAutoplayCheck = () => {
      window.clearTimeout(autoplayTimer);
      autoplayTimer = window.setTimeout(() => {
        if (cancelled || playedRef.current || playerErrorRef.current) return;
        let state: number | null = null;
        try {
          state = playerRef.current?.getPlayerState() ?? null;
        } catch {
          state = null;
        }
        if (state === 1) {
          let muted = false;
          try {
            muted = Boolean(playerRef.current?.isMuted());
          } catch {
            muted = false;
          }
          if (!playedRef.current) markPlaying();
          if (muted) setNeedsSoundGesture(true);
          return;
        }
        setNeedsSoundGesture(true);
      }, AUTOPLAY_CHECK_MS);
    };

    void loadYouTubeIframeApi()
      .then((YT) => {
        if (cancelled || !iframeRef.current) return;
        playerRef.current = new YT.Player(iframeRef.current, {
          events: {
            onReady: (event) => {
              if (cancelled) return;
              try {
                event.target.unMute();
                event.target.playVideo();
              } catch {
                // Autoplay may still start from the embed URL.
              }
              scheduleAutoplayCheck();
            },
            onStateChange: (event) => {
              if (event.data === YT.PlayerState.PLAYING && !playedRef.current) {
                markPlaying();
              }
              if (event.data === YT.PlayerState.ENDED && !completedRef.current) {
                completedRef.current = true;
                trackFilmComplete({
                  film_id: film.id,
                  film_title: film.title,
                });
              }
            },
            onError: () => {
              playerErrorRef.current = true;
              setNeedsSoundGesture(false);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) scheduleAutoplayCheck();
      });

    scheduleAutoplayCheck();

    return () => {
      cancelled = true;
      window.clearTimeout(autoplayTimer);
      stopPlayback();
    };
  }, [mounted, embedNonce, film.id, film.title, film.youtubeId, stopPlayback]);

  useEffect(() => {
    if (!mounted || !film.videoSrc) return;
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const markPlaying = () => {
      if (playedRef.current) return;
      playedRef.current = true;
      setNeedsSoundGesture(false);
      trackFilmPlay({ film_id: film.id, film_title: film.title });
    };

    const onPlaying = () => {
      if (!cancelled) markPlaying();
    };
    const onEnded = () => {
      if (cancelled || completedRef.current) return;
      completedRef.current = true;
      trackFilmComplete({
        film_id: film.id,
        film_title: film.title,
      });
    };

    video.addEventListener("playing", onPlaying);
    video.addEventListener("ended", onEnded);

    void video.play().catch(() => {
      if (!cancelled) setNeedsSoundGesture(true);
    });

    return () => {
      cancelled = true;
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("ended", onEnded);
      video.pause();
    };
  }, [mounted, film.id, film.title, film.videoSrc]);

  if (!mounted) return null;

  return createPortal(
    <div
      className={`fixed inset-0 z-[70] flex cursor-default items-center justify-center bg-black/75 p-3 transition-opacity duration-300 ease-out sm:p-5 md:bg-black/60 md:p-7 md:backdrop-blur-[2px] ${
        visible ? "opacity-100" : "opacity-0"
      }`}
      role="presentation"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) {
          nudgeCloseIcon();
        }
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
        onPointerDown={(event) => event.stopPropagation()}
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
          <div className="relative mx-auto aspect-video w-[min(100%,calc((100dvh-24rem)*16/9))] overflow-hidden rounded-[1.1rem] border border-[#43362F] bg-[#211B18]">
            {film.videoSrc ? (
              <video
                ref={videoRef}
                className="absolute inset-0 h-full w-full bg-black object-contain"
                src={film.videoSrc}
                poster={
                  film.thumbnail.kind === "image"
                    ? film.thumbnail.src
                    : undefined
                }
                controls
                playsInline
                preload="metadata"
                aria-label={`${film.title} player`}
              >
                Your browser does not support the video tag.
              </video>
            ) : film.youtubeId ? (
              <iframe
                ref={iframeRef}
                title={`${film.title} player`}
                src={`${youtubeNocookieSrc(film.youtubeId)}${
                  embedNonce ? `&gesture=${embedNonce}` : ""
                }`}
                className="absolute inset-0 h-full w-full max-w-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                tabIndex={-1}
                referrerPolicy="strict-origin-when-cross-origin"
              />
            ) : null}
            {needsSoundGesture ? (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55 p-4">
                <button
                  ref={playSoundBtnRef}
                  type="button"
                  onClick={playWithSound}
                  className="inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/35 bg-black/70 px-5 text-sm font-medium tracking-wide text-white transition-colors hover:border-white/60 hover:bg-black/85"
                >
                  Play with sound
                </button>
              </div>
            ) : null}
          </div>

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
