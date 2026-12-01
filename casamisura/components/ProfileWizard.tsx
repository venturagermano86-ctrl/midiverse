"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DEFAULT_PROFILE, WORK_SUGGESTIONS } from "@/lib/listings";
import { makeId, loadProfile, saveProfile } from "@/lib/profile-store";
import type { ChildProfile, HouseholdProfile, PersonNeeds } from "@/lib/types";
import { PriorityPicker } from "./PriorityPicker";

const SCHOOL_OPTS: ChildProfile["schoolNeed"][] = [
  "nido",
  "materna",
  "elementari",
  "medie",
  "superiori",
  "nessuna",
];

type Step = "nucleo" | "priorita" | "dettagli";

export function ProfileWizard() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("nucleo");
  const [profile, setProfile] = useState<HouseholdProfile>(
    () => structuredClone(DEFAULT_PROFILE) as HouseholdProfile,
  );
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setProfile(loadProfile());
    setReady(true);
  }, []);

  const partner = useMemo(
    () => profile.people.find((p) => p.role === "partner"),
    [profile.people],
  );
  const you = useMemo(
    () => profile.people.find((p) => p.role === "tu") ?? profile.people[0],
    [profile.people],
  );

  function patch(partial: Partial<HouseholdProfile>) {
    setProfile((p) => ({ ...p, ...partial }));
  }

  function setYou(next: Partial<PersonNeeds>) {
    setProfile((p) => ({
      ...p,
      people: p.people.map((person) =>
        person.role === "tu" ? { ...person, ...next } : person,
      ),
    }));
  }

  function setPartner(next: Partial<PersonNeeds>) {
    setProfile((p) => {
      const has = p.people.some((x) => x.role === "partner");
      if (!has) {
        return {
          ...p,
          people: [
            ...p.people,
            {
              name: "Partner",
              role: "partner",
              workPlace: "",
              maxCommuteMin: 35,
              caresAboutQuiet: false,
              caresAboutGreen: false,
              ...next,
            },
          ],
        };
      }
      return {
        ...p,
        people: p.people.map((person) =>
          person.role === "partner" ? { ...person, ...next } : person,
        ),
      };
    });
  }

  function switchMode(mode: HouseholdProfile["mode"]) {
    setProfile((p) => {
      const next: HouseholdProfile = {
        ...p,
        mode,
        livingStyle: mode === "single" ? p.livingStyle : "intero",
        priorities:
          mode === "famiglia"
            ? ["lavoro", "scuola", "spazio", "budget"]
            : ["lavoro", "budget", "metro"],
        children: mode === "single" ? [] : p.children,
        people:
          mode === "single"
            ? p.people.filter((x) => x.role === "tu")
            : p.people.some((x) => x.role === "partner")
              ? p.people
              : [
                  ...p.people,
                  {
                    name: "Partner",
                    role: "partner",
                    workPlace: "",
                    maxCommuteMin: 35,
                    caresAboutQuiet: true,
                    caresAboutGreen: false,
                  },
                ],
      };
      return next;
    });
  }

  function addChild() {
    const child: ChildProfile = {
      id: makeId("child"),
      age: 6,
      schoolNeed: "elementari",
    };
    setProfile((p) => ({
      ...p,
      children: [...p.children, child],
      roomsMin: Math.max(p.roomsMin, p.people.length + p.children.length),
    }));
  }

  function updateChild(id: string, next: Partial<ChildProfile>) {
    setProfile((p) => ({
      ...p,
      children: p.children.map((c) => (c.id === id ? { ...c, ...next } : c)),
    }));
  }

  function removeChild(id: string) {
    setProfile((p) => ({ ...p, children: p.children.filter((c) => c.id !== id) }));
  }

  function finish() {
    saveProfile(profile);
    router.push("/risultati");
  }

  if (!ready) {
    return <p className="px-5 py-16 text-moss">Carico il nucleo…</p>;
  }

  return (
    <div className="mx-auto max-w-3xl px-5 py-10 md:px-8">
      <div className="mb-8 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.14em] text-sage">
        {(
          [
            ["nucleo", "1 · Nucleo"],
            ["priorita", "2 · Priorità"],
            ["dettagli", "3 · Dettagli"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setStep(id)}
            className={`rounded-sm px-3 py-1.5 ${
              step === id ? "bg-moss text-chalk" : "bg-ink/5 text-moss"
            }`}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto normal-case tracking-normal text-moss/70">
          Tre passi. Poi le case, subito.
        </span>
      </div>

      {step === "nucleo" ? (
        <section className="animate-rise space-y-8">
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink md:text-4xl">
              Chi cerca casa?
            </h1>
            <p className="mt-3 max-w-xl text-moss/85">
              Single o famiglia: il matching pesa tutti — partner incluso, non come optional.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                {
                  id: "single" as const,
                  title: "Single",
                  text: "Stanza, appartamento o casa in paese — dipende da come vivi.",
                },
                {
                  id: "famiglia" as const,
                  title: "Sposato / famiglia",
                  text: "Partner, figli, lavoro di entrambi, scuola. Casa per tutti.",
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => switchMode(opt.id)}
                className={`border px-5 py-5 text-left transition ${
                  profile.mode === opt.id
                    ? "border-leaf bg-leaf/10 shadow-lift"
                    : "border-line bg-chalk/60 hover:border-sage"
                }`}
              >
                <span className="font-display text-xl text-ink">{opt.title}</span>
                <span className="mt-2 block text-sm text-moss/80">{opt.text}</span>
              </button>
            ))}
          </div>

          {profile.mode === "single" ? (
            <div className="space-y-4 border border-line bg-chalk/60 p-5">
              <h2 className="font-display text-xl text-ink">Come vuoi abitare?</h2>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    ["stanza", "In stanza"],
                    ["intero", "Appartamento intero"],
                    ["casa", "Casa (anche in paese)"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch({ livingStyle: id })}
                    className={`border px-3 py-3 text-sm ${
                      profile.livingStyle === id
                        ? "border-leaf bg-leaf/15 font-semibold"
                        : "border-line"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-5 border border-line bg-chalk/60 p-5">
              <h2 className="font-display text-xl text-ink">Partner e figli</h2>
              <label className="block text-sm">
                <span className="text-moss">Nome partner</span>
                <input
                  className="mt-1 w-full border border-line bg-chalk px-3 py-2"
                  value={partner?.name ?? ""}
                  onChange={(e) => setPartner({ name: e.target.value })}
                  placeholder="es. Moglie / marito"
                />
              </label>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-moss">
                  Figli: <strong>{profile.children.length}</strong>
                </p>
                <button
                  type="button"
                  onClick={addChild}
                  className="bg-moss px-3 py-2 text-sm text-chalk"
                >
                  Aggiungi figlio
                </button>
              </div>
              <div className="space-y-3">
                {profile.children.map((c, i) => (
                  <div key={c.id} className="grid gap-2 border border-line p-3 sm:grid-cols-[1fr_1fr_auto]">
                    <label className="text-sm">
                      Età figlio {i + 1}
                      <input
                        type="number"
                        min={0}
                        max={25}
                        className="mt-1 w-full border border-line bg-chalk px-2 py-1.5"
                        value={c.age}
                        onChange={(e) => updateChild(c.id, { age: Number(e.target.value) })}
                      />
                    </label>
                    <label className="text-sm">
                      Scuola
                      <select
                        className="mt-1 w-full border border-line bg-chalk px-2 py-1.5"
                        value={c.schoolNeed}
                        onChange={(e) =>
                          updateChild(c.id, {
                            schoolNeed: e.target.value as ChildProfile["schoolNeed"],
                          })
                        }
                      >
                        {SCHOOL_OPTS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      className="self-end text-sm text-clay"
                      onClick={() => removeChild(c.id)}
                    >
                      Rimuovi
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setStep("priorita")}
              className="bg-ink px-5 py-3 text-sm font-semibold text-chalk"
            >
              Avanti: priorità
            </button>
          </div>
        </section>
      ) : null}

      {step === "priorita" ? (
        <section className="animate-rise space-y-8">
          <PriorityPicker
            mode={profile.mode}
            selected={profile.priorities}
            onChange={(priorities) => patch({ priorities })}
          />
          <div className="flex justify-between gap-3">
            <button type="button" onClick={() => setStep("nucleo")} className="text-sm text-moss">
              Indietro
            </button>
            <button
              type="button"
              disabled={profile.priorities.length === 0}
              onClick={() => setStep("dettagli")}
              className="bg-ink px-5 py-3 text-sm font-semibold text-chalk disabled:opacity-40"
            >
              Avanti: dettagli rapidi
            </button>
          </div>
        </section>
      ) : null}

      {step === "dettagli" ? (
        <section className="animate-rise space-y-8">
          <div>
            <h1 className="font-display text-3xl font-semibold text-ink">Dettagli rapidi</h1>
            <p className="mt-2 text-sm text-moss/85">
              Solo quello che serve al ranking. Poi vedi subito le case ordinate sulla tua 1ª esigenza.
            </p>
          </div>

          <div className="grid gap-4 border border-line bg-chalk/60 p-5 md:grid-cols-2">
            <label className="text-sm">
              Budget max / mese (€)
              <input
                type="number"
                className="mt-1 w-full border border-line bg-chalk px-3 py-2"
                value={profile.budgetMax}
                onChange={(e) => patch({ budgetMax: Number(e.target.value) })}
              />
            </label>
            <label className="text-sm">
              Locali minimi
              <input
                type="number"
                min={1}
                className="mt-1 w-full border border-line bg-chalk px-3 py-2"
                value={profile.roomsMin}
                onChange={(e) => patch({ roomsMin: Number(e.target.value) })}
              />
            </label>
            <label className="text-sm md:col-span-2">
              Dove cerchi
              <div className="mt-2 grid grid-cols-3 gap-2">
                {(
                  [
                    ["citta", "Città"],
                    ["paese", "Paese"],
                    ["entrambi", "Entrambi"],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => patch({ settlement: id })}
                    className={`border px-2 py-2 text-sm ${
                      profile.settlement === id ? "border-leaf bg-leaf/15" : "border-line"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </label>
          </div>

          <div className="space-y-4 border border-line bg-chalk/60 p-5">
            <h2 className="font-display text-xl text-ink">Lavoro</h2>
            <label className="block text-sm">
              Il tuo lavoro (zona)
              <input
                list="work-places"
                className="mt-1 w-full border border-line bg-chalk px-3 py-2"
                value={you?.workPlace ?? ""}
                onChange={(e) => setYou({ workPlace: e.target.value })}
                placeholder="es. Porta Nuova"
              />
            </label>
            <label className="block text-sm">
              Max minuti di tragitto: {you?.maxCommuteMin ?? 35}
              <input
                type="range"
                min={10}
                max={90}
                className="mt-2 w-full"
                value={you?.maxCommuteMin ?? 35}
                onChange={(e) => setYou({ maxCommuteMin: Number(e.target.value) })}
              />
            </label>
            {profile.mode === "famiglia" ? (
              <>
                <label className="block text-sm">
                  Lavoro del partner (zona)
                  <input
                    list="work-places"
                    className="mt-1 w-full border border-line bg-chalk px-3 py-2"
                    value={partner?.workPlace ?? ""}
                    onChange={(e) => setPartner({ workPlace: e.target.value })}
                    placeholder="es. Bergamo"
                  />
                </label>
                <label className="block text-sm">
                  Max minuti partner: {partner?.maxCommuteMin ?? 35}
                  <input
                    type="range"
                    min={10}
                    max={90}
                    className="mt-2 w-full"
                    value={partner?.maxCommuteMin ?? 35}
                    onChange={(e) => setPartner({ maxCommuteMin: Number(e.target.value) })}
                  />
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={profile.wantNearGrandparents}
                    onChange={(e) => patch({ wantNearGrandparents: e.target.checked })}
                  />
                  Voglio stare vicino ai nonni / parenti
                </label>
                {profile.wantNearGrandparents ? (
                  <input
                    className="w-full border border-line bg-chalk px-3 py-2 text-sm"
                    placeholder="Zona nonni"
                    value={profile.grandparentsArea}
                    onChange={(e) => patch({ grandparentsArea: e.target.value })}
                  />
                ) : null}
              </>
            ) : null}
            <datalist id="work-places">
              {WORK_SUGGESTIONS.map((w) => (
                <option key={w} value={w} />
              ))}
            </datalist>
          </div>

          <div className="flex justify-between gap-3">
            <button type="button" onClick={() => setStep("priorita")} className="text-sm text-moss">
              Indietro
            </button>
            <button
              type="button"
              onClick={finish}
              className="bg-leaf px-6 py-3 text-sm font-semibold text-chalk shadow-lift"
            >
              Trova la casa — subito
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
