export type InfractionKind =
  | "autovelox"
  | "ztl"
  | "sosta"
  | "semaforo"
  | "divieto"
  | "altro";

export type VerdictLevel = "forte" | "possibile" | "debole";

export interface VerbaleFields {
  authority: string;
  protocol: string;
  infractionDate: string;
  notificationDate: string;
  amount: string;
  plate: string;
  place: string;
  article: string;
  description: string;
  kind: InfractionKind;
}

export interface FactFlags {
  noVisibleSign: boolean;
  wrongPlate: boolean;
  deviceNotCalibrated: boolean;
  noFlashOrPhoto: boolean;
  alreadyPaid: boolean;
  notTheDriver: boolean;
  duplicateFine: boolean;
}

export interface Ground {
  id: string;
  title: string;
  detail: string;
  weight: number;
}

export interface AnalysisResult {
  level: VerdictLevel;
  score: number;
  headline: string;
  summary: string;
  grounds: Ground[];
  warnings: string[];
  daysToNotify: number | null;
  daysToContest: number | null;
}

export type Step = "landing" | "intake" | "verdict";
