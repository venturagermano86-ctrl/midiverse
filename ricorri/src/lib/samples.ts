import type { FactFlags, VerbaleFields } from "../types";

export interface SampleCase {
  id: string;
  label: string;
  blurb: string;
  fields: VerbaleFields;
  facts: FactFlags;
  rawText: string;
}

export const emptyFacts = (): FactFlags => ({
  noVisibleSign: false,
  wrongPlate: false,
  deviceNotCalibrated: false,
  noFlashOrPhoto: false,
  alreadyPaid: false,
  notTheDriver: false,
  duplicateFine: false,
});

export const emptyFields = (): VerbaleFields => ({
  authority: "",
  protocol: "",
  infractionDate: "",
  notificationDate: "",
  amount: "",
  plate: "",
  place: "",
  article: "",
  description: "",
  kind: "altro",
});

export const SAMPLES: SampleCase[] = [
  {
    id: "autovelox-tardivo",
    label: "Autovelox notificato tardi",
    blurb: "Velocità rilevata a gennaio, verbale arrivato a maggio.",
    fields: {
      authority: "Polizia Locale di Modena",
      protocol: "2026/88421",
      infractionDate: "2026-01-12",
      notificationDate: "2026-05-03",
      amount: "173,00",
      plate: "AB123CD",
      place: "SS12, km 42 — Modena",
      article: "Art. 142 cds",
      description: "Eccesso di velocità: 78 km/h in tratto limitato a 50 km/h. Rilevazione con dispositivo autovelox.",
      kind: "autovelox",
    },
    facts: {
      ...emptyFacts(),
      deviceNotCalibrated: true,
      noVisibleSign: true,
    },
    rawText: `COMUNE DI MODENA — POLIZIA LOCALE
VERBALE DI ACCERTAMENTO N. 2026/88421
Data infrazione: 12/01/2026
Data notifica: 03/05/2026
Targa: AB123CD
Luogo: SS12 km 42
Violazione art. 142 Codice della Strada
Eccesso di velocità rilevato con autovelox: 78 km/h (limite 50)
Importo sanzione: € 173,00`,
  },
  {
    id: "ztl-segnaletica",
    label: "ZTL senza cartello chiaro",
    blurb: "Ingresso ZTL: segnaletica assente o poco visibile.",
    fields: {
      authority: "Roma Capitale — Corpo di Polizia Locale",
      protocol: "ZT-441902",
      infractionDate: "2026-02-20",
      notificationDate: "2026-03-08",
      amount: "87,00",
      plate: "EF456GH",
      place: "Via del Corso ang. Via Frattina — Roma",
      article: "Art. 7 cds",
      description: "Circolazione in Zona a Traffico Limitato in orario di divieto, senza permesso.",
      kind: "ztl",
    },
    facts: {
      ...emptyFacts(),
      noVisibleSign: true,
    },
    rawText: `ROMA CAPITALE — POLIZIA LOCALE
Verbale ZT-441902
Infrazione 20/02/2026 — Notifica 08/03/2026
Targa EF456GH — Via del Corso
Art. 7 cds — accesso ZTL non autorizzato
Sanzione € 87,00`,
  },
  {
    id: "sosta-ok",
    label: "Sosta regolare (caso debole)",
    blurb: "Parcheggio su strisce blu: verbale completo e nei tempi.",
    fields: {
      authority: "Comune di Torino — Polizia Municipale",
      protocol: "PM-12033",
      infractionDate: "2026-03-01",
      notificationDate: "2026-03-10",
      amount: "42,00",
      plate: "IJ789KL",
      place: "Corso Francia 12 — Torino",
      article: "Art. 7 cds",
      description: "Sosta in area di parcheggio a pagamento senza esporre titolo valido.",
      kind: "sosta",
    },
    facts: emptyFacts(),
    rawText: `COMUNE DI TORINO
Verbale PM-12033 del 01/03/2026
Notifica 10/03/2026
Targa IJ789KL — Corso Francia 12
Sosta senza ticket — art. 7 cds — € 42,00`,
  },
];
