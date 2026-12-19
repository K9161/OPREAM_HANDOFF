import { useState } from "react";
import { useI18n } from "../useI18n";
import { loadState, saveState } from "../data/localStore";

export default function TrainingSeasons() {
  const { t } = useI18n();
  const [state, setState] = useState(() => loadState());
  const [name, setName] = useState("");

  function createSeason(event) {
    event.preventDefault();
    if (!name.trim()) return;
    const next = {
      ...state,
      seasons: [
        ...state.seasons,
        {
          id: Math.max(0, ...state.seasons.map((item) => Number(item.id) || 0)) + 1,
          name: name.trim(),
          status: "draft",
          startDate: "—",
          endDate: "—",
          applications: 0,
        },
      ],
    };
    saveState(next);
    setState(next);
    setName("");
  }

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <h1 className="text-xl font-bold text-slate-900">Training Seasons</h1>
      <form onSubmit={createSeason} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="min-w-0 flex-1 basis-full text-xs sm:min-w-[220px] sm:basis-auto font-semibold text-slate-700">
          Season name
          <input value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-blue-500" placeholder="e.g. Spring 2027" />
        </label>
        <button type="submit" disabled={!name.trim()} className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 sm:w-auto">{t("saveChanges")}</button>
      </form>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(state.seasons || []).map((season) => (
          <article key={season.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-slate-900">{season.name}</h2>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold text-blue-700">{season.status}</span>
            </div>
            <p className="mt-3 text-xs text-slate-500">{season.startDate} → {season.endDate}</p>
            <p className="mt-2 text-xs font-semibold text-slate-700">{season.applications} applications</p>
          </article>
        ))}
      </div>
    </section>
  );
}
