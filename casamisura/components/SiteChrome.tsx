import Link from "next/link";

export function SiteChrome({
  children,
  tone = "light",
}: {
  children: React.ReactNode;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className="min-h-screen">
      <header
        className={`flex items-center justify-between px-5 py-5 md:px-10 ${
          dark ? "absolute inset-x-0 top-0 z-20 text-chalk" : "text-ink"
        }`}
      >
        <Link href="/" className="font-display text-xl font-semibold tracking-tight md:text-2xl">
          CasaMisura
        </Link>
        <nav className={`flex gap-5 text-sm ${dark ? "text-mist" : "text-moss/80"}`}>
          <Link href="/profilo" className="transition hover:opacity-100 opacity-90">
            Nucleo
          </Link>
          <Link href="/risultati" className="transition hover:opacity-100 opacity-90">
            Case
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
