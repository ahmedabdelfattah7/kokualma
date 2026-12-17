import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-night px-5 text-center text-ivory">
      <p className="text-xs tracking-[0.32em] text-gold uppercase">KUKO ALMA</p>
      <h1 className="mt-4 text-4xl">Page not found</h1>
      <p className="mt-3 text-ivory/70">
        The page you were looking for has moved or does not exist.
      </p>
      <Link
        href="/shop"
        className="mt-8 rounded-full bg-ivory px-8 py-3 text-xs font-semibold tracking-[0.16em] text-ink uppercase"
      >
        Shop all fragrances
      </Link>
    </main>
  );
}
