"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  creativeFilms,
  creativeFilmsCopy,
  type CreativeFilm,
} from "@/content/films";
import { FilmModal } from "@/components/home/FilmModal";
import { trackFilmOpen } from "@/lib/analytics";

const MODAL_FADE_MS = 320;
const DRAG_THRESHOLD = 8;

type DragState = {
  pointerId: number | null;
  startX: number;
  startY: number;
  startScroll: number;
  pending: boolean;
  dragging: boolean;
  moved: boolean;
};

function PlayIcon() {
  return (
    <span
      className="inline-flex size-14 items-center justify-center rounded-full border border-white/25 bg-black/45 text-white/90 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition-[transform,border-color,background-color] duration-200 group-hover/film:scale-105 group-hover/film:border-white/45 group-hover/film:bg-black/60"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="ml-0.5 size-6 fill-current">
        <path d="M8.4 5.8v12.4L19 12 8.4 5.8z" />
      </svg>
    </span>
  );
}

function filmPlayHint(film: CreativeFilm) {
  return film.videoSrc
    ? "Play loads the film."
    : "Play loads an external YouTube player.";
}

function FilmCard({
  film,
  dimmed,
  onHoverChange,
  onOpen,
}: {
  film: CreativeFilm;
  dimmed: boolean;
  onHoverChange: (hovered: boolean) => void;
  onOpen: (film: CreativeFilm) => void;
}) {
  const hint = filmPlayHint(film);

  return (
    <div
      className={`flex h-full min-w-0 flex-col transition-[opacity,filter] duration-300 ease-out ${
        dimmed ? "md:opacity-70 md:blur-[2px]" : "md:opacity-100 md:blur-none"
      }`}
    >
      <article
        className="group/film relative flex h-full min-h-0 flex-col overflow-hidden rounded-[1.25rem] border border-line bg-surface shadow-[0_28px_70px_rgba(0,0,0,0.35)]"
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
      >
        <button
          type="button"
          className="flex h-full min-h-0 w-full cursor-pointer flex-col text-left outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus)]"
          onClick={() => onOpen(film)}
          aria-label={`Play ${film.title}. ${hint}`}
        >
          <div className="relative aspect-[20000/13068] w-full shrink-0 overflow-hidden bg-[#0c0907]">
            {film.thumbnail.kind === "image" ? (
              <Image
                src={film.thumbnail.src}
                alt=""
                width={film.thumbnail.width}
                height={film.thumbnail.height}
                sizes="(max-width: 767px) 88vw, (max-width: 1023px) 48vw, 30vw"
                className="h-full w-full select-none object-cover object-center [-webkit-user-drag:none]"
                draggable={false}
              />
            ) : (
              <div
                id={film.thumbnail.id}
                className="absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_40%,rgba(200,145,80,0.16),transparent_70%),linear-gradient(160deg,#1a1511,#0c0907)]"
                aria-hidden="true"
              />
            )}
            <div
              className="pointer-events-none absolute inset-0 bg-black/20"
              aria-hidden="true"
            />
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <PlayIcon />
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-5 px-6 pb-6 pt-5 md:px-8 md:pb-8 md:pt-6">
            <p className="text-[0.75rem] leading-snug text-ink-muted">{hint}</p>

            <div className="flex min-h-0 flex-1 flex-col">
              <h3 className="text-[clamp(1.35rem,2.4vw,1.85rem)] font-medium leading-snug tracking-tight text-ink lg:text-[1.5rem]">
                {film.title}
              </h3>
              {film.subtitle ? (
                <p className="mt-1.5 text-sm leading-snug text-ink-muted">
                  {film.subtitle}
                </p>
              ) : null}
              <p className="mt-2 text-[0.78rem] tracking-[0.08em] text-ink-muted uppercase">
                {film.category}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums tracking-normal normal-case">
                  {film.duration}
                </span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted md:text-[0.95rem]">
                {film.description}
              </p>
            </div>
          </div>
        </button>
      </article>
    </div>
  );
}

