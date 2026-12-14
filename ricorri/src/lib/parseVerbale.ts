import type { InfractionKind, VerbaleFields } from "../types";
import { emptyFields } from "./samples";

function firstMatch(text: string, patterns: RegExp[]): string {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match?.[1]) return match[1].trim();
  }
  return "";
}

function normalizeDate(raw: string): string {
  const m = raw.match(/(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})/);
  if (!m) return "";
  const day = m[1].padStart(2, "0");
  const month = m[2].padStart(2, "0");
  let year = m[3];
  if (year.length === 2) year = `20${year}`;
  return `${year}-${month}-${day}`;
}

function detectKind(text: string): InfractionKind {
  const t = text.toLowerCase();
  if (/autovelox|velocit|tutor|telelaser|km\/h|art\.?\s*142/.test(t)) return "autovelox";
  if (/\bztl\b|traffico limitato|varco/.test(t)) return "ztl";
  if (/sosta|parcheggio|strisce|ticket|art\.?\s*157/.test(t)) return "sosta";
  if (/semaforo|luce rossa|art\.?\s*146/.test(t)) return "semaforo";
  if (/divieto|senso unico|art\.?\s*41/.test(t)) return "divieto";
  return "altro";
}

export function parseVerbaleText(raw: string): VerbaleFields {
  const fields = emptyFields();
  if (!raw.trim()) return fields;

  fields.protocol = firstMatch(raw, [
    /(?:verbale|protocollo|n\.?|num\.?)\s*(?:di accertamento\s*)?(?:n\.?\s*)?([A-Z0-9][A-Z0-9\-\/]{3,})/i,
    /\b((?:ZT|PM|202\d)[\/\-]?\d{3,})\b/,
  ]);

  fields.authority = firstMatch(raw, [
    /((?:comune|citt[aà]|polizia\s+locale|polizia\s+municipale|roma\s+capitale)[^\n]{0,60})/i,
  ]);

  const infraRaw = firstMatch(raw, [
    /(?:data\s+)?infrazione[:\s]+([0-9./\-]{8,10})/i,
    /(?:accertata|rilevata)\s+il\s+([0-9./\-]{8,10})/i,
  ]);
  fields.infractionDate = normalizeDate(infraRaw);

  const notifyRaw = firstMatch(raw, [
    /(?:data\s+)?notif(?:ica|icazione)[:\s]+([0-9./\-]{8,10})/i,
    /notificat[oa]\s+il\s+([0-9./\-]{8,10})/i,
  ]);
  fields.notificationDate = normalizeDate(notifyRaw);

  fields.amount = firstMatch(raw, [
    /(?:importo|sanzione|ammontare)[^\d€]{0,20}(?:€\s*)?(\d{1,4}(?:[.,]\d{2})?)/i,
    /€\s*(\d{1,4}(?:[.,]\d{2})?)/,
  ]);

  fields.plate = firstMatch(raw, [
    /targa[:\s]+([A-Z]{2}\s?\d{3}\s?[A-Z]{2})/i,
    /\b([A-Z]{2}\d{3}[A-Z]{2})\b/,
  ]).replace(/\s+/g, "").toUpperCase();

  fields.place = firstMatch(raw, [
    /(?:luogo|localit[aà]|via|indirizzo)[:\s]+([^\n]{8,80})/i,
  ]);

  fields.article = firstMatch(raw, [
    /(art\.?\s*\d+\s*(?:cds|c\.d\.s\.?|codice della strada)?)/i,
  ]);

  fields.kind = detectKind(raw);
  fields.description = raw
    .split(/\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 24)
    .slice(0, 3)
    .join(" ");

  return fields;
}

export async function extractTextFromFile(file: File): Promise<string> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".txt")) return file.text();

  if (lower.endsWith(".pdf") || file.type === "application/pdf") {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
      "pdfjs-dist/build/pdf.worker.min.mjs",
      import.meta.url,
    ).toString();

    const data = new Uint8Array(await file.arrayBuffer());
    const doc = await pdfjs.getDocument({ data }).promise;
    const chunks: string[] = [];
    for (let page = 1; page <= doc.numPages; page += 1) {
      const p = await doc.getPage(page);
      const content = await p.getTextContent();
      chunks.push(
        content.items
          .map((item) => ("str" in item ? String(item.str) : ""))
          .join(" "),
      );
    }
    return chunks.join("\n");
  }

  // Photo uploads: no OCR key in this MVP — return empty and ask for manual fields.
  return "";
}
