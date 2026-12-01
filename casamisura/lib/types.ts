export type HouseholdMode = "single" | "famiglia";

export type LivingStyle = "stanza" | "intero" | "casa";

export type Settlement = "citta" | "paese" | "entrambi";

export type ChildProfile = {
  id: string;
  age: number;
  schoolNeed: "nido" | "materna" | "elementari" | "medie" | "superiori" | "nessuna";
};

export type PersonNeeds = {
  name: string;
  role: "tu" | "partner" | "altro";
  workPlace: string;
  maxCommuteMin: number;
  caresAboutQuiet: boolean;
  caresAboutGreen: boolean;
};

export type HouseholdProfile = {
  mode: HouseholdMode;
  settlement: Settlement;
  livingStyle: LivingStyle;
  budgetMax: number;
  roomsMin: number;
  people: PersonNeeds[];
  children: ChildProfile[];
  wantNearGrandparents: boolean;
  grandparentsArea: string;
  /** Ordine = priorità: indice 0 = prima esigenza (lavoro, scuola, …). */
  priorities: string[];
  notes: string;
};

export type ListingTag =
  | "stanza"
  | "appartamento"
  | "casa"
  | "citta"
  | "paese"
  | "scuola"
  | "nido"
  | "verde"
  | "silenzioso"
  | "trasporti"
  | "nonni"
  | "giardino"
  | "terrazzo"
  | "metro";

export type Listing = {
  id: string;
  title: string;
  city: string;
  area: string;
  settlement: "citta" | "paese";
  type: "stanza" | "appartamento" | "casa";
  price: number;
  rooms: number;
  sqm: number;
  image: string;
  nearbyWork: string[];
  schoolAccess: ChildProfile["schoolNeed"][];
  commuteHints: Record<string, number>;
  quiet: number;
  green: number;
  nearGrandparentsZones: string[];
  hasGarden: boolean;
  hasTerrace: boolean;
  nearMetro: boolean;
  tags: ListingTag[];
  blurb: string;
};

export type PersonScore = {
  personName: string;
  role: PersonNeeds["role"];
  score: number;
  reasons: string[];
};

export type MatchResult = {
  listing: Listing;
  total: number;
  personScores: PersonScore[];
  familyReasons: string[];
  blockers: string[];
};
