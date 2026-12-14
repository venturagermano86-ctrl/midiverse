# Ricorri

App italiana: carichi il verbale della multa e scopri se vale la pena contestarlo. Poi scarichi una bozza di ricorso.

## Perché esiste

Stesso schema delle app “foto bolletta → risparmi €X”, applicato alle multe:

1. Documento che fa male
2. Verdetto in pochi secondi
3. Azione subito (bozza ricorso)
4. Growth: *commenta MULTA*

## MVP

- Upload PDF/TXT con estrazione testo (pdf.js)
- Form campi verbale + fatti dell’utente
- Motore di contestabilità (termini 90/30 giorni, segnaletica, taratura, errori targa, …)
- Download bozza ricorso PDF/TXT
- 3 esempi pronti per demo / reel

## Avvio

```bash
cd ricorri
npm install
npm run dev
```

## Nota legale

Analisi automatica informativa. Non è consulenza legale.