function FilmsCarousel({
  onOpen,
}: {
  onOpen: (film: CreativeFilm) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragState>({
    pointerId: null,
    startX: 0,
    startY: 0,
    startScroll: 0,
    pending: false,
    dragging: false,
    moved: false,
  });
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const getCards = () =>
    Array.from(
      trackRef.current?.querySelectorAll<HTMLElement>("[data-film-card]") ?? [],
    );

  const updateState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
    setCanPrev(track.scrollLeft > 8);
    setCanNext(track.scrollLeft < maxScroll - 8);

    const cards = getCards();
    if (!cards.length) return;

    let nearest = 0;
    let nearestDistance = Number.POSITIVE_INFINITY;
    cards.forEach((card, index) => {
      const distance = Math.abs(card.offsetLeft - track.scrollLeft);
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = index;
      }
    });

    setActiveIndex(nearest);
  }, []);

  const scrollByCard = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    const card = track.querySelector<HTMLElement>("[data-film-card]");
    const styles = window.getComputedStyle(track);
    const gap = Number.parseFloat(styles.columnGap || styles.gap) || 32;
    const amount = card ? card.offsetWidth + gap : track.clientWidth * 0.8;
    track.scrollBy({ left: direction * amount, behavior: "smooth" });
  };

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateState();
    track.addEventListener("scroll", updateState, { passive: true });
    window.addEventListener("resize", updateState);

    return () => {
      track.removeEventListener("scroll", updateState);
      window.removeEventListener("resize", updateState);
    };
  }, [updateState]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const resetDrag = () => {
      dragRef.current.pending = false;
      dragRef.current.dragging = false;
      dragRef.current.moved = false;
      dragRef.current.pointerId = null;
      setIsDragging(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return;

      dragRef.current = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        startScroll: track.scrollLeft,
        pending: true,
        dragging: false,
        moved: false,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (drag.pointerId !== event.pointerId) return;
      if (!drag.pending && !drag.dragging) return;

      const totalDx = event.clientX - drag.startX;
      const totalDy = event.clientY - drag.startY;

      if (drag.pending && !drag.dragging) {
        if (Math.hypot(totalDx, totalDy) < DRAG_THRESHOLD) return;
        if (Math.abs(totalDy) > Math.abs(totalDx)) {
          resetDrag();
          return;
        }

        drag.pending = false;
        drag.dragging = true;
        drag.moved = true;
        drag.startScroll = track.scrollLeft;
        drag.startX = event.clientX;
        try {
          track.setPointerCapture(event.pointerId);
        } catch {
          // ignore
        }
        setIsDragging(true);
      }

      if (!drag.dragging) return;

      event.preventDefault();
      track.scrollLeft = drag.startScroll - (event.clientX - drag.startX);
    };

    const onPointerUp = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (drag.pointerId !== event.pointerId) return;

      try {
        if (track.hasPointerCapture(event.pointerId)) {
          track.releasePointerCapture(event.pointerId);
        }
      } catch {
        // already released
      }

      resetDrag();
    };

    const onWheel = (event: WheelEvent) => {
      const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth);
      if (maxScroll <= 0) return;

      const horizontal =
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
          ? event.deltaX
          : event.shiftKey
            ? event.deltaY
            : 0;
      if (horizontal === 0) return;

      const next = Math.min(
        maxScroll,
        Math.max(0, track.scrollLeft + horizontal),
      );
      if (next === track.scrollLeft) return;

      event.preventDefault();
      track.scrollLeft = next;
    };

    track.addEventListener("pointerdown", onPointerDown);
    track.addEventListener("pointermove", onPointerMove, { passive: false });
    track.addEventListener("pointerup", onPointerUp);
    track.addEventListener("pointercancel", onPointerUp);
    track.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      track.removeEventListener("pointerdown", onPointerDown);
      track.removeEventListener("pointermove", onPointerMove);
      track.removeEventListener("pointerup", onPointerUp);
      track.removeEventListener("pointercancel", onPointerUp);
      track.removeEventListener("wheel", onWheel);
    };
  }, []);

  const arrowClass =
    "h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-line bg-surface-elevated text-ink transition-colors hover:border-accent hover:text-accent disabled:cursor-not-allowed disabled:opacity-35";

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-3 md:mb-6">
        <p className="text-sm text-ink-muted tabular-nums">
          {activeIndex + 1} / {creativeFilms.length}
        </p>
        {/* Mobile: controls next to counter (side arrows sit outside the cards). */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            type="button"
            aria-label="Previous film"
            disabled={!canPrev}
            onClick={() => scrollByCard(-1)}
            className={`inline-flex ${arrowClass}`}
          >
            <span aria-hidden="true" className="text-lg leading-none">
              ←
            </span>
          </button>
          <button
            type="button"
            aria-label="Next film"
            disabled={!canNext}
            onClick={() => scrollByCard(1)}
            className={`inline-flex ${arrowClass}`}
          >
            <span aria-hidden="true" className="text-lg leading-none">
              →
            </span>
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={trackRef}
          className={`flex items-stretch gap-8 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
            isDragging
              ? "snap-none scroll-auto select-none"
              : "snap-x snap-mandatory scroll-smooth"
          }`}
          style={{ touchAction: "pan-x pan-y" }}
          aria-label="Creative films"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "ArrowLeft") {
              event.preventDefault();
              scrollByCard(-1);
            }
            if (event.key === "ArrowRight") {
              event.preventDefault();
              scrollByCard(1);
            }
          }}
          onClickCapture={(event) => {
            if (dragRef.current.moved) {
              event.preventDefault();
              event.stopPropagation();
              dragRef.current.moved = false;
            }
          }}
        >
          {creativeFilms.map((film) => (
            <div
              key={film.id}
              data-film-card
              className="flex w-[88%] shrink-0 snap-start md:w-[calc((100%-2rem)/2)] lg:w-[calc((100%-4rem)/3)]"
            >
              <FilmCard
                film={film}
                dimmed={hoveredId !== null && hoveredId !== film.id}
                onHoverChange={(hovered) => {
                  if (hovered) {
                    setHoveredId(film.id);
                    return;
                  }
                  setHoveredId((current) =>
                    current === film.id ? null : current,
                  );
                }}
                onOpen={onOpen}
              />
            </div>
          ))}
        </div>

        <button
          type="button"
          aria-label="Previous film"
          disabled={!canPrev}
          onClick={() => scrollByCard(-1)}
          className={`absolute top-1/2 left-0 z-20 hidden -translate-x-[calc(100%+0.75rem)] -translate-y-1/2 md:inline-flex md:-translate-x-[calc(100%+1.25rem)] ${arrowClass}`}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            ←
          </span>
        </button>
        <button
          type="button"
          aria-label="Next film"
          disabled={!canNext}
          onClick={() => scrollByCard(1)}
          className={`absolute top-1/2 right-0 z-20 hidden translate-x-[calc(100%+0.75rem)] -translate-y-1/2 md:inline-flex md:translate-x-[calc(100%+1.25rem)] ${arrowClass}`}
        >
          <span aria-hidden="true" className="text-lg leading-none">
            →
          </span>
        </button>
      </div>
    </div>
  );
}

