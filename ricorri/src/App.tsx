import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import "./App.css";
import { analyzeContestabilita } from "./lib/analyzeContestabilita";
import {
  buildRicorsoText,
  downloadRicorsoPdf,
  downloadRicorsoTxt,
} from "./lib/generateRicorso";
import { extractTextFromFile, parseVerbaleText } from "./lib/parseVerbale";
import {
  emptyFacts,
  emptyFields,
  SAMPLES,
  type SampleCase,
} from "./lib/samples";
import type {
  AnalysisResult,
  FactFlags,
  InfractionKind,
  Step,
  VerbaleFields,
} from "./types";

const FACT_LABELS: { key: keyof FactFlags; label: string }[] = [
  { key: "noVisibleSign", label: "Segnaletica assente o poco visibile" },
  { key: "deviceNotCalibrated", label: "Dubbio su taratura/omologazione (autovelox)" },
  { key: "noFlashOrPhoto", label: "Niente foto utile della targa / del passaggio" },
  { key: "wrongPlate", label: "Targa o dati veicolo sbagliati" },
  { key: "duplicateFine", label: "Ho già ricevuto un verbale per lo stesso fatto" },
  { key: "notTheDriver", label: "Non ero io alla guida" },
  { key: "alreadyPaid", label: "Ho già pagato la multa" },
];

