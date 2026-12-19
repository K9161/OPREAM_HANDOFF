import { useState } from "react";
import { Award, Check, Download, FileText, Printer, Share2, ShieldCheck, Star } from "lucide-react";
import { useI18n } from "../useI18n";
import { RESULTS } from "../data/trainingData";
import { downloadText } from "../data/validation";

const text = {
  en: {
    eyebrow: "Academic registry official record • Accreditation cycle: Fall 2024",
    title: "My Results & Academic Transcript",
    subtitle: "Official performance assessment rollup, multi-criteria grade breakdown, and cryptographically verified certificate issuance.",
    print: "Print Statement", share: "Share Transcript", disposition: "Academic Disposition",
    gradePoint: "A+", pass: "PASS", download: "Download Certificate",
    policy: "Certificate issuance policy: Validated exclusively upon passing cumulative score ≥ 60.0% and meeting attendance threshold ≥ 75.0%.",
    simulate: "Simulate failed state preview:", toggle: "Toggle Simulation",
    rubric: "Evaluation Rubric", composite: "Composite Grade Index", max: "100.0 Maximum",
    percentile: "Cohort Percentile Rank", top: "Top 4% in Department of Computer Engineering (COE) class of 2024.",
    signoffs: "Institutional & Mentor Sign-off Endorsements",
    signoffsSub: "Legally binding dual-key digital signatures recorded under CCIS Registrar Protocol §8.2.",
    sealed: "Cryptographically Sealed", approved: "Approved", ratified: "Ratified",
    timestamp: "Timestamp", signature: "Signature key", verification: "Rollup • Ledger Hash",
    failed: "FAIL — At Risk", failedNote: "Simulation: cumulative score below the pass threshold.",
  },
  ar: {
    eyebrow: "سجل أكاديمي رسمي • دورة الاعتماد: خريف 2024",
    title: "نتائحي والسجل الأكاديمي",
    subtitle: "ملخص تقييم الأداء الرسمي وتفصيل الدرجات متعدد المعايير وإصدار شهادة موثّقة تشفيريًا.",
    print: "طباعة البيان", share: "مشاركة السجل", disposition: "التقدير الأكاديمي",
    gradePoint: "A+", pass: "نجاح", download: "تحميل الشهادة",
    policy: "سياسة إصدار الشهادة: تُعتمد فقط بعد اجتياز الدرجة التراكمية ≥ 60.0% وتحقيق حد الحضور ≥ 75.0%.",
    simulate: "معاينة حالة الرسوب:", toggle: "تبديل المحاكاة",
    rubric: "معيار التقييم", composite: "مؤشر الدرجة المركّب", max: "من 100.0",
    percentile: "ترتيب الدفعة المئوي", top: "أعلى 4% في قسم هندسة الحاسبات (COE) دفعة 2024.",
    signoffs: "اعتمادات التوقيع المؤسسي والمشرف",
    signoffsSub: "توقيعات رقمية ثنائية المفتاح ملزمة قانونًا وفق بروتوكول سجل كلية الحاسبات §8.2.",
    sealed: "مختوم تشفيريًا", approved: "موافق", ratified: "مصادق عليه",
    timestamp: "الطابع الزمني", signature: "مفتاح التوقيع", verification: "الملخص • تجزئة السجل",
    failed: "رسوب — عرضة للخطر", failedNote: "محاكاة: الدرجة التراكمية أقل من حد النجاح.",
  },
};

function Panel({ title, children, className = "" }) {
  return <section className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}><h2 className="text-sm font-bold text-slate-900">{title}</h2>{children}</section>;
}

