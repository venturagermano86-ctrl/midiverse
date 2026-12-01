import type { HouseholdMode } from "./types";

export type PriorityId =
  | "lavoro"
  | "scuola"
  | "budget"
  | "spazio"
  | "paese"
  | "stanza"
  | "nonni"
  | "silenzio"
  | "verde"
  | "giardino"
  | "terrazzo"
  | "metro";

export type PriorityOption = {
  id: PriorityId;
  label: string;
  hint: string;
  modes: Array<HouseholdMode | "both">;
};

/** Spunte normali: ordine = urgenza. Prima spunta = prima esigenza. */
export const PRIORITY_OPTIONS: PriorityOption[] = [
  {
    id: "lavoro",
    label: "Vicinanza al lavoro",
    hint: "Meno pendolarismo per te (e per il partner)",
    modes: ["both"],
  },
  {
    id: "scuola",
    label: "Vicinanza alla scuola dei figli",
    hint: "Nido, materna, elementari… sotto casa",
    modes: ["famiglia"],
  },
  {
    id: "metro",
    label: "Vicino alla metro / mezzi",
    hint: "Fermata a piedi, senza dipendere dalla macchina",
    modes: ["both"],
  },
  {
    id: "giardino",
    label: "Giardino",
    hint: "Spazio esterno privato, non solo un balconcino",
    modes: ["both"],
  },
  {
    id: "terrazzo",
    label: "Terrazzo",
    hint: "Aria aperta in città, pranzo fuori, stendere",
    modes: ["both"],
  },
  {
    id: "budget",
    label: "Restare nel budget",
    hint: "Niente fuori cifra, anche se bella",
    modes: ["both"],
  },
  {
    id: "spazio",
    label: "Spazio per tutti",
    hint: "Locali e metri per il nucleo intero",
    modes: ["both"],
  },
  {
    id: "paese",
    label: "Vivere in paese / casa",
    hint: "Non città densa: quiete da paese",
    modes: ["both"],
  },
  {
    id: "stanza",
    label: "Stanza in condivisione",
    hint: "Single: coinquilini, costo basso",
    modes: ["single"],
  },
  {
    id: "nonni",
    label: "Vicino ai nonni / parenti",
    hint: "Rete famiglia a portata",
    modes: ["famiglia"],
  },
  {
    id: "silenzio",
    label: "Zona silenziosa",
    hint: "Dormire e lavorare da casa senza rumore",
    modes: ["both"],
  },
  {
    id: "verde",
    label: "Verde e aria aperta",
    hint: "Parchi, collina, polmoni verdi di quartiere",
    modes: ["both"],
  },
];

export function prioritiesForMode(mode: HouseholdMode): PriorityOption[] {
  return PRIORITY_OPTIONS.filter(
    (p) => p.modes.includes("both") || p.modes.includes(mode),
  );
}

/** Peso decrescente: 1ª esigenza pesa di più, così il ranking converge in fretta. */
export function priorityWeight(rank: number): number {
  const weights = [1, 0.72, 0.5, 0.34, 0.22, 0.14];
  return weights[rank] ?? 0.08;
}