export function CreativeFilms() {
  const [activeFilm, setActiveFilm] = useState<CreativeFilm | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  return (
    <div
      id="films"
      className="mx-auto mt-20 max-w-[72rem] scroll-mt-24 md:mt-28 md:scroll-mt-28"
    >
      <div className="mb-10 max-w-2xl md:mb-14">
        <h2
          id="films-heading"
          className="text-[clamp(1.5rem,calc(2.5vw+1rem),calc(3.25rem-12pt))] font-semibold tracking-tight text-balance"
        >
          {creativeFilmsCopy.title}
        </h2>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-muted md:text-lg">
          {creativeFilmsCopy.description}
        </p>
      </div>

      <FilmsCarousel
        onOpen={(nextFilm) => {
          if (closeTimerRef.current !== null) {
            window.clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
          }
          setActiveFilm(nextFilm);
          setModalOpen(true);
          trackFilmOpen({
            film_id: nextFilm.id,
            film_title: nextFilm.title,
          });
        }}
      />

      {activeFilm ? (
        <FilmModal
          film={activeFilm}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            if (closeTimerRef.current !== null) {
              window.clearTimeout(closeTimerRef.current);
            }
            closeTimerRef.current = window.setTimeout(() => {
              setActiveFilm(null);
              closeTimerRef.current = null;
            }, MODAL_FADE_MS);
          }}
        />
      ) : null}
    </div>
  );
}
