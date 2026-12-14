import type {
  AnalysisResult,
  FactFlags,
  Ground,
  VerbaleFields,
  VerdictLevel,
} from "../types";

function parseITDate(value: string): Date | null {
  if (!value) return null;
  const d = new Date(`${value}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 86_400_000);
}

function levelFromScore(score: number): VerdictLevel {
  if (score >= 55) return "forte";
  if (score >= 28) return "possibile";
  return "debole";
}

export function analyzeContestabilita(
  fields: VerbaleFields,
  facts: FactFlags,
): AnalysisResult {
  const grounds: Ground[] = [];
  const warnings: string[] = [];
  let score = 0;

  const infra = parseITDate(fields.infractionDate);
  const notify = parseITDate(fields.notificationDate);
  let daysToNotify: number | null = null;
  let daysToContest: number | null = null;

  if (infra && notify) {
    daysToNotify = daysBetween(infra, notify);
    // Art. 201 cds: in molti casi la notifica oltre 90 giorni è un vizio rilevante.
    if (daysToNotify > 90) {
      grounds.push({
        id: "late-notice",
        title: "Notifica oltre i 90 giorni",
        detail: `Tra infrazione e notifica risultano ${daysToNotify} giorni. Oltre la soglia dei 90 giorni (art. 201 cds) il verbale è spesso annullabile, salvo eccezioni.`,
        weight: 40,
      });
      score += 40;
    } else if (daysToNotify > 75) {
      grounds.push({
        id: "borderline-notice",
        title: "Notifica ai limiti dei termini",
        detail: `Notifica a ${daysToNotify} giorni dall’infrazione: conviene verificare con precisione il dies a quo e le eventuali interruzioni.`,
        weight: 18,
      });
      score += 18;
    }
  } else {
    warnings.push("Mancano data infrazione e/o notifica: senza queste date il verdetto è parziale.");
  }

  if (notify) {
    const today = new Date();
    const elapsed = daysBetween(notify, today);
    daysToContest = Math.max(0, 30 - elapsed);
    if (elapsed > 30) {
      warnings.push(
        "Sembra scaduto il termine ordinario di 30 giorni per il ricorso al Prefetto / Giudice di Pace. Verifica eventuali sospensioni o peculiare dies a quo.",
      );
      score = Math.max(0, score - 15);
    }
  }

  const missing: string[] = [];
  if (!fields.authority) missing.push("ente");
  if (!fields.protocol) missing.push("numero verbale");
  if (!fields.place) missing.push("luogo");
  if (!fields.article && !fields.description) missing.push("norma/contestazione");
  if (!fields.amount) missing.push("importo");
  if (missing.length >= 2) {
    grounds.push({
      id: "incomplete",
      title: "Elementi essenziali incompleti",
      detail: `Nel verbale risultano deboli o assenti: ${missing.join(", ")}. L’incompletezza può fondare nullità o annullabilità.`,
      weight: 22,
    });
    score += 22;
  }

  if (facts.wrongPlate) {
    grounds.push({
      id: "wrong-plate",
      title: "Targa o veicolo errati",
      detail: "Se la targa o i dati del veicolo non corrispondono, il verbale può essere impugnato per errore materiale sostanziale.",
      weight: 35,
    });
    score += 35;
  }

  if (facts.noVisibleSign) {
    const title =
      fields.kind === "ztl"
        ? "Segnaletica ZTL assente o poco visibile"
        : fields.kind === "autovelox"
          ? "Mancata segnalazione del tratto controllato"
          : "Segnaletica assente o non percepibile";
    grounds.push({
      id: "signs",
      title,
      detail:
        "La mancata o insufficiente segnaletica è uno dei motivi più usati (e spesso accolti) nei ricorsi, se documentata con foto del luogo.",
      weight: fields.kind === "ztl" || fields.kind === "autovelox" ? 28 : 20,
    });
    score += fields.kind === "ztl" || fields.kind === "autovelox" ? 28 : 20;
  }

  if (facts.deviceNotCalibrated && (fields.kind === "autovelox" || /142|veloc/.test(`${fields.article} ${fields.description}`.toLowerCase()))) {
    grounds.push({
      id: "calibration",
      title: "Taratura / omologazione del dispositivo",
      detail:
        "Per i rilevatori di velocità puoi chiedere decreto di omologazione e certificati di taratura. Se mancano o sono scaduti, il rilievo è contestabile.",
      weight: 30,
    });
    score += 30;
  }

  if (facts.noFlashOrPhoto && fields.kind === "autovelox") {
    grounds.push({
      id: "no-photo",
      title: "Manca prova fotografica utile",
      detail:
        "Se non c’è foto della targa o il fotogramma è illeggibile, puoi eccepire insufficiente prova della violazione.",
      weight: 18,
    });
    score += 18;
  }

  if (facts.duplicateFine) {
    grounds.push({
      id: "duplicate",
      title: "Possibile doppia sanzione",
      detail: "Due verbali per lo stesso fatto e lo stesso momento possono configurare duplicazione illegittima.",
      weight: 32,
    });
    score += 32;
  }

  if (facts.alreadyPaid) {
    grounds.push({
      id: "paid",
      title: "Pagamento già effettuato",
      detail: "Se hai già pagato in misura ridotta, di solito il ricorso non conviene: valuta solo casi di errore evidente.",
      weight: 5,
    });
    warnings.push("Hai indicato un pagamento già fatto: il ricorso ha senso solo in casi particolari.");
    score = Math.min(score, 25);
  }

  if (facts.notTheDriver) {
    grounds.push({
      id: "not-driver",
      title: "Non eri alla guida",
      detail:
        "Il proprietario può comunicare i dati del conducente nei termini di legge. Non è un’impugnazione automatica del verbale, ma evita punti / effetti collaterali.",
      weight: 12,
    });
    score += 12;
    warnings.push("Comunicare il conducente è diverso dal ricorso: valuta la procedura corretta per il tuo caso.");
  }

  if (fields.kind === "autovelox" && grounds.every((g) => g.id !== "calibration") && !facts.deviceNotCalibrated) {
    warnings.push("Per gli autovelox conviene sempre chiedere taratura e omologazione all’ente.");
  }

  score = Math.min(100, score);
  const level = levelFromScore(score);

  const headline =
    level === "forte"
      ? "Sì: ci sono buoni motivi per contestare"
      : level === "possibile"
        ? "Forse: il ricorso ha qualche chance"
        : "Difficile: il verbale sembra solido";

  const summary =
    level === "forte"
      ? "Dai dati inseriti emergono vizi rilevanti. Non è una garanzia di vittoria, ma ha senso preparare un ricorso documentato."
      : level === "possibile"
        ? "Non è un caso banale: alcuni elementi aiutano, altri no. Una bozza ti serve per capire se vale la pratica."
        : "Con le informazioni attuali i motivi forti scarseggiano. Puoi comunque scaricare una bozza e farla rivedere.";

  grounds.sort((a, b) => b.weight - a.weight);

  return {
    level,
    score,
    headline,
    summary,
    grounds,
    warnings,
    daysToNotify,
    daysToContest,
  };
}
