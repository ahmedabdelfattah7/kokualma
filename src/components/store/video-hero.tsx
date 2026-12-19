"use client";

import { useT } from "@/components/store/locale";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export interface HeroVideo {
  name: "men" | "women" | "unisex";
  /** object-position classes that keep faces in frame on phone and desktop. */
  position: string;
}

const BIG_SCREEN = "(min-width: 48rem) and (hover: hover)";

function subscribeBigScreen(listener: () => void) {
  const query = window.matchMedia(BIG_SCREEN);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/** Phones never autoplay (and never download) the video; desktop plays it unless data saver is on. */
function useAutoplayAllowed(): boolean {
  return useSyncExternalStore(
    subscribeBigScreen,
    () => {
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
        ?.saveData;
      return window.matchMedia(BIG_SCREEN).matches && !saveData;
    },
    () => false,
  );
}

/**
 * Silent looping category hero. The poster shows first (and without JavaScript); playback
 * starts on desktop only (not with reduced motion or data saver); on phones the video is not
 * even fetched until the visitor taps Play.
 */
export function VideoHero({ video, title }: { video: HeroVideo; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const t = useT();
  const [playing, setPlaying] = useState(false);
  const [requested, setRequested] = useState(false);
  const autoplay = useAutoplayAllowed();
  const loaded = autoplay || requested;

  useEffect(() => {
    if (!loaded) return;
    if (!requested && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Autoplay can be refused by the browser; the poster and Play button remain.
    ref.current?.play().catch(() => {});
  }, [loaded, requested]);

  function toggle() {
    const element = ref.current;
    if (!loaded) setRequested(true);
    else if (element?.paused) element.play().catch(() => {});
    else element?.pause();
  }

  return (
    <section className="relative h-[30rem] overflow-hidden bg-night md:h-[36rem]">
      <video
        ref={ref}
        src={loaded ? `/video/${video.name}.mp4` : undefined}
        poster={`/video/${video.name}.jpg`}
        muted
        loop
        playsInline
        preload={loaded ? "metadata" : "none"}
        aria-hidden="true"
        tabIndex={-1}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className={`absolute inset-0 h-full w-full object-cover ${video.position}`}
      />
      <div className="absolute inset-0 bg-linear-to-t from-night/90 via-night/10 to-transparent" />
      <h1 className="hero-rise absolute inset-x-0 bottom-10 px-5 text-center text-4xl text-ivory sm:text-5xl">
        {title}
      </h1>
      <button
        type="button"
        onClick={toggle}
        className="absolute end-4 top-4 min-h-11 rounded-full border border-ivory/60 bg-night/50 px-4 py-2 text-[0.625rem] font-semibold tracking-[0.18em] text-ivory uppercase"
      >
        {playing ? t("Pause video") : t("Play video")}
      </button>
    </section>
  );
}
