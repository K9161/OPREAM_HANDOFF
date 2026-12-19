import { useState } from "react";
import { Check, Download, Search } from "lucide-react";
import { useI18n } from "../useI18n";
import { DAILY_REPORTS } from "../data/companyData";
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";

const text = {
  en: { eyebrow: "Curricular oversight / Cohort Fall 2024", title: "Student Daily Reports & Logbook Review", subtitle: "Review daily logs submitted by assigned interns across engineering cohorts. Validate learning outcomes, verify deliverables, and certify work hours.", export: "Export Audit CSV", batch: "Batch Verify (3)", total: "Total submissions", pending: "Pending Review", priority: "4 require priority sign-off", approved: "Approved Today", target: "Target on-track (92%)", returned: "Returned for Revisions", studentUpdates: "Pending student updates", all: "All Logs (48)", pendingTab: "Pending Review (7)", approvedTab: "Approved (39)", cohort: "Cohort: Fall 2024-2025", track: "Track: All Specializations", search: "Search student or ID...", student: "Student Intern", trackCol: "Track / Module", date: "Report Date", submission: "Submission Time", status: "Status", actions: "Actions", review: "Review", audit: "Audit", showing: "Displaying 1–5 of 48 total student submissions" },
  ar: { eyebrow: "الإشراف المنهجي / دفعة خريف 2024", title: "التقارير اليومية ومراجعة الدفاتر", subtitle: "راجع السجلات اليومية التي يرسلها المتدربون عبر الدفعات الهندسية. تحقق من مخرجات التعلم وال	regulations والساعات المعتمدة.", export: "تصدير تدقيق CSV", batch: "تحقق جماعي (3)", total: "إجمالي التسليمات", pending: "بانتظار المراجعة", priority: "4 تتطلب توقيعًا ذا أولوية", approved: "موافقة اليوم", target: "المستهدف في المسار (92%)", returned: "مُعادة للتعديل", studentUpdates: "تحديثات طلابية معلقة", all: "كل السجلات (48)", pendingTab: "بانتظار المراجعة (7)", approvedTab: "موافق عليها (39)", cohort: "الدفعة: خريف 2024-2025", track: "المسار: كل التخصصات", search: "ابحث بالطالب أو الرقم...", student: "المتدرب", trackCol: "المسار / الوحدة", date: "تاريخ التقرير", submission: "وقت التسليم", status: "الحالة", actions: "الإجراءات", review: "مراجعة", audit: "تدقيق", showing: "عرض 1–5 من 48 تسليمًا طلابيًا" },
};

