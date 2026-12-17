/** Layout for policy and information pages. */
export function TextPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main" className="mx-auto max-w-2xl px-5 py-12 sm:py-16">
      <h1 className="text-center text-4xl sm:text-5xl">{title}</h1>
      <div className="mt-10 space-y-5 leading-7 text-ink/90 [&_h2]:pt-4 [&_h2]:text-2xl [&_ul]:list-disc [&_ul]:ps-5">
        {children}
      </div>
    </main>
  );
}
