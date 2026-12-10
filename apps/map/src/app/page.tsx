import Globe from "@/components/Globe";
import { getApprovedPins } from "@/lib/pins";

export default async function Home() {
  const pins = await getApprovedPins();
  return (
    <main className="relative h-dvh w-full overflow-hidden">
      <Globe pins={pins} />
      <header className="pointer-events-none absolute left-4 top-4 flex items-baseline gap-3">
        <h1 className="font-title text-lg font-semibold tracking-tight">Sterraworld</h1>
        <span className="text-sm text-muted tabular-nums">
          {pins.length} {pins.length === 1 ? "adesivo" : "adesivos"}
        </span>
      </header>
      {pins.length === 0 && (
        <p className="pointer-events-none absolute inset-x-0 bottom-10 text-center text-sm text-muted">
          Nenhum adesivo ainda. O mundo está limpo demais.
        </p>
      )}
    </main>
  );
}
