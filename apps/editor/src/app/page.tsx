import Editor from "@/components/Editor";
import Footer from "@/components/Footer";

export default function Page() {
  const mapUrl = process.env.NEXT_PUBLIC_MAP_URL ?? "https://sterraworld.fun";
  const turnstile =
    process.env.TURNSTILE_ENABLED === "true" ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined;
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-6">
      <header className="mb-10">
        <p className="text-xs uppercase tracking-[0.3em] text-muted">sterraworld // editor</p>
        <h1 className="headline mt-3">
          Cole seu
          <br />
          adesivo
          <br />
          no mundo
        </h1>
      </header>
      <Editor mapUrl={mapUrl} turnstileSiteKey={turnstile} />
      <Footer />
    </main>
  );
}
