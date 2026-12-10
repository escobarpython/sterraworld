import Globe from "@/components/Globe";
import { getApprovedPins } from "@/lib/pins";

export default async function Home() {
  const pins = await getApprovedPins();
  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <Globe pins={pins} />
      <header className="pointer-events-none absolute left-4 top-4 z-[1] flex flex-col items-start gap-3">
        <h1 className="wordmark" aria-label="Sterraworld">
          <span aria-hidden="true">STERRA</span>
          <span aria-hidden="true">WORLD</span>
        </h1>
        <p className="count-pill">
          <span className="count-dot" aria-hidden="true" />
          <span className="tabular-nums font-semibold">{pins.length}</span>{" "}
          {pins.length === 1 ? "adesivo colado" : "adesivos colados"}
        </p>
      </header>
      {pins.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm text-muted">
          Nenhum adesivo ainda. O mundo está limpo demais.
        </p>
      )}
    </main>
  );
}
