import { priorityWeight } from "./priorities";
import type {
  ChildProfile,
  HouseholdProfile,
  Listing,
  MatchResult,
  PersonNeeds,
  PersonScore,
} from "./types";

function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function commuteMinutes(listing: Listing, workPlace: string): number | null {
  const key = norm(workPlace);
  if (!key) return null;
  for (const [place, mins] of Object.entries(listing.commuteHints)) {
    if (key.includes(norm(place)) || norm(place).includes(key)) return mins;
  }
  for (const near of listing.nearbyWork) {
    if (key.includes(norm(near)) || norm(near).includes(key)) return 18;
  }
  if (key.includes(norm(listing.city)) || norm(listing.city).includes(key)) return 28;
  return null;
}

function typeFits(profile: HouseholdProfile, listing: Listing): boolean {
  if (profile.mode === "single") {
    if (profile.livingStyle === "stanza" || profile.priorities.includes("stanza")) {
      return listing.type === "stanza";
    }
    if (profile.livingStyle === "casa" || profile.priorities[0] === "paese") {
      return listing.type === "casa" || listing.type === "appartamento";
    }
    return listing.type === "appartamento" || listing.type === "casa";
  }
  if (listing.type === "stanza") return false;
  if (profile.livingStyle === "casa") return listing.type === "casa";
  return true;
}

function settlementFits(profile: HouseholdProfile, listing: Listing): boolean {
  if (profile.priorities.includes("paese") && profile.priorities.indexOf("paese") <= 1) {
    return listing.settlement === "paese" || listing.type === "casa";
  }
  if (profile.settlement === "entrambi") return true;
  return profile.settlement === listing.settlement;
}

function schoolScore(children: ChildProfile[], listing: Listing): { score: number; reasons: string[] } {
  if (children.length === 0) return { score: 1, reasons: [] };
  const reasons: string[] = [];
  let ok = 0;
  for (const child of children) {
    if (child.schoolNeed === "nessuna") {
      ok += 1;
      continue;
    }
    if (listing.schoolAccess.includes(child.schoolNeed)) {
      ok += 1;
      reasons.push(`Scuola ${child.schoolNeed} ok per figlio di ${child.age} anni`);
    } else {
      reasons.push(`Manca accesso chiaro a ${child.schoolNeed}`);
    }
  }
  return { score: ok / children.length, reasons };
}

function scorePerson(person: PersonNeeds, listing: Listing): PersonScore {
  const reasons: string[] = [];
  let score = 0.55;

  const mins = commuteMinutes(listing, person.workPlace);
  if (mins == null) {
    score -= 0.12;
    reasons.push(`Lavoro «${person.workPlace || "non indicato"}»: distanza da verificare`);
  } else if (mins <= person.maxCommuteMin * 0.6) {
    score += 0.28;
    reasons.push(`Lavoro a circa ${mins} min — sotto il limite`);
  } else if (mins <= person.maxCommuteMin) {
    score += 0.14;
    reasons.push(`Lavoro a circa ${mins} min — accettabile`);
  } else {
    score -= 0.28;
    reasons.push(`Pendolarismo ${mins} min: sopra i ${person.maxCommuteMin} min chiesti`);
  }

  if (person.caresAboutQuiet) {
    score += listing.quiet * 0.16 - 0.05;
    reasons.push(
      listing.quiet >= 0.7
        ? "Zona abbastanza silenziosa"
        : "Silenzio solo parziale rispetto a quanto chiesto",
    );
  }
  if (person.caresAboutGreen) {
    score += listing.green * 0.16 - 0.05;
    reasons.push(
      listing.green >= 0.7
        ? "Verde e aria aperta a portata"
        : "Poco verde rispetto a quanto chiesto",
    );
  }

  score = Math.max(0, Math.min(1, score));
  return {
    personName: person.name || (person.role === "partner" ? "Partner" : "Tu"),
    role: person.role,
    score,
    reasons,
  };
}

