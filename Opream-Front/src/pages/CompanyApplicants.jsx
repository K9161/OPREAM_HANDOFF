import { useState } from "react";
import { Check, Download, Search } from "lucide-react";
import { useI18n } from "../useI18n";
import { APPLICANTS } from "../data/companyData";
import { downloadText } from "../data/validation";

const text = {
  en: { eyebrow: "Enterprise Portal / Talent Acquisition / Applicant Board", title: "Applicant Board & Pipeline", subtitle: "Track accredited candidates across recruitment stages from intake to final placement.", export: "Export Pipeline CSV", import: "Import Evaluation Rubric", search: "Search candidate name or student ID...", track: "All Academic Tracks", gpa: "All GPA Tiers", selectAll: "Select All (0/24)", advance: "Advance Stage", reject: "Reject", reset: "Reset", stages: [["New", 6], ["Shortlisted", 5], ["Interviewing", 4], ["Accepted", 3], ["Rejected", 6]], view: "View" },
  ar: { eyebrow: "بوابة المؤسسة / اكتساب المواهب / لوحة المتقدمين", title: "لوحة المتقدمين ومسار القبول", subtitle: "تابع المتقدمين المعتمدين عبر مراحل التوظيف من الاستلام حتى التعيين النهائي.", export: "تصدير مسار CSV", import: "استيراد معيار التقييم", search: "ابحث باسم المتقدم أو الرقم الجامعي...", track: "كل المسارات الأكاديمية", gpa: "كل مستويات المعدل", selectAll: "تحديد الكل (0/24)", advance: "تقدير المرحلة", reject: "رفض", reset: "إعادة", stages: [["جدد", 6], ["قائمة قصيرة", 5], ["مقابلات", 4], ["مقبولون", 3], ["مرفوضون", 6]], view: "عرض" },
};

export default function CompanyApplicants() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState([]);
  const [rows, setRows] = useState(APPLICANTS);
  const [toast, setToast] = useState("");

  const visible = rows.filter((a) => !query || `${a.name} ${a.id}`.toLowerCase().includes(query.toLowerCase()));
  const toggle = (id) => setSelected((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportCsv() {
    const lines = visible.map((a) => [a.name, a.id, a.uni, a.tags.join("|"), a.date, a.stage].join(","));
    downloadText("applicant-pipeline.csv", ["name,id,university,tags,date,stage", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير مسار المتقدمين" : "Pipeline exported");
  }
  function bulkStage(stage) {
    if (selected.length === 0) { notify(language === "ar" ? "اختر متقدمين أولًا" : "Select applicants first"); return; }
    setRows((p) => p.map((a) => (selected.includes(a.id) ? { ...a, stage } : a)));
    notify(`${selected.length} → ${stage}`);
    setSelected([]);
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title} <span className="ms-2 rounded bg-blue-100 px-2 py-0.5 text-[9px] font-semibold text-blue-700">AY 2024-2025</span></h1><p className="mt-2 max-w-xl text-sm text-slate-500">{t.subtitle}</p></div>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={exportCsv} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => notify(language === "ar" ? "تم فتح مستورد معايير التقييم" : "Rubric import opened")} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Check size={14} />{t.import}</button></div>
      </div>
      <div className="m-kpis grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[["Active In-Pipe", "24", "+18% vs prev"], ["Avg. Cohort GPA", "3.71", "Scale 4.00"], ["Screening Pass Rate", "68%", "Institutional standard"], ["Target Placement", "12 / 16", "75% capacity"], ["Accredited Uni", "4", "KSU, KFUPM, PNU, Imam"]].map(([label, value, sub]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[9px] font-semibold uppercase text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-[9px] text-teal-700">{sub}</p></div>)}
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"><label className="flex min-w-[240px] flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label><select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.track}</option></select>
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2"><input type="checkbox" onChange={(e) => setSelected(e.target.checked ? APPLICANTS.map((a) => a.id) : [])} className="accent-blue-700" /><span className="text-[10px] text-slate-600">{t.selectAll}</span></div>
        <button type="button" onClick={() => bulkStage("Shortlisted")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-500 hover:bg-blue-50">→ {t.advance}</button><button type="button" onClick={() => bulkStage("Rejected")} className="rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-500 hover:bg-rose-50">{t.reject}</button><button type="button" onClick={() => { setQuery(""); setSelected([]); }} className="text-slate-400">↻ {t.reset}</button>
      </div>
      <div className="grid gap-3 md:grid-cols-3 lg:grid-cols-5">
        {t.stages.map(([label, count]) => {
          const stageKey = typeof label === "string" && label.startsWith("New") ? "New" : APPLICANTS.find((a) => a.stage === label)?.stage || label;
          const items = visible.filter((a) => a.stage === stageKey);
          return <div key={label} className="rounded-xl bg-slate-100/70 p-2"><div className="flex justify-between px-1 py-2"><p className="flex items-center gap-1.5 text-[10px] font-bold text-slate-800">● {label} <span className="rounded-full bg-white px-1.5 text-[9px] text-slate-600">{count}</span></p></div>
            <div className="space-y-2">{items.map((a) => <div key={a.id} className="rounded-lg border border-slate-200 bg-white p-2.5 shadow-sm"><div className="flex items-center gap-2"><input type="checkbox" checked={selected.includes(a.id)} onChange={() => toggle(a.id)} className="accent-blue-700" /><span className="text-[11px] font-semibold text-slate-900">{a.name}</span></div><p className="ms-6 text-[9px] text-slate-500">{a.id} • {a.uni}</p><div className="ms-6 mt-2 flex flex-wrap gap-1">{a.tags.map((tag) => <span key={tag} className="rounded bg-blue-50 px-1.5 py-0.5 text-[8px] text-blue-700">{tag}</span>)}</div><div className="mt-2 flex justify-between border-t border-slate-100 pt-1.5 text-[8px] text-slate-400"><span>📅 {a.date}</span><button type="button" onClick={() => notify(`${t.view}: ${a.name} — ${a.id}`)} className="font-semibold text-blue-700 hover:underline">{t.view}</button></div></div>)}</div>
          </div>;
        })}
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