export default function MyResults() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [failed, setFailed] = useState(false);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  async function shareTranscript() {
    try { await navigator.clipboard.writeText(window.location.href); notify(language === "ar" ? "تم نسخ رابط السجل" : "Transcript link copied"); }
    catch { notify(window.location.href); }
  }
  function downloadCertificate() {
    downloadText("certificate-OPR-2024-CS-8891.txt", [
      "COUNCIL FOR HIGHER ACADEMIC ACCREDITATION", "",
      `Certificate: ${RESULTS.number}`, `Candidate: ${RESULTS.name}`,
      `Track: ${RESULTS.track}`, `Status: ${failed ? "FAIL" : RESULTS.verdict}`,
      `Score: ${failed ? "54.0" : RESULTS.score}/100`, `Issued: ${RESULTS.issued}`, "",
      `Hash: ${RESULTS.hash}`,
    ].join("\n"));
    notify(language === "ar" ? "تم تحميل الشهادة" : "Certificate downloaded");
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold leading-tight text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
      </div>
      <div className="flex justify-end gap-2">
        <button type="button" onClick={() => window.print()} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Printer size={14} />{t.print}</button>
        <button type="button" onClick={shareTranscript} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Share2 size={14} />{t.share}</button>
      </div>

      <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white"><Award size={22} /></span>
            <div>
              <p className="text-[10px] font-semibold text-blue-700">Course Code: {RESULTS.code} • Cohort: {RESULTS.cohort}</p>
              <h2 className="mt-1 text-sm font-bold text-slate-900">{RESULTS.university}</h2>
              <p className="mt-1 text-[10px] text-slate-500">Practical Internship Program Assessment • {t.verification}: {RESULTS.hash}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className={`rounded-xl px-5 py-3 text-center ${failed ? "bg-rose-100" : "bg-white"}`}>
              <p className="text-[10px] font-semibold uppercase text-slate-500">{t.disposition}</p>
              <p className={`mt-1 text-lg font-bold ${failed ? "text-rose-700" : "text-teal-700"}`}>{failed ? t.failed : `${t.pass} ${RESULTS.distinction}`}</p>
              <p className="mt-1 text-[11px] font-semibold text-slate-700">Score: {failed ? "54.0" : RESULTS.score} / 100 • Grade Point: {failed ? "2.0" : RESULTS.gradePoint}</p>
            </div>
            <button type="button" disabled={failed} onClick={downloadCertificate} className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"><Download size={14} />{t.download}</button>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-teal-200 pt-3">
          <p className="flex items-center gap-2 text-[10px] text-slate-600"><ShieldCheck size={13} className="text-teal-700" />{t.policy}</p>
          <label className="flex items-center gap-2 text-[10px] text-slate-600">{t.simulate}<button type="button" onClick={() => setFailed(!failed)} className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50">{t.toggle}</button></label>
        </div>
        {failed && <p className="mt-2 text-[10px] font-semibold text-rose-700">{t.failedNote}</p>}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel title={t.rubric}>
          <h3 className="mt-4 text-sm font-bold text-slate-800">{t.composite}</h3>
          <div className="relative mx-auto mt-4 h-40 w-40 rounded-full" style={{ background: `conic-gradient(#1d4ed8 ${failed ? 54 : RESULTS.score}%, #0f8b83 ${failed ? 54 : RESULTS.score}% 94%, #e2e8f0 94% 100%)` }}>
            <div className="absolute inset-[16%] flex flex-col items-center justify-center rounded-full bg-white"><span className="text-2xl font-bold text-slate-900">{failed ? "54.0" : RESULTS.score}</span><span className="text-[9px] text-slate-500">/ {t.max}</span></div>
          </div>
          <div className="mt-4 space-y-2">{RESULTS.rubric.map((item) => (
            <div key={item.label} className="flex items-center justify-between text-[11px]"><span className="flex items-center gap-2 text-slate-600"><span className="h-2 w-2 rounded-full bg-blue-700" />{item.label}</span><span className="font-bold text-slate-800">{item.value}%</span></div>
          ))}</div>
          <div className="mt-4 rounded-lg bg-blue-50 p-3"><p className="flex items-center gap-1.5 text-[10px] font-bold text-blue-800"><Star size={12} />{t.percentile}</p><p className="mt-1 text-[10px] text-slate-600">{t.top}</p></div>
        </Panel>

        <div className="space-y-4 lg:col-span-2">
          {RESULTS.components.map((component) => (
            <Panel key={component.title} title={component.title}>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{component.weight}</span>
                <span className="text-lg font-bold text-slate-900">{failed ? (Number(component.score) - 5).toFixed(1) : component.score} <span className="text-xs text-slate-500">/ {component.max}</span></span>
              </div>
              <p className="mt-1 text-right text-[10px] font-semibold text-teal-700">{component.normalized}% normalized score</p>
              <p className="mt-2 text-[11px] leading-5 text-slate-500">{component.desc}</p>
              <div className="mt-3 h-2 rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-700" style={{ width: `${component.normalized}%` }} /></div>
              {component.parts && <div className="mt-3 grid gap-2 sm:grid-cols-3">{component.parts.map(([label, score, note]) => (
                <div key={label} className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-semibold text-slate-600">{label}</p><p className="mt-1 text-sm font-bold text-slate-900">{score}</p><p className="mt-1 text-[9px] text-teal-700">{note}</p></div>
              ))}</div>}
              {component.tasks && <div className="mt-3 flex flex-wrap gap-1.5">{component.tasks.map((score, i) => <span key={i} className="rounded bg-blue-50 px-2 py-1 text-[9px] font-semibold text-blue-700">Task 0{i + 1}: {score}%</span>)}</div>}
              {component.logs && <div className="mt-3 flex flex-wrap gap-2 text-[10px]"><span className="rounded bg-slate-50 px-3 py-1.5 text-slate-700">📄 {component.logs}</span><span className="rounded bg-slate-50 px-3 py-1.5 text-slate-700">✓ {component.attendance}</span></div>}
            </Panel>
          ))}
        </div>
      </div>

      <Panel title={t.signoffs}>
        <p className="mt-1 text-[10px] text-slate-500">{t.signoffsSub}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {RESULTS.signoffs.map((person) => (
            <div key={person.name} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-teal-700 text-xs font-bold text-white">{person.initials}</span><div className="min-w-0 flex-1"><p className="text-xs font-bold text-slate-900">{person.name}</p><p className="text-[10px] text-slate-500">{person.role}</p><p className="text-[10px] text-slate-500">{person.company}</p></div><span className={`rounded-full px-2 py-1 text-[9px] font-semibold ${person.status === "Ratified" ? "bg-blue-50 text-blue-700" : "bg-teal-100 text-teal-700"}`}>{person.status === "Ratified" ? t.ratified : t.approved}</span></div>
              <p className="mt-3 text-[9px] text-slate-500">{t.timestamp}: {person.stamp}<br />{t.signature}: {person.key}</p>
              <p className="mt-2 text-[11px] italic leading-5 text-slate-600">“{person.note}”</p>
            </div>
          ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[10px] font-semibold text-teal-700"><ShieldCheck size={12} />{t.sealed} <FileText size={12} className="ms-2 text-slate-400" /><Check size={12} className="text-teal-600" /></p>
      </Panel>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