function axisScore(
  id: string,
  profile: HouseholdProfile,
  listing: Listing,
  peopleAvg: number,
  school: number,
): { value: number; note: string } {
  switch (id) {
    case "lavoro":
      return {
        value: peopleAvg,
        note: peopleAvg >= 0.7 ? "Lavoro: tempi buoni per il nucleo" : "Lavoro: pendolarismo da pesare",
      };
    case "scuola":
      return {
        value: school,
        note:
          profile.children.length === 0
            ? "Nessun figlio in profilo"
            : school >= 0.8
              ? "Scuole allineate ai figli"
              : "Scuole non tutte coperte",
      };
    case "budget":
      return {
        value: listing.price <= profile.budgetMax ? (listing.price <= profile.budgetMax * 0.85 ? 1 : 0.75) : 0.15,
        note:
          listing.price <= profile.budgetMax
            ? `Nel budget (${listing.price} €)`
            : `Fuori budget (${listing.price} €)`,
      };
    case "spazio": {
      const need = Math.max(
        profile.roomsMin,
        profile.people.length + Math.ceil(profile.children.length * 0.7),
      );
      const value = listing.rooms >= need ? 1 : listing.rooms >= need - 1 ? 0.55 : 0.2;
      return {
        value,
        note: value >= 0.9 ? "Spazio sufficiente per tutti" : "Spazio stretto per il nucleo",
      };
    }
    case "paese":
      return {
        value: listing.settlement === "paese" || listing.type === "casa" ? 0.95 : 0.25,
        note: listing.settlement === "paese" ? "Paese / casa" : "Più città che paese",
      };
    case "stanza":
      return {
        value: listing.type === "stanza" ? 1 : 0.1,
        note: listing.type === "stanza" ? "Stanza in condivisione" : "Non è una stanza",
      };
    case "nonni": {
      if (!profile.wantNearGrandparents || !profile.grandparentsArea.trim()) {
        return { value: 0.6, note: "Nonni non impostati come filtro forte" };
      }
      const g = norm(profile.grandparentsArea);
      const hit =
        listing.nearGrandparentsZones.some((z) => norm(z).includes(g) || g.includes(norm(z))) ||
        norm(listing.area).includes(g) ||
        norm(listing.city).includes(g);
      return {
        value: hit ? 1 : 0.2,
        note: hit ? `Vicino ai nonni (${profile.grandparentsArea})` : "Lontano dalla zona nonni",
      };
    }
    case "silenzio":
      return {
        value: listing.quiet,
        note: listing.quiet >= 0.7 ? "Zona quieta" : "Rumore medio/alto",
      };
    case "verde":
      return {
        value: listing.green,
        note: listing.green >= 0.7 ? "Verde a portata" : "Poco verde",
      };
    case "giardino":
      return {
        value: listing.hasGarden ? 1 : 0.12,
        note: listing.hasGarden ? "Ha giardino" : "Senza giardino",
      };
    case "terrazzo":
      return {
        value: listing.hasTerrace ? 1 : 0.15,
        note: listing.hasTerrace ? "Ha terrazzo" : "Senza terrazzo",
      };
    case "metro":
      return {
        value: listing.nearMetro || listing.tags.includes("trasporti") ? 1 : 0.2,
        note:
          listing.nearMetro || listing.tags.includes("trasporti")
            ? "Vicino a metro / mezzi"
            : "Mezzi non a portata immediata",
      };
    default:
      return { value: 0.5, note: "" };
  }
}

export function matchListings(profile: HouseholdProfile, listings: Listing[]): MatchResult[] {
  const priorities =
    profile.priorities.length > 0 ? profile.priorities : ["lavoro", "budget", "spazio"];

  const results: MatchResult[] = [];

  for (const listing of listings) {
    const blockers: string[] = [];
    const familyReasons: string[] = [];

    if (listing.price > profile.budgetMax && priorities[0] === "budget") {
      blockers.push(`Fuori budget (€${listing.price} > €${profile.budgetMax})`);
    } else if (listing.price > profile.budgetMax) {
      familyReasons.push(`Sopra budget (€${listing.price})`);
    }
    if (listing.rooms < profile.roomsMin) {
      blockers.push(`Troppo piccolo: ${listing.rooms} locali, ne servono almeno ${profile.roomsMin}`);
    }
    if (!typeFits(profile, listing)) {
      blockers.push(
        profile.mode === "single"
          ? `Tipo non allineato alla scelta (${profile.livingStyle})`
          : "Stanza in condivisione non adatta a una famiglia",
      );
    }
    if (!settlementFits(profile, listing) && !priorities.includes("paese")) {
      blockers.push(
        profile.settlement === "paese"
          ? "È in città, tu cerchi paese"
          : "È in paese, tu cerchi città",
      );
    }

    if (profile.mode === "famiglia" && profile.children.length > 0) {
      const needed = profile.children.length + profile.people.length;
      if (listing.rooms + 1 < needed && listing.type !== "casa") {
        blockers.push("Pochi spazi rispetto a adulti + figli");
      }
    }

    const personScores = profile.people.map((p) => scorePerson(p, listing));
    const school = schoolScore(profile.children, listing);
    const peopleAvg =
      personScores.reduce((acc, p) => acc + p.score, 0) / Math.max(personScores.length, 1);

    // Partner (moglie/marito) pesa quanto te — mai secondario
    const partner = personScores.find((p) => p.role === "partner");
    const you = personScores.find((p) => p.role === "tu");
    let equity = 0;
    if (partner && you) {
      const gap = Math.abs(partner.score - you.score);
      equity = gap > 0.25 ? -0.1 : gap < 0.1 ? 0.05 : 0;
      if (gap > 0.25) familyReasons.push("Sbilanciato: sta bene a uno ma meno all'altro");
      else if (gap < 0.1) familyReasons.push("Equilibrato per entrambi i partner");
    }

    let weighted = 0;
    let weightSum = 0;
    priorities.forEach((id, rank) => {
      const w = priorityWeight(rank);
      const axis = axisScore(id, profile, listing, peopleAvg, school.score);
      weighted += axis.value * w;
      weightSum += w;
      if (axis.note && rank < 4) familyReasons.push(`${rank + 1}ª esigenza · ${axis.note}`);
    });

    familyReasons.push(...school.reasons.filter((r) => !familyReasons.includes(r)));

    if (profile.mode === "single" && (profile.livingStyle === "stanza" || priorities.includes("stanza"))) {
      if (listing.type === "stanza") familyReasons.push("Allineato: single in stanza");
    }
    if (profile.mode === "famiglia") {
      familyReasons.push("Valutato per tutto il nucleo, non solo per chi cerca");
    }

    let total = weightSum > 0 ? weighted / weightSum : peopleAvg;
    total = total * 0.9 + 0.1 * (blockers.length === 0 ? 1 : 0.3) + equity;
    if (blockers.length) total *= Math.max(0.22, 1 - blockers.length * 0.2);
    total = Math.round(Math.max(0, Math.min(1, total)) * 100);

    results.push({
      listing,
      total,
      personScores,
      familyReasons: Array.from(new Set(familyReasons)).slice(0, 6),
      blockers,
    });
  }

  return results.sort((a, b) => b.total - a.total);
}

export function formatEuro(n: number): string {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
  }).format(n);
}
