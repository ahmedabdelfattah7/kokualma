"use client";

import { useEffect, useRef, useState } from "react";

export interface HeroVideo {
  name: "men" | "women" | "unisex";
  /** object-position classes that keep faces in frame on phone and desktop. */
  position: string;
}

/**
 * Silent looping category hero. The poster shows first (and without JavaScript); playback
 * starts only when the visitor has not asked for reduced motion, and can be paused.
 */
export function VideoHero({ video, title }: { video: HeroVideo; title: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Autoplay can be refused (e.g. data saver); the poster and Play button remain.
    ref.current?.play().catch(() => {});
  }, []);

  function toggle() {
    const element = ref.current;
    if (!element) return;
    if (element.paused) element.play().catch(() => {});
    else element.pause();
  }

  return (
    <section className="relative h-[30rem] overflow-hidden bg-night md:h-[36rem]">
      <video
        ref={ref}
        src={`/video/${video.name}.mp4`}
        poster={`/video/${video.name}.jpg`}
        muted
        loop
        playsInline
        preload="metadata"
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
        className="absolute end-4 top-4 rounded-full border border-ivory/60 bg-night/50 px-4 py-2 text-[0.625rem] font-semibold tracking-[0.18em] text-ivory uppercase"
      >
        {playing ? "Pause video" : "Play video"}
      </button>
    </section>
  );
}
