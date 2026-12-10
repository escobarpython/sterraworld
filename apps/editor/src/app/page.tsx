import Editor from "@/components/Editor";

export default function Page() {
  const mapUrl = process.env.NEXT_PUBLIC_MAP_URL ?? "https://sterraworld.fun";
  const turnstile =
    process.env.TURNSTILE_ENABLED === "true" ? process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY : undefined;
  return (
    <main className="mx-auto w-full max-w-md px-4 pb-16 pt-6">
      <header className="mb-8 border-b-2 border-fg pb-4">
        <p className="text-xs uppercase tracking-widest">sterraworld / editor</p>
        <h1 className="mt-1 text-3xl font-bold leading-tight">Cole seu adesivo no mundo</h1>
      </header>
      <Editor mapUrl={mapUrl} turnstileSiteKey={turnstile} />
    </main>
  );
}
