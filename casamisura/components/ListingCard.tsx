import type { MatchResult } from "@/lib/types";
import { formatEuro } from "@/lib/match";
import { ScoreBar } from "./ScoreBar";

export function ListingCard({ match, rank }: { match: MatchResult; rank: number }) {
  const { listing, total, personScores, familyReasons, blockers } = match;
  const top = total >= 72;

  return (
    <article
      className={`animate-rise overflow-hidden border border-line bg-chalk/80 ${
        top ? "shadow-lift" : ""
      }`}
      style={{ animationDelay: `${rank * 70}ms` }}
    >
      <div className="grid md:grid-cols-[1.15fr_1fr]">
        <div className="relative min-h-[220px] md:min-h-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={listing.image}
            alt={listing.title}
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute left-4 top-4 flex items-center gap-2">
            <span className="bg-ink/85 px-3 py-1 font-display text-sm text-chalk">
              #{rank} · {total}/100
            </span>
            {top ? (
              <span className="bg-leaf px-3 py-1 text-xs font-semibold uppercase tracking-wide text-chalk">
                Fit nucleo
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-5 p-5 md:p-7">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-sage">
              {listing.city} · {listing.area} · {listing.settlement}
            </p>
            <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">
              {listing.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-moss/85">{listing.blurb}</p>
            <p className="mt-3 text-sm text-ink">
              <span className="font-semibold">{formatEuro(listing.price)}</span>
              <span className="text-moss/70"> / mese · {listing.rooms} locali · {listing.sqm} m² · {listing.type}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {listing.hasGarden ? (
                <span className="border border-line px-2 py-0.5 text-[11px] uppercase tracking-wide text-moss">
                  Giardino
                </span>
              ) : null}
              {listing.hasTerrace ? (
                <span className="border border-line px-2 py-0.5 text-[11px] uppercase tracking-wide text-moss">
                  Terrazzo
                </span>
              ) : null}
              {listing.nearMetro ? (
                <span className="border border-line px-2 py-0.5 text-[11px] uppercase tracking-wide text-moss">
                  Metro / mezzi
                </span>
              ) : null}
            </div>
          </div>

          <div className="space-y-3">
            {personScores.map((p) => (
              <ScoreBar
                key={`${p.role}-${p.personName}`}
                label={p.role === "partner" ? `${p.personName} (partner)` : p.personName}
                value={Math.round(p.score * 100)}
                hint={p.reasons[0]}
              />
            ))}
          </div>

          {familyReasons.length > 0 ? (
            <ul className="space-y-1.5 text-sm text-moss">
              {familyReasons.slice(0, 4).map((r) => (
                <li key={r} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-leaf" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {blockers.length > 0 ? (
            <div className="border-t border-line pt-3 text-sm text-clay">
              {blockers.map((b) => (
                <p key={b}>{b}</p>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}
