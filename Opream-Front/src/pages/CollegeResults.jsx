import { useState } from "react";
import { Award, Check, Download, Search, ShieldCheck, Star, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { RESULT_ROWS } from "../data/adminData";
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";

const text = {
  en: {
    eyebrow: "Academics / Evaluations & cohorts / Grade rollup", title: "Student Performance & Final Results",
    subtitle: "Official gradebook, multi-criteria assessment rollups, and institutional certificate issuance for Fall 2024-2025 cohort.",
    export: "Export Master CSV", batch: "Batch Issue Eligible (48)",
    enrolled: "Cohort enrolled", review: "Final Review Complete", passRate: "Overall pass rate", cleared: "cleared institutional threshold",
    deficiencies: "Academic deficiencies", below: "Below score or <75% attendance", gpa: "Average cohort GPA", vs: "vs Spring 2024",
    search: "Search", cohort: "Cohort: Fall 2024-2025", major: "Major: All Majors (CS, SE, IS, AI)", status: "Status: All Results (52)",
    ledger: "Cohort Grade Rollup Ledger", displayed: "Evaluated Candidates Displayed",
    passCriteria: "Pass Criteria: ≥60 Score AND ≥75% Attendance", fail: "Fail: Below threshold",
    student: "Student name & academic ID", company: "Hosting company", final: "Final score (/100)", attendance: "Attendance %", result: "Status", actions: "Administrative actions",
    breakdown: "View Breakdown", issue: "Issue Certificate", issued: "Certificate issued",
    showing: "Showing 1 to 5 of 52 candidates • Accreditation Standards V3.2 Verified",
    mandate: "Institutional Accreditation & Evaluation Mandate",
    mandateText: "Graduation transcripts require dual sign-off from both the appointed Corporate Mentor and the Department Academic Evaluator. To be eligible for the College of Computer and Information Sciences (CCIS) Practical Internship Program, the candidate must achieve a composite grade of ≥60.0% and an audited attendance rate of ≥75.0%. Candidates tagged with institutional deficiency require remedial digital signature.",
    dean: "Dean Academic Affairs Digital Signature: VALID", audited: "Last Audited: Today, 14:32 AST",
    queue: "Credential Batch Engine", queueStatus: "Active Sync", queueText: "48 certificates prepared for cryptographic minting with KSU CCIS credentials. 4 flagged files quarantined.",
    hub: "National Credential Hub", connected: "Connected",
  },
  ar: {
    eyebrow: "الأكاديميون / التقييمات والدفعات / ملخص الدرجات", title: "أداء الطلاب والنتائج النهائية",
    subtitle: "الدفتر الرسمي وملخصات التقييم متعددة المعايير وإصدار الشهادات المؤسسية لدفعة خريف 2024-2025.",
    export: "تصدير Master CSV", batch: "إصدار جماعي للمؤهلين (48)",
    enrolled: "الدفعة المسجلة", review: "اكتملت المراجعة النهائية", passRate: "نسبة النجاح الإجمالية", cleared: "اجتازوا الحد المؤسسي",
    deficiencies: "القصور الأكاديمي", below: "درجة أقل من 60 أو حضور <75%", gpa: "متوسط معدل الدفعة", vs: "مقارنة بربيع 2024",
    search: "بحث", cohort: "الدفعة: خريف 2024-2025", major: "التخصص: كل التخصصات", status: "الحالة: كل النتائج (52)",
    ledger: "سجل درجات الدفعة", displayed: "مرشح تم تقييمهم",
    passCriteria: "معيار النجاح: درجة ≥60 وحضور ≥75%", fail: "رسوب: أقل من الحد",
    student: "اسم الطالب والرقم الأكاديمي", company: "الشركة المضيفة", final: "الدرجة النهائية (/100)", attendance: "نسبة الحضور", result: "الحالة", actions: "الإجراءات الإدارية",
    breakdown: "عرض التفاصيل", issue: "إصدار الشهادة", issued: "تم إصدار الشهادة",
    showing: "عرض 1 إلى 5 من 52 مرشحًا • معايير الاعتماد V3.2 موثّقة",
    mandate: "تفويض الاعتماد والتقييم المؤسسي",
    mandateText: "تتطلب شهادات التخرج توقيعًا مزدوجًا من المشرف المؤسسي والمقيّم الأكاديمي بالقسم. ولتأهيل الطالب لبرنامج التدريب العملي بكلية الحاسبات، يجب تحقيق درجة مركّبة ≥60.0% ومعدل حضور موثّق ≥75.0%.",
    dean: "توقيع عميد الشؤون الأكاديمية الرقمي: صالح", audited: "آخر مراجعة: اليوم 14:32 بتوقيت الرياض",
    queue: "محرك الدفعات المؤهلية", queueStatus: "مزامنة نشطة", queueText: "48 شهادة جاهزة للتوقيع التشفيري ببيانات اعتماد الجامعة. 4 ملفات محجوزة للمراجعة.",
    hub: "المركز الوطني للشهادات", connected: "متصل",
  },
};

export default function CollegeResults() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [issued, setIssued] = useState([]);
  const [detail, setDetail] = useState(null);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportMaster() {
    const lines = rows.map((r) => [r.name, r.studentId, r.company, r.score, r.grade, r.attendance, r.status].join(","));
    downloadText("final-results-master.csv", ["name,studentId,company,score,grade,attendance,status", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير الدرجات" : "Master CSV exported");
  }

  const rows = RESULT_ROWS.filter((row) => !query || `${row.name} ${row.studentId} ${row.company}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex gap-2"><button type="button" onClick={exportMaster} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => setIssued(RESULT_ROWS.filter((r) => r.status === "Pass").map((r) => r.id))} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Award size={14} />{t.batch}</button></div>
      </div>

      <div className="m-kpis grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.enrolled}</p><p className="mt-2 text-2xl font-bold text-slate-900">52</p><p className="mt-1 text-[10px] text-teal-700">100% {t.review}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.passRate}</p><p className="mt-2 text-2xl font-bold text-teal-700">92.3%</p><p className="mt-1 text-[10px] text-slate-500">48 {t.cleared}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.deficiencies}</p><p className="mt-2 text-2xl font-bold text-rose-700">4</p><p className="mt-1 text-[10px] text-rose-600">{t.below}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.gpa}</p><p className="mt-2 text-2xl font-bold text-blue-700">87.8 <span className="text-xs text-slate-500">/100</span></p><p className="mt-1 text-[10px] text-teal-700">↑ 2.1% {t.vs}</p></div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-40 bg-transparent text-xs text-slate-700 outline-none" /></label>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.cohort}</option></select>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.major}</option></select>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.status}</option><option>Pass</option><option>Fail</option></select>
        <span className="ms-auto text-slate-400">↻</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/60 px-4 py-3 text-[10px]">
          <span className="font-bold text-slate-800">{t.ledger} <span className="ms-2 font-normal text-slate-500">{RESULT_ROWS.length} {t.displayed}</span></span>
          <span className="flex flex-wrap gap-3"><span className="text-teal-700">● {t.passCriteria}</span><span className="text-rose-700">● {t.fail}</span></span>
        </div>
        <table className="w-full min-w-[950px] text-start text-xs">
          <thead className="bg-slate-50 text-slate-500"><tr>{[t.student, t.company, t.final, t.attendance, t.result, t.actions].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700">{row.initials}</span><span><span className="block font-semibold text-slate-900">{row.name}</span><span className="block text-[10px] text-slate-500">{row.studentId} • <span className="text-blue-700">{row.major}</span></span></span></div></td>
                <td className="px-4 py-4"><span className="block font-semibold text-slate-800">{row.company}</span><span className="block text-[10px] text-slate-500">{row.unit}</span></td>
                <td className="px-4 py-4"><span className={`text-base font-bold ${row.status === "Pass" ? "text-slate-900" : "text-rose-700"}`}>{row.score}</span><span className="block text-[10px] font-semibold text-blue-700">{row.grade}</span></td>
                <td className="px-4 py-4"><span className={`text-xs font-bold ${row.status === "Pass" ? "text-teal-700" : "text-rose-700"}`}>{row.attendance}%</span><div className="mt-1 h-1.5 w-24 rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${row.attendance}%`, backgroundColor: row.status === "Pass" ? "#0f8b83" : "#e11d48" }} /></div><span className="mt-1 block text-[9px] text-slate-500">{row.days || t.below}</span></td>
                <td className="px-4 py-4"><span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold ${row.status === "Pass" ? "bg-teal-50 text-teal-700" : "bg-rose-50 text-rose-700"}`}>{row.status === "Pass" ? <Check size={11} /> : <X size={11} />}{row.status}</span></td>
                <td className="px-4 py-4"><div className="flex gap-1.5"><button type="button" onClick={() => setDetail(row)} className="rounded border border-slate-200 px-3 py-1.5 text-[10px] font-semibold text-slate-600">{t.breakdown}</button><button type="button" disabled={row.status !== "Pass" || issued.includes(row.id)} onClick={() => setIssued([...issued, row.id])} className="flex items-center gap-1 rounded-lg bg-blue-700 px-3 py-1.5 text-[10px] font-semibold text-white disabled:opacity-40"><Award size={11} />{issued.includes(row.id) ? t.issued : t.issue}</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{t.showing}</span><span className="flex gap-1"><button type="button" onClick={() => notify(language === "ar" ? "الصفحة الأولى بالفعل" : "Already on first page")} className="rounded px-2 py-1">‹</button><button type="button" className="rounded bg-blue-700 px-2 py-1 font-bold text-white">1</button><button type="button" onClick={() => notify(language === "ar" ? "لا توجد صفحات إضافية في العرض التجريبي" : "No more demo pages")} className="rounded px-2 py-1">2</button><button type="button" onClick={() => notify(language === "ar" ? "لا توجد صفحات إضافية في العرض التجريبي" : "No more demo pages")} className="rounded px-2 py-1">3</button><button type="button" onClick={() => notify(language === "ar" ? "لا توجد صفحة تالية" : "No next page")} className="rounded px-2 py-1">›</button></span></div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-5"><h2 className="flex items-center gap-2 text-sm font-bold text-blue-800"><ShieldCheck size={15} />{t.mandate}</h2><p className="mt-2 text-[11px] leading-6 text-slate-600">{t.mandateText}</p><p className="mt-3 text-[10px] font-semibold text-teal-700">✓ {t.dean}</p><p className="mt-1 text-[10px] text-slate-500">{t.audited}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><h2 className="text-sm font-bold text-slate-900">{t.queue}</h2><span className="rounded-full bg-teal-100 px-3 py-1 text-[10px] font-semibold text-teal-700">● {t.queueStatus}</span></div><p className="mt-2 text-[11px] text-slate-600">{t.queueText}</p><p className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-teal-700"><Star size={12} />{t.hub} <span className="ms-auto text-teal-700">{t.connected}</span></p></div>
      </div>

      <DetailModal open={Boolean(detail)} title={detail?.name || ""} onClose={() => setDetail(null)}>
        {detail && <div className="grid gap-2 sm:grid-cols-2">{[["Final score", `${detail.score} / 100`], ["Grade", detail.grade], ["Attendance", `${detail.attendance}%`], ["Host", detail.company], ["Academic ID", detail.studentId], ["Major", detail.major]].map(([label, value]) => <span key={label}><strong className="text-slate-800">{label}:</strong> {value}</span>)}</div>}
      </DetailModal>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
