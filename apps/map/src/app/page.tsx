import Globe from "@/components/Globe";
import { getApprovedPins } from "@/lib/pins";

export default async function Home() {
  const pins = await getApprovedPins();
  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <Globe pins={pins} />
      <header className="pointer-events-none absolute left-4 top-4 z-[1] flex items-baseline gap-3">
        <h1 className="brand">Sterraworld</h1>
        <span className="text-sm text-muted tabular-nums">
          {pins.length} {pins.length === 1 ? "adesivo" : "adesivos"}
        </span>
      </header>
      <a
        href="https://www.linkedin.com/in/escobarpython"
        target="_blank"
        rel="noopener"
        className="signature"
        aria-label="Feito pela Sterradev"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/sterradev.webp" alt="" width={90} height={18} />
      </a>
      {pins.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-24 px-4 text-center text-sm text-muted">
          Nenhum adesivo ainda. O mundo está limpo demais.
        </p>
      )}
    </main>
  );
}
