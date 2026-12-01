"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { LISTINGS } from "@/lib/listings";
import { matchListings } from "@/lib/match";
import { loadProfile } from "@/lib/profile-store";
import { PRIORITY_OPTIONS } from "@/lib/priorities";
import type { HouseholdProfile } from "@/lib/types";
import { ListingCard } from "./ListingCard";

export function ResultsView() {
  const [profile, setProfile] = useState<HouseholdProfile | null>(null);

  useEffect(() => {
    setProfile(loadProfile());
  }, []);

  const matches = useMemo(() => {
    if (!profile) return [];
    return matchListings(profile, LISTINGS);
  }, [profile]);

  if (!profile) {
    return <p className="px-5 py-16 text-moss">Calcolo le case sul tuo nucleo…</p>;
  }

  const top = matches.filter((m) => m.blockers.length === 0).slice(0, 6);
  const shown = top.length > 0 ? top : matches.slice(0, 6);
  const priorityLabels = profile.priorities
    .map((id) => PRIORITY_OPTIONS.find((p) => p.id === id)?.label)
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-5xl px-5 py-10 md:px-8">
      <div className="mb-8 animate-rise">
        <p className="text-xs uppercase tracking-[0.16em] text-sage">Risultati sul nucleo</p>
        <h1 className="mt-2 font-display text-3xl font-semibold text-ink md:text-4xl">
          La casa migliore, nel minor tempo
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-moss/85">
          Ordinate sulla tua 1ª esigenza
          {priorityLabels[0] ? (
            <>
              {" "}
              (<strong>{priorityLabels[0]}</strong>)
            </>
          ) : null}
          {priorityLabels.length > 1 ? (
            <>
              , poi {priorityLabels.slice(1, 3).join(", ")}
            </>
          ) : null}
          . Partner e figli contano quanto te.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {priorityLabels.map((label, i) => (
            <span
              key={`${label}-${i}`}
              className="border border-line bg-chalk/70 px-3 py-1 text-xs text-moss"
            >
              {i + 1}ª · {label}
            </span>
          ))}
        </div>
        <Link href="/profilo" className="mt-4 inline-block text-sm text-leaf underline-offset-2 hover:underline">
          Modifica nucleo o spunte
        </Link>
      </div>

      <div className="space-y-6">
        {shown.map((match, i) => (
          <ListingCard key={match.listing.id} match={match} rank={i + 1} />
        ))}
      </div>

      <p className="mt-10 text-xs text-moss/60">
        Annunci di esempio (Italia). Il motore è pronto: spunte → ranking → casa fit.
      </p>
    </div>
  );
}
