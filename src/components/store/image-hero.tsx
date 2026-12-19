export interface ImageHeroSources {
  /** 960px and 1672px wide copies of the same 16:9 picture. */
  small: string;
  large: string;
}

/** Still-picture hero, same size and title treatment as the category video heroes. */
export function ImageHero({ image, title }: { image: ImageHeroSources; title: string }) {
  return (
    <section className="relative h-[30rem] overflow-hidden bg-night md:h-[36rem]">
      {/* Phones crop the sides to the centre, so the request is wider than the screen. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.large}
        srcSet={`${image.small} 960w, ${image.large} 1672w`}
        sizes="(min-width: 64rem) 100vw, 54rem"
        alt=""
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover object-[50%_35%]"
      />
      <div className="absolute inset-0 bg-linear-to-t from-night/90 via-night/10 to-transparent" />
      <h1 className="hero-rise absolute inset-x-0 bottom-10 px-5 text-center text-4xl text-ivory sm:text-5xl">
        {title}
      </h1>
    </section>
  );
}
