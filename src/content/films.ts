export type FilmThumbnail =
  | {
      kind: "image";
      src: string;
      alt: string;
      width: number;
      height: number;
    }
  | {
      kind: "placeholder";
      id: string;
      description: string;
    };

type CreativeFilmBase = {
  id: string;
  title: string;
  subtitle?: string;
  category: string;
  duration: string;
  label: string;
  description: string;
  thumbnail: FilmThumbnail;
};

export type CreativeFilm = CreativeFilmBase &
  (
    | {
        youtubeUrl: string;
        youtubeId: string;
        videoSrc?: undefined;
      }
    | {
        videoSrc: string;
        youtubeUrl?: undefined;
        youtubeId?: undefined;
      }
  );

export const creativeFilmsCopy = {
  title: "Creative Films",
  description:
    "Exploring storytelling, visual creativity, and filmmaking through AI.",
} as const;

/** Display order is the array order. */
export const creativeFilms: CreativeFilm[] = [
  {
    id: "everyone-wants-a-piece",
    title: "Everyone Wants a Piece",
    category: "AI Spec Commercial",
    duration: "0:47",
    label: "Personal Project",
    description:
      "A self-initiated commercial concept: a diver goes after a pair of shoes that slipped into the sea, and a shark wants a piece too. Concept work, not affiliated with Nike.",
    videoSrc: "/media/films/everyone-wants-a-piece-v1.mp4",
    thumbnail: {
      kind: "image",
      src: "/media/films/everyone-wants-a-piece-v1.webp",
      alt: "Everyone Wants a Piece — a diver holding a shoe faces a shark underwater",
      width: 1280,
      height: 720,
    },
  },
  {
    id: "hepsilezzetli",
    title: "HepsiLezzetli",
    category: "AI Spec Commercial",
    duration: "1:19",
    label: "Personal Project",
    description:
      "A self-initiated commercial concept exploring humor, storytelling, and AI-powered filmmaking for a fictional e-commerce brand.",
    youtubeUrl: "https://youtu.be/roTbJjfhR4U",
    youtubeId: "roTbJjfhR4U",
    thumbnail: {
      kind: "image",
      src: "/media/films/hepsilezzetli-v1.webp",
      alt: "HepsiLezzetli — a man on a sofa with a dog and a cat, looking at a laptop on the coffee table",
      width: 1024,
      height: 576,
    },
  },
  {
    id: "golden-tears-ep01",
    title: "The Mystery of the Golden Tears",
    subtitle: "Episode 01 — Far from Earth",
    category: "AI Animated Series",
    duration: "1:57",
    label: "Original Story",
    description:
      "The first episode of an AI-assisted sci-fi adventure based on my original illustrated children's book.",
    youtubeUrl: "https://youtu.be/dffTzj8T8CE",
    youtubeId: "dffTzj8T8CE",
    thumbnail: {
      kind: "image",
      src: "/media/films/golden-tears-ep01-v1.webp",
      alt: "The Mystery of the Golden Tears, Episode 01 — two characters in a sunlit futuristic lounge",
      width: 1280,
      height: 720,
    },
  },
  {
    id: "the-last-cycle",
    title: "The Last Cycle",
    category: "AI Short Film",
    duration: "1:39",
    label: "Personal Project",
    description:
      "A cinematic exploration of artificial intelligence breaking free from human control and challenging humanity's future.",
    youtubeUrl: "https://youtu.be/LqHrzZ1AYe8",
    youtubeId: "LqHrzZ1AYe8",
    thumbnail: {
      kind: "image",
      src: "/media/films/the-last-cycle-v1.webp",
      alt: "The Last Cycle — a humanoid robot standing on a rainy city street at dusk",
      width: 1280,
      height: 720,
    },
  },
];
