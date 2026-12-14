import { jsPDF } from "jspdf";
import type { AnalysisResult, FactFlags, VerbaleFields } from "../types";

function formatITDate(iso: string): string {
  if (!iso) return "…";
  const [y, m, d] = iso.split("-");
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y}`;
}

export function buildRicorsoText(
  fields: VerbaleFields,
  facts: FactFlags,
  analysis: AnalysisResult,
): string {
  const oggi = new Date().toLocaleDateString("it-IT");
  const groundsList =
    analysis.grounds.length > 0
      ? analysis.grounds.map((g, i) => `${i + 1}. ${g.title}. ${g.detail}`).join("\n\n")
      : "1. Si contestano la legittimità e la fondatezza dell’accertamento, riservandosi di produrre memorie e documenti.";

  const extraFacts: string[] = [];
  if (facts.noVisibleSign) extraFacts.push("segnaletica assente o non sufficientemente visibile sul posto");
  if (facts.deviceNotCalibrated) extraFacts.push("possibile difetto di omologazione/taratura del dispositivo di rilevamento");
  if (facts.wrongPlate) extraFacts.push("errata indicazione della targa o dei dati del veicolo");
  if (facts.noFlashOrPhoto) extraFacts.push("mancanza di documentazione fotografica idonea");
  if (facts.duplicateFine) extraFacts.push("possibile duplicazione della sanzione per il medesimo fatto");

  return `Al Sig. Prefetto / Al Giudice di Pace competente
c/o ${fields.authority || "[Ente accertatore]"}

Oggetto: ricorso avverso verbale n. ${fields.protocol || "[numero]"} del ${formatITDate(fields.infractionDate)}
Targa ${fields.plate || "[targa]"} — importo € ${fields.amount || "…"}

Il/La sottoscritto/a ________________________________, nato/a a _______________ il __/__/____,
residente in ________________________________, C.F. ________________________,
propone ricorso avverso il verbale in oggetto, notificato in data ${formatITDate(fields.notificationDate)}.

FATTO
In data ${formatITDate(fields.infractionDate)}, nel luogo ${fields.place || "[luogo]"}, veniva elevato il verbale n. ${fields.protocol || "[numero]"} per violazione ${fields.article || "delle norme del Codice della Strada"} (${fields.description || "contestazione come da verbale"}).

DIRITTO
Si chiede l’annullamento del verbale per i seguenti motivi:

${groundsList}

${extraFacts.length ? `Si evidenzia inoltre che: ${extraFacts.join("; ")}.` : ""}

Per questi motivi,
CHIEDE
che l’Ill.ma Autorità adita voglia annullare il verbale n. ${fields.protocol || "[numero]"} e ogni atto consequenziale, con vittoria delle spese ove dovute.

Si allega: copia del verbale; documento di identità; eventuale documentazione fotografica del luogo; ogni altro atto utile.

Luogo e data: _______________, ${oggi}

Firma _______________________________


---
Bozza generata da Ricorri a scopo informativo.
Non è consulenza legale e non sostituisce un avvocato o un patronato.
Verifica termini, ente competente e requisiti formali prima di inviare.
`;
}

export function downloadRicorsoPdf(
  fields: VerbaleFields,
  facts: FactFlags,
  analysis: AnalysisResult,
): void {
  const text = buildRicorsoText(fields, facts, analysis);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const margin = 48;
  const width = doc.internal.pageSize.getWidth() - margin * 2;
  const lines = doc.splitTextToSize(text, width);
  let y = margin;
  const lineHeight = 14;

  doc.setFont("times", "normal");
  doc.setFontSize(11);

  for (const line of lines) {
    if (y > doc.internal.pageSize.getHeight() - margin) {
      doc.addPage();
      y = margin;
    }
    doc.text(line, margin, y);
    y += lineHeight;
  }

  const name = `ricorso-${fields.protocol || "bozza"}`.replace(/[^\w\-]+/g, "_");
  doc.save(`${name}.pdf`);
}

export function downloadRicorsoTxt(
  fields: VerbaleFields,
  facts: FactFlags,
  analysis: AnalysisResult,
): void {
  const text = buildRicorsoText(fields, facts, analysis);
  const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ricorso-${fields.protocol || "bozza"}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
