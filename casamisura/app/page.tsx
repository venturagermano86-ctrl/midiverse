import Link from "next/link";
import { SiteChrome } from "@/components/SiteChrome";

export default function HomePage() {
  return (
    <SiteChrome tone="dark">
      <section className="hero-plane relative flex min-h-[100svh] items-end">
        <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-transparent to-ink/30" />
        <div className="relative z-10 w-full px-5 pb-16 pt-28 md:px-10 md:pb-20">
          <p className="animate-rise text-xs uppercase tracking-[0.22em] text-mist/80">
            Casa per il nucleo · non per l’annuncio
          </p>
          <h1 className="animate-rise-slow mt-4 max-w-3xl font-display text-5xl font-semibold leading-[0.95] text-chalk md:text-7xl">
            CasaMisura
          </h1>
          <p className="mt-5 max-w-lg animate-rise text-base leading-relaxed text-mist md:text-lg">
            Spunte in ordine: lavoro, scuola, giardino, terrazzo, metro. Trovi la casa
            giusta per tutti — nel minor tempo.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 animate-rise">
            <Link
              href="/profilo"
              className="bg-chalk px-6 py-3 text-sm font-semibold text-ink transition hover:bg-sand"
            >
              Inizia dal nucleo
            </Link>
            <Link
              href="/risultati"
              className="border border-mist/40 px-6 py-3 text-sm font-medium text-chalk transition hover:border-chalk"
            >
              Vedi case
            </Link>
          </div>
        </div>
        <div className="pointer-events-none absolute bottom-8 right-8 hidden animate-drift md:block">
          <div className="border border-mist/25 bg-ink/30 px-4 py-3 text-xs text-mist backdrop-blur-sm">
            1ª esigenza in cima · ranking immediato
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-5 py-16 md:px-10">
        <h2 className="font-display text-3xl font-semibold text-ink">Come funziona</h2>
        <p className="mt-3 max-w-2xl text-moss/85">
          Non un elenco infinito. Tre passi e un punteggio per persona.
        </p>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            {
              n: "01",
              t: "Nucleo",
              d: "Single (stanza o casa) oppure famiglia: partner, figli, scuole.",
            },
            {
              n: "02",
              t: "Spunte",
              d: "Lavoro, scuola, giardino, terrazzo, metro, budget… ordine = urgenza.",
            },
            {
              n: "03",
              t: "Fit",
              d: "Case ordinate sulla 1ª esigenza. Partner e figli pesano quanto te.",
            },
          ].map((item) => (
            <div key={item.n} className="border-t border-line pt-5">
              <p className="font-display text-sm text-leaf">{item.n}</p>
              <h3 className="mt-2 font-display text-xl text-ink">{item.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-moss/80">{item.d}</p>
            </div>
          ))}
        </div>
      </section>
    </SiteChrome>
  );
}
