"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  creativeFilms,
  creativeFilmsCopy,
  type CreativeFilm,
} from "@/content/films";
import { FilmModal } from "@/components/home/FilmModal";
import { trackFilmOpen } from "@/lib/analytics";

const MODAL_FADE_MS = 320;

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
          aria-label={`Play ${film.title}. Loads an external YouTube player.`}
        >
          <div className="flex min-h-0 flex-1 flex-col gap-5 px-6 pb-6 pt-6 md:px-8 md:pb-8 md:pt-8">
            <div className="relative aspect-video w-full shrink-0 overflow-hidden rounded-[1.1rem] bg-[#0c0907]">
              {film.thumbnail.kind === "image" ? (
                <Image
                  src={film.thumbnail.src}
                  alt=""
                  width={film.thumbnail.width}
                  height={film.thumbnail.height}
                  sizes="(max-width: 767px) calc(92vw - 3rem), (max-width: 1023px) calc(46vw - 4rem), 18rem"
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
                className="pointer-events-none absolute inset-0 rounded-[inherit] bg-black/20"
                aria-hidden="true"
              />
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <PlayIcon />
              </div>
            </div>
            <p className="text-[0.75rem] leading-snug text-ink-muted">
              Play loads an external YouTube player.
            </p>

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

export function CreativeFilms() {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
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

      <div className="grid grid-cols-1 items-stretch gap-8 md:grid-cols-2 lg:grid-cols-3">
        {creativeFilms.map((film) => (
          <FilmCard
            key={film.id}
            film={film}
            dimmed={hoveredId !== null && hoveredId !== film.id}
            onHoverChange={(hovered) => {
              if (hovered) {
                setHoveredId(film.id);
                return;
              }
              setHoveredId((current) => (current === film.id ? null : current));
            }}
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
        ))}
      </div>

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
