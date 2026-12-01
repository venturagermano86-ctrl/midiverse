"use client";

import { prioritiesForMode, type PriorityId } from "@/lib/priorities";
import type { HouseholdMode } from "@/lib/types";

type Props = {
  mode: HouseholdMode;
  selected: string[];
  onChange: (next: string[]) => void;
};

/**
 * Spunte in ordine: la prima crocetta = prima esigenza.
 * Così il ranking punta subito alla casa migliore.
 */
export function PriorityPicker({ mode, selected, onChange }: Props) {
  const options = prioritiesForMode(mode);

  function toggle(id: PriorityId) {
    if (selected.includes(id)) {
      onChange(selected.filter((x) => x !== id));
      return;
    }
    onChange([...selected, id]);
  }

  function move(id: string, dir: -1 | 1) {
    const i = selected.indexOf(id);
    if (i < 0) return;
    const j = i + dir;
    if (j < 0 || j >= selected.length) return;
    const next = [...selected];
    const tmp = next[i];
    next[i] = next[j];
    next[j] = tmp;
    onChange(next);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-2xl font-semibold text-ink">Cosa conta di più?</h2>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-moss/85">
          Metti le spunte normali. L’ordine è l’urgenza: <strong>prima esigenza in cima</strong>{" "}
          (lavoro, scuola dei figli, budget…). Così trovi la casa migliore nel minor tempo.
        </p>
      </div>

      {selected.length > 0 ? (
        <ol className="space-y-2 rounded-sm border border-line bg-chalk/70 p-4">
          {selected.map((id, index) => {
            const opt = options.find((o) => o.id === id);
            if (!opt) return null;
            return (
              <li
                key={id}
                className="flex items-center justify-between gap-3 border-b border-line/70 py-2 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <span className="font-display text-lg text-leaf">{index + 1}ª</span>
                  <span className="text-sm font-medium text-ink">{opt.label}</span>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    aria-label="Alza priorità"
                    onClick={() => move(id, -1)}
                    className="px-2 py-1 text-sm text-moss hover:text-ink"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Abbassa priorità"
                    onClick={() => move(id, 1)}
                    className="px-2 py-1 text-sm text-moss hover:text-ink"
                  >
                    ↓
                  </button>
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-clay">Seleziona almeno una esigenza per andare veloce.</p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((opt) => {
          const on = selected.includes(opt.id);
          const rank = selected.indexOf(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              className={`flex items-start gap-3 border px-4 py-3 text-left transition ${
                on
                  ? "border-leaf bg-leaf/10"
                  : "border-line bg-chalk/50 hover:border-sage"
              }`}
            >
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border ${
                  on ? "border-leaf bg-leaf text-chalk" : "border-ink/30"
                }`}
                aria-hidden
              >
                {on ? (rank + 1).toString() : ""}
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink">{opt.label}</span>
                <span className="mt-0.5 block text-xs text-moss/75">{opt.hint}</span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
