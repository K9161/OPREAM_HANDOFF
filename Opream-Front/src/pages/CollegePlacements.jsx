import { useState } from "react";
import { Building2, Check, Download, Eye, Search, ShieldCheck, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { PLACEMENTS } from "../data/adminData";
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";

const text = {
  en: {
    eyebrow: "College approvals / Placements", title: "Student Placement Approvals",
    subtitle: "Verify official institutional placement matches, validate mentor assignments, and execute transfers.",
    awaiting: "Awaiting verification", newToday: "6 new today", transfers: "Transfer petitions", critical: "3 critical SLA (<24h)",
    capacity: "Host partner capacity", active: "42 Active Enterprises", cohort: "Matched cohort size", completion: "94.2% completion rate",
    export: "Export Manifest", bulk: "Bulk Quick-Sign (14)",
    search: "Filter by student name, academic ID, or company...", track: "All Specialization Tracks", status: "Pending College Approval (18)",
    student: "Student & ID", host: "Host organization", trackCol: "Curriculum track", mentor: "Institutional mentor", statusCol: "Status", actions: "Placement actions",
    transfer: "Transfer", approve: "Approve", reject: "Reject", inspect: "Inspect Docket", reassign: "Re-Assign Track",
    transferRequested: "Transfer Requested", pendingApproval: "Pending College Approval", approved: "Approved", rejected: "Rejected (Prereq Mismatch)",
    showing: "Displaying 1–5 of 31 pending approvals", previous: "Previous", next: "Next", page: "Page 1 of 7",
  },
  ar: {
    eyebrow: "موافقات الكلية / التعيينات", title: "اعتماد تعيينات الطلاب",
    subtitle: "تحقق من مطابقة التعيينات المؤسسية الرسمية وصحة إسناد المشرفين ونفّذ عمليات النقل.",
    awaiting: "بانتظار التحقق", newToday: "6 جديدة اليوم", transfers: "طلبات النقل", critical: "3 حرجة (أقل من 24 ساعة)",
    capacity: "سعة الشركاء المضيفين", active: "42 مؤسسة نشطة", cohort: "حجم الدفعة المطابقة", completion: "94.2% نسبة الاكتمال",
    export: "تصدير الكشف", bulk: "توقيع سريع جماعي (14)",
    search: "تصفية بالاسم أو الرقم الأكاديمي أو الشركة...", track: "كل المسارات التخصصية", status: "بانتظار موافقة الكلية (18)",
    student: "الطالب والرقم", host: "الجهة المضيفة", trackCol: "المسار المنهجي", mentor: "المشرف المؤسسي", statusCol: "الحالة", actions: "إجراءات التعيين",
    transfer: "نقل", approve: "اعتماد", reject: "رفض", inspect: "فحص الملف", reassign: "إعادة إسناد المسار",
    transferRequested: "طلب نقل", pendingApproval: "بانتظار موافقة الكلية", approved: "معتمد", rejected: "مرفوض (عدم استيفاء المتطلب)",
    showing: "عرض 1–5 من 31 تعيينًا بانتظار الاعتماد", previous: "السابق", next: "التالي", page: "الصفحة 1 من 7",
  },
};

function StatusBadge({ status, t }) {
  const map = {
    "Transfer Requested": [t.transferRequested, "bg-orange-50 text-orange-700"],
    "Pending College Approval": [t.pendingApproval, "bg-blue-50 text-blue-700"],
    "Approved": [t.approved, "bg-teal-50 text-teal-700"],
    "Rejected (Prereq Mismatch)": [t.rejected, "bg-rose-50 text-rose-700"],
  };
  const [label, tone] = map[status] || [status, "bg-slate-100 text-slate-600"];
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[9px] font-semibold ${tone}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label}</span>;
}