function App() {
  const [step, setStep] = useState<Step>("landing");
  const [fields, setFields] = useState<VerbaleFields>(emptyFields());
  const [facts, setFacts] = useState<FactFlags>(emptyFacts());
  const [rawText, setRawText] = useState("");
  const [status, setStatus] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const resetAll = () => {
    setStep("landing");
    setFields(emptyFields());
    setFacts(emptyFacts());
    setRawText("");
    setStatus("");
    setAnalysis(null);
  };

  const openIntake = () => {
    setStep("intake");
    setStatus("");
  };

  const applySample = (sample: SampleCase) => {
    setFields(sample.fields);
    setFacts(sample.facts);
    setRawText(sample.rawText);
    setStatus(`Caricato esempio: ${sample.label}`);
    setStep("intake");
  };

  const onFile = async (file: File | null) => {
    if (!file) return;
    setStatus(`Lettura di ${file.name}…`);
    try {
      const text = await extractTextFromFile(file);
      if (text.trim()) {
        setRawText(text);
        setFields(parseVerbaleText(text));
        setStatus(
          "Testo trovato nel file. Controlla i campi e segna i fatti che conosci.",
        );
      } else {
        setStatus(
          "Foto o PDF senza testo selezionabile: compila i campi a mano (OCR automatico arriva dopo).",
        );
      }
      setStep("intake");
    } catch {
      setStatus("Non sono riuscito a leggere il file. Inserisci i dati manualmente.");
      setStep("intake");
    }
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragOver(false);
    const file = event.dataTransfer.files?.[0] ?? null;
    void onFile(file);
  };

  const updateField = <K extends keyof VerbaleFields>(key: K, value: VerbaleFields[K]) => {
    setFields((prev) => ({ ...prev, [key]: value }));
  };

  const toggleFact = (key: keyof FactFlags) => {
    setFacts((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const runAnalysis = () => {
    if (rawText.trim() && !fields.protocol && !fields.amount) {
      setFields(parseVerbaleText(rawText));
    }
    const result = analyzeContestabilita(fields, facts);
    setAnalysis(result);
    setStep("verdict");
  };

  const ricorsoText = analysis ? buildRicorsoText(fields, facts, analysis) : "";

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#top" onClick={(e) => { e.preventDefault(); resetAll(); }}>
          <span className="brand-mark">Ricorri</span>
          <span className="brand-flag">Italia</span>
        </a>
        {step === "landing" ? (
          <button className="primary-btn" type="button" onClick={openIntake}>
            Controlla il verbale
          </button>
        ) : (
          <button className="ghost-btn" type="button" onClick={resetAll}>
            Torna all’inizio
          </button>
        )}
      </header>

      {step === "landing" && (
        <section className="hero" id="top">
          <div className="hero-copy">
            <h1>La multa si contesta?</h1>
            <p>
              Carica il verbale. In pochi secondi vedi se ci sono motivi seri per
              ricorrere — e scarichi una bozza pronta da completare.
            </p>
            <div className="hero-actions">
              <button className="primary-btn" type="button" onClick={openIntake}>
                Analizza gratis
              </button>
              <button
                className="secondary-btn"
                type="button"
                onClick={() => applySample(SAMPLES[0])}
              >
                Prova un esempio
              </button>
            </div>
            <p className="hero-note">
              App italiana. Prima verifica gratis. Non è uno studio legale: ti dà
              chiarezza, non magia.
            </p>
          </div>

          <aside className="hero-visual" aria-hidden="true">
            <div className="ticket-stamp">Verbale</div>
            <div className="ticket-body">
              <h2>Da pezzo di carta a risposta chiara.</h2>
              <p>
                Stesso meccanismo delle app bollette: documento → verdetto →
                azione. Qui l’azione è il ricorso.
              </p>
              <div className="ticket-meter">
                <div className="ticket-meter-label">
                  <span>Chance di contestazione</span>
                  <span>alta</span>
                </div>
                <div className="meter-track">
                  <div className="meter-fill" />
                </div>
              </div>
            </div>
          </aside>
        </section>
      )}

      {step === "intake" && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2>Carica o compila</h2>
              <p>
                PDF con testo selezionabile viene letto in automatico. Con le foto,
                per ora inserisci i campi — e segna cosa sai del posto.
              </p>
            </div>
          </div>

          <div
            className={`dropzone panel ${dragOver ? "dragover" : ""}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <strong>Trascina qui il verbale (PDF / TXT)</strong>
            <span>oppure</span>
            <div className="actions-row" style={{ justifyContent: "center" }}>
              <button
                className="secondary-btn"
                type="button"
                onClick={() => fileRef.current?.click()}
              >
                Scegli file
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.txt,application/pdf,text/plain,image/*"
                hidden
                onChange={(e: ChangeEvent<HTMLInputElement>) => {
                  void onFile(e.target.files?.[0] ?? null);
                }}
              />
            </div>
          </div>

          <div className="samples">
            {SAMPLES.map((sample) => (
              <button
                key={sample.id}
                className="sample-btn"
                type="button"
                onClick={() => applySample(sample)}
              >
                <b>{sample.label}</b>
                <span>{sample.blurb}</span>
              </button>
            ))}
          </div>

          <div className="grid-2">
            <div className="panel">
              <div className="field-grid">
                <div className="field">
                  <label htmlFor="authority">Ente</label>
                  <input
                    id="authority"
                    value={fields.authority}
                    onChange={(e) => updateField("authority", e.target.value)}
                    placeholder="Polizia Locale…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="protocol">N. verbale</label>
                  <input
                    id="protocol"
                    value={fields.protocol}
                    onChange={(e) => updateField("protocol", e.target.value)}
                    placeholder="2026/…"
                  />
                </div>
                <div className="field">
                  <label htmlFor="infractionDate">Data infrazione</label>
                  <input
                    id="infractionDate"
                    type="date"
                    value={fields.infractionDate}
                    onChange={(e) => updateField("infractionDate", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="notificationDate">Data notifica</label>
                  <input
                    id="notificationDate"
                    type="date"
                    value={fields.notificationDate}
                    onChange={(e) => updateField("notificationDate", e.target.value)}
                  />
                </div>
                <div className="field">
                  <label htmlFor="amount">Importo €</label>
                  <input
                    id="amount"
                    value={fields.amount}
                    onChange={(e) => updateField("amount", e.target.value)}
                    placeholder="173,00"
                  />
                </div>
                <div className="field">
                  <label htmlFor="plate">Targa</label>
                  <input
                    id="plate"
                    value={fields.plate}
                    onChange={(e) => updateField("plate", e.target.value.toUpperCase())}
                    placeholder="AB123CD"
                  />
                </div>
                <div className="field">
                  <label htmlFor="kind">Tipo</label>
                  <select
                    id="kind"
                    value={fields.kind}
                    onChange={(e) => updateField("kind", e.target.value as InfractionKind)}
                  >
                    <option value="autovelox">Autovelox / velocità</option>
                    <option value="ztl">ZTL</option>
                    <option value="sosta">Sosta</option>
                    <option value="semaforo">Semaforo</option>
                    <option value="divieto">Divieto di accesso</option>
                    <option value="altro">Altro</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="article">Articolo</label>
                  <input
                    id="article"
                    value={fields.article}
                    onChange={(e) => updateField("article", e.target.value)}
                    placeholder="Art. 142 cds"
                  />
                </div>
                <div className="field full">
                  <label htmlFor="place">Luogo</label>
                  <input
                    id="place"
                    value={fields.place}
                    onChange={(e) => updateField("place", e.target.value)}
                    placeholder="Via / km / comune"
                  />
                </div>
                <div className="field full">
                  <label htmlFor="description">Contestazione</label>
                  <textarea
                    id="description"
                    value={fields.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Cosa c’è scritto sul verbale"
                  />
                </div>
              </div>
            </div>

            <div className="panel">
              <div className="section-head" style={{ marginBottom: "0.8rem" }}>
                <div>
                  <h2 style={{ fontSize: "1.35rem" }}>Cosa sai tu</h2>
                  <p>Queste spunte pesano sul verdetto più dei campi vuoti.</p>
                </div>
              </div>
              <div className="facts">
                {FACT_LABELS.map((item) => (
                  <label className="fact" key={item.key}>
                    <input
                      type="checkbox"
                      checked={facts[item.key]}
                      onChange={() => toggleFact(item.key)}
                    />
                    <span>{item.label}</span>
                  </label>
                ))}
              </div>
              <div className="field full" style={{ marginTop: "0.9rem" }}>
                <label htmlFor="raw">Testo grezzo (opzionale)</label>
                <textarea
                  id="raw"
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Incolla qui il testo del verbale se ce l’hai"
                />
              </div>
            </div>
          </div>

          <div className="actions-row">
            <button className="primary-btn" type="button" onClick={runAnalysis}>
              Fammi il verdetto
            </button>
            <button
              className="ghost-btn"
              type="button"
              onClick={() => {
                if (rawText.trim()) setFields(parseVerbaleText(rawText));
              }}
            >
              Rileggi il testo
            </button>
          </div>
          {status && <p className="status-line">{status}</p>}
        </section>
      )}

      {step === "verdict" && analysis && (
        <section className="section">
          <div className="panel">
            <div className="verdict-hero">
              <div>
                <span className={`badge ${analysis.level}`}>
                  {analysis.level === "forte"
                    ? "Motivi forti"
                    : analysis.level === "possibile"
                      ? "Motivi possibili"
                      : "Motivi deboli"}
                </span>
                <h2 style={{ margin: "0.7rem 0 0.4rem" }}>{analysis.headline}</h2>
                <p style={{ margin: 0, color: "var(--ink-soft)", maxWidth: "52ch" }}>
                  {analysis.summary}
                </p>
              </div>
              <div
                className="score-ring"
                style={{ ["--p" as string]: analysis.score }}
                aria-label={`Punteggio ${analysis.score} su 100`}
              >
                <span>{analysis.score}</span>
              </div>
            </div>

            <div className="meta-row">
              {analysis.daysToNotify !== null && (
                <span className="meta-pill">
                  Giorni infrazione → notifica: {analysis.daysToNotify}
                </span>
              )}
              {analysis.daysToContest !== null && (
                <span className="meta-pill">
                  Giorni stimati rimasti per ricorrere: {analysis.daysToContest}
                </span>
              )}
              {fields.amount && (
                <span className="meta-pill">Importo verbale: € {fields.amount}</span>
              )}
            </div>

            {analysis.grounds.length > 0 && (
              <div className="grounds">
                {analysis.grounds.map((g) => (
                  <article className="ground" key={g.id}>
                    <h3>{g.title}</h3>
                    <p>{g.detail}</p>
                  </article>
                ))}
              </div>
            )}

            {analysis.warnings.length > 0 && (
              <div className="warnings">
                {analysis.warnings.map((w) => (
                  <div className="warning" key={w}>
                    {w}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="panel" style={{ marginTop: "1rem" }}>
            <div className="section-head">
              <div>
                <h2 style={{ fontSize: "1.5rem" }}>Bozza di ricorso</h2>
                <p>
                  Completa i tuoi dati, allega foto del luogo e verifica ente
                  competente prima di inviare.
                </p>
              </div>
            </div>
            <pre className="ricorso-box">{ricorsoText}</pre>
            <div className="actions-row">
              <button
                className="primary-btn"
                type="button"
                onClick={() => downloadRicorsoPdf(fields, facts, analysis)}
              >
                Scarica PDF
              </button>
              <button
                className="secondary-btn"
                type="button"
                onClick={() => downloadRicorsoTxt(fields, facts, analysis)}
              >
                Scarica TXT
              </button>
              <button className="ghost-btn" type="button" onClick={() => setStep("intake")}>
                Modifica dati
              </button>
            </div>
            <p className="disclaimer">
              Ricorri fornisce un’analisi automatica a scopo informativo. Non
              costituisce parere legale. Termini, competenze e esiti dipendono dal
              caso concreto: in dubbio consulta un avvocato o un patronato.
            </p>
          </div>
        </section>
      )}

      <footer className="footer">
        <span>Ricorri — verbale in, chiarezza out.</span>
        <span>Made in Italy · prima verifica gratis</span>
      </footer>
    </div>
  );
}

export default App;