export default function MentorReports() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [tab, setTab] = useState(t.pendingTab);
  const [rows, setRows] = useState(DAILY_REPORTS);
  const [query, setQuery] = useState("");
  const [detail, setDetail] = useState(null);
  const [toast, setToast] = useState("");

  const visible = rows.filter((r) => !query || `${r.name} ${r.id}`.toLowerCase().includes(query.toLowerCase()));

  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function approve(id) { setRows((p) => p.map((r) => (r.id === id ? { ...r, status: "Approved" } : r))); setDetail(null); notify(language === "ar" ? "تمت الموافقة على التقرير" : "Report approved"); }
  function returnReport(id) { setRows((p) => p.map((r) => (r.id === id ? { ...r, status: "Returned" } : r))); setDetail(null); notify(language === "ar" ? "أُعيد التقرير للتعديل" : "Report returned for revision"); }
  function exportAudit() {
    const lines = rows.map((r) => [r.name, r.id, r.track, r.date, r.sub, r.timing, r.status].join(","));
    downloadText("daily-reports-audit.csv", ["student,id,track,date,submitted,timing,status", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير سجل التقارير" : "Audit CSV exported");
  }
  function openReport(row, auditOnly = false) {
    setDetail({ row, auditOnly });
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{t.subtitle}</p></div><div className="flex gap-2"><button type="button" onClick={exportAudit} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => setRows((p) => p.map((r) => (r.status === "Pending Review" ? { ...r, status: "Approved" } : r)))} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white"><Check size={14} />{t.batch}</button></div></div>
      <div className="m-kpis grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[9px] font-semibold uppercase text-slate-500">{t.total}</p><span className="text-blue-700">▤</span></div><p className="mt-2 text-2xl font-bold text-slate-900">48</p><p className="text-[9px] text-teal-700">↑ 8.4% vs last week</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[9px] font-semibold uppercase text-slate-500">{t.pending}</p><p className="mt-2 text-2xl font-bold text-slate-900">7</p><p className="text-[9px] text-rose-600">● {t.priority}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><p className="text-[9px] font-semibold uppercase text-slate-500">{t.approved}</p><p className="mt-2 text-2xl font-bold text-teal-700">12</p><p className="text-[9px] text-teal-700">✓ {t.target}</p></div>
        <div className="rounded-xl border border-rose-100 bg-rose-50/60 p-4"><p className="text-[9px] font-semibold uppercase text-slate-500">{t.returned}</p><p className="mt-2 text-2xl font-bold text-rose-700">2</p><p className="text-[9px] text-rose-600">{t.studentUpdates}</p></div>
      </div>
      <div className="m-tabs flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">{[[t.all, t.all], [t.pendingTab, t.pendingTab], [t.approvedTab, t.approvedTab]].map(([label, key]) => <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-lg px-3 py-2 text-[10px] font-semibold ${tab === key ? "bg-blue-700 text-white" : "bg-slate-50 text-slate-600"}`}>{label}</button>)}<select className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-700"><option>{t.cohort}</option></select><select className="rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-700"><option>{t.track}</option></select><label className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={13} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-40 bg-transparent text-xs text-slate-700 outline-none" /></label></div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[900px] text-start text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{[t.student, t.trackCol, t.date, t.submission, t.status, t.actions].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{visible.map((r) => <tr key={r.name} className="border-t border-slate-100"><td className="px-4 py-4"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{r.initials}</span><span><span className="block font-semibold text-slate-900">{r.name}</span><span className="block text-[9px] text-slate-500">{r.id} • {r.uni}</span></span></div></td><td className="px-4 py-4"><span className="flex items-center gap-1.5 text-slate-700"><span className="h-2 w-2 rounded-full bg-blue-700" />{r.track}</span></td><td className="px-4 py-4"><span className="block font-semibold text-slate-800">{r.date}</span><span className="text-[9px] text-slate-500">Day #28 (Sprint 6)</span></td><td className="px-4 py-4"><span className={`rounded px-2 py-1 text-[9px] font-semibold ${r.timing === "ON-TIME" ? "bg-teal-50 text-teal-700" : "bg-rose-50 text-rose-700"}`}>{r.sub} {r.timing}</span></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[9px] font-semibold ${r.status === "Approved" ? "bg-teal-50 text-teal-700" : r.status === "Returned" ? "bg-rose-50 text-rose-700" : "bg-blue-50 text-blue-700"}`}>● {r.status}</span></td><td className="px-4 py-4"><div className="flex gap-1.5">{r.status === "Pending Review" && <button type="button" onClick={() => openReport(r)} className="rounded-lg bg-blue-700 px-3 py-1.5 text-[9px] font-semibold text-white hover:bg-blue-800">{t.review}</button>}{r.status !== "Pending Review" && <button type="button" onClick={() => openReport(r, true)} className="rounded border border-slate-200 px-3 py-1.5 text-[9px] font-semibold text-slate-600 hover:bg-slate-50">{t.audit}</button>}</div></td></tr>)}</tbody></table>
        <div className="flex justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{t.showing}</span><span>‹ 1 2 3 ›</span></div>
      </div>

      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}

      <DetailModal
        open={Boolean(detail)}
        title={detail?.row?.name || ""}
        onClose={() => setDetail(null)}
        footer={detail && !detail.auditOnly && detail.row.status === "Pending Review" ? (
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={() => returnReport(detail.row.name)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إعادة للتعديل" : "Return for revision"}</button>
            <button type="button" onClick={() => approve(detail.row.name)} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">{language === "ar" ? "موافقة" : "Approve"}</button>
          </div>
        ) : null}
      >
        {detail && <div className="grid gap-2 sm:grid-cols-2">{[["ID", detail.row.id], [t.trackCol, detail.row.track], [t.date, detail.row.date], [t.submission, `${detail.row.sub} (${detail.row.timing})`], [t.status, detail.row.status], [t.actions, detail.auditOnly ? (language === "ar" ? "سجل التدقيق متاح" : "Audit record available") : (language === "ar" ? "بانتظار قرار المشرف" : "Awaiting mentor decision")]].map(([label, value]) => <span key={label}><strong className="text-slate-800">{label}:</strong> {value}</span>)}</div>}
      </DetailModal>
    </section>
  );
}