export default function CollegePlacements() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [rows, setRows] = useState(PLACEMENTS);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState("");
  const [detail, setDetail] = useState(null);
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function exportManifest() {
    const lines = rows.map((r) => [r.name, r.studentId, r.company, r.track, r.mentor, r.status].join(","));
    downloadText("placement-manifest.csv", ["name,studentId,company,track,mentor,status", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير كشف التعيينات" : "Manifest exported");
  }

  const visible = rows.filter((row) => !query || `${row.name} ${row.studentId} ${row.company}`.toLowerCase().includes(query.toLowerCase()));

  function setStatus(id, status) {
    setRows((previous) => previous.map((row) => (row.id === id ? { ...row, status } : row)));
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="m-kpis grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.awaiting}</p><ShieldCheck size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-slate-900">24</p><p className="mt-1 text-[10px] text-teal-700">↑ {t.newToday}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.transfers}</p><span className="text-rose-600">⇄</span></div><p className="mt-2 text-2xl font-bold text-slate-900">7</p><p className="mt-1 text-[10px] text-rose-600">{t.critical}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.capacity}</p><Building2 size={14} className="text-blue-700" /></div><p className="mt-2 text-2xl font-bold text-blue-700">89.4<span className="text-xs">%</span></p><p className="mt-1 text-[10px] text-slate-500">{t.active}</p></div>
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><p className="text-[10px] font-semibold uppercase text-slate-500">{t.cohort}</p><Check size={14} className="text-teal-600" /></div><p className="mt-2 text-2xl font-bold text-slate-900">418</p><p className="mt-1 text-[10px] text-teal-700">{t.completion}</p></div>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-xl font-bold text-slate-900">{t.title}</h1><p className="mt-1 text-sm text-slate-500">{t.subtitle}</p></div>
        <div className="flex gap-2"><button type="button" onClick={exportManifest} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => setRows((previous) => previous.map((row) => (row.status === "Pending College Approval" ? { ...row, status: "Approved" } : row)))} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800">⏩ {t.bulk}</button></div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <label className="flex min-w-[260px] flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.track}</option><option>Data & Backend</option><option>Cloud Infrastructure</option></select>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.status}</option><option>Transfer Requested</option><option>Approved</option></select>
        <span className="rounded-lg bg-slate-50 p-2 text-slate-500">⚙</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1000px] text-start text-xs">
          <thead className="bg-slate-50 text-slate-500"><tr>{[t.student, t.host, t.trackCol, t.mentor, t.statusCol, t.actions].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-[10px] font-bold text-blue-700">{row.initials}</span><span><span className="block font-semibold text-slate-900">{row.name}</span><span className="block text-[10px] text-slate-500">{row.studentId} • GPA {row.gpa}</span></span></div></td>
                <td className="px-4 py-4"><span className="flex items-center gap-2 font-semibold text-slate-800"><Building2 size={13} className="text-blue-700" />{row.company}</span><span className="mt-1 block text-[10px] text-slate-500">{row.unit}</span></td>
                <td className="px-4 py-4"><span className="rounded bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">{row.track}</span></td>
                <td className="px-4 py-4"><span className="block text-xs font-semibold text-slate-800">{row.mentor}</span><span className="block text-[10px] text-slate-500">{row.mentorRole}</span></td>
                <td className="px-4 py-4"><StatusBadge status={row.status} t={t} /></td>
                <td className="px-4 py-4"><div className="flex flex-wrap gap-1.5">
                  {row.status === "Approved" ? <button type="button" onClick={() => setDetail(row)} className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"><Eye size={11} />{t.inspect}</button> : row.status === "Rejected (Prereq Mismatch)" ? <button type="button" onClick={() => { setStatus(row.id, "Pending College Approval"); notify(language === "ar" ? `تمت إعادة إسناد ${row.name}` : `${row.name} reassigned`); }} className="flex items-center gap-1 rounded bg-blue-50 px-2.5 py-1.5 text-[10px] font-semibold text-blue-700 hover:bg-blue-100">⇄ {t.reassign}</button> : <>
                    <button type="button" onClick={() => setStatus(row.id, "Transfer Requested")} className="flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1.5 text-[10px] font-semibold text-slate-600">⇄ {t.transfer}</button>
                    <button type="button" onClick={() => setStatus(row.id, "Approved")} className="flex items-center gap-1 rounded bg-teal-700 px-2.5 py-1.5 text-[10px] font-semibold text-white"><Check size={11} />{t.approve}</button>
                    <button type="button" onClick={() => setStatus(row.id, "Rejected (Prereq Mismatch)")} className="flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[10px] font-semibold text-rose-700"><X size={11} />{t.reject}</button>
                  </>}
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{t.showing}</span><span className="flex gap-1"><button type="button" onClick={() => notify(language === "ar" ? "الصفحة الأولى بالفعل" : "Already on first page")} className="rounded px-2 py-1">{t.previous}</button><button type="button" className="rounded bg-blue-700 px-2 py-1 font-bold text-white">{t.page}</button><button type="button" onClick={() => notify(language === "ar" ? "لا توجد صفحة تالية" : "No next page")} className="rounded px-2 py-1">{t.next}</button></span></div>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
      <DetailModal open={Boolean(detail)} title={detail?.name || ""} onClose={() => setDetail(null)}>
        {detail && <div className="grid gap-2 sm:grid-cols-2">{[["ID", detail.studentId], ["GPA", detail.gpa], [t.host, detail.company], [t.trackCol, detail.track], [t.mentor, detail.mentor], [t.statusCol, detail.status], ["Unit", detail.unit]].map(([label, value]) => <span key={label}><strong className="text-slate-800">{label}:</strong> {value}</span>)}</div>}
      </DetailModal>
    </section>
  );
}
