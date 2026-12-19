import { useState } from "react";
import { Mail, Pencil, Search, UserPlus, Users, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { MENTORS } from "../data/companyData";

const text = {
  en: { eyebrow: "Workplace supervision / Faculty & industry mentors", title: "Mentors Management", subtitle: "Assign host company mentors to accredited tracks, track intern allocations, and manage supervision credentials.", invite: "Invite Mentor", bulk: "Bulk Reassign", search: "Search mentor by name, email, or track...", track: "All Tracks", status: "All Statuses", mentor: "Mentor identity", email: "Enterprise email", tracks: "Accredited tracks", interns: "Assigned interns", statusCol: "Status", actions: "Actions", showing: "Showing 1–5 of 12 mentors", rows: "Rows per page: 5",
    modalTitle: "Invite Company Mentor", modalSub: "Send an invitation link and assign official university-accredited training tracks.", fullName: "Full Name", fullNameHelp: "As it will appear on internship certificates and student evaluations.", emailLabel: "Company Email Address", emailHelp: "Must be an official apexcloud.sa enterprise address for institutional SSO linking.", assign: "Assign Accredited Tracks", selectAll: "Select all applicable", typeHere: "Type or pick from below...", capacity: "Maximum Student Supervision Capacity", capacityHelp: "Recommended limit: 4 interns per mentor per cohort", notice: "Invited mentors receive single sign-on access and supervisory authority over daily reports, attendance sign-offs, and student technical evaluations according to university partnership guidelines.", cancel: "Cancel", send: "Send Invitation" },
  ar: { eyebrow: "الإشراف في مكان العمل / مشرفون أكاديميون ومؤسسيون", title: "إدارة المشرفين", subtitle: "إسناد مشرفي الشركة إلى المسارات المعتمدة وتتبع توزيع المتدربين وإدارة بيانات الإشراف.", invite: "دعوة مشرف", bulk: "إعادة إسناد جماعية", search: "ابحث بالمشرف أو البريد أو المسار...", track: "كل المسارات", status: "كل الحالات", mentor: "بيانات المشرف", email: "البريد المؤسسي", tracks: "المسارات المعتمدة", interns: "المتدربون المسندون", statusCol: "الحالة", actions: "الإجراءات", showing: "عرض 1–5 من 12 مشرفًا", rows: "صفوف لكل صفحة: 5",
    modalTitle: "دعوة مشرف من الشركة", modalSub: "أرسل رابط دعوة وأسند المسارات التدريبية المعتمدة رسميًا.", fullName: "الاسم الكامل", fullNameHelp: "كما سيظهر في شهادات التدريب وتقييمات الطلاب.", emailLabel: "البريد المؤسسي للشركة", emailHelp: "يجب أن يكون عنوان apexcloud.sa رسميًا لربط الدخول الموحد المؤسسي.", assign: "إسناد المسارات المعتمدة", selectAll: "اختر الكل المناسب", typeHere: "اكتب أو اختر من القائمة...", capacity: "الحد الأقصى لعدد الطلاب تحت الإشراف", capacityHelp: "الحد الموصى به: 4 متدربين لكل مشرف لكل دفعة", notice: "يحصل المشرفون المدعوون على دخول موحد وصلاحية إشرافية على التقارير اليومية وتوقيعات الحضور والتقييمات الفنية وفق إرشادات الشراكة الجامعية.", cancel: "إلغاء", send: "إرسال الدعوة" },
};

const TRACK_OPTIONS = [["Full Stack Engineering", "4 Seats Available"], ["Cloud Infrastructure & DevOps", "3 Seats Available"], ["Data & Backend Engineering", "2 Seats Available"], ["Cybersecurity Operations", "Accreditation in progress"]];

export default function CompanyMentors() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [rows, setRows] = useState(MENTORS);
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", tracks: ["Full Stack Engineering", "Cloud Infrastructure & DevOps"], capacity: 4 });
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }

  const visible = rows.filter((row) => !query || `${row.name} ${row.email} ${row.tracks.join(" ")}`.toLowerCase().includes(query.toLowerCase()));

  function toggleTrack(track) { setForm((p) => ({ ...p, tracks: p.tracks.includes(track) ? p.tracks.filter((x) => x !== track) : [...p.tracks, track] })); }
  function sendInvite() {
    if (!form.name.trim() || !form.email.trim()) return;
    setRows([{ id: Date.now(), name: form.name, role: "Invited Mentor", email: form.email, tracks: form.tracks, interns: 0, status: "Pending" }, ...rows]);
    setModal(false); setForm({ name: "", email: "", tracks: [], capacity: 4 });
  }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p><h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{t.subtitle}</p></div><button type="button" onClick={() => setModal(true)} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:w-auto"><UserPlus size={14} />{t.invite}</button></div>
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <span className="flex w-full flex-wrap gap-x-3 gap-y-1 rounded-lg bg-slate-50 px-3 py-2 text-[10px] font-semibold text-slate-700 sm:w-auto"><span>● 12 Mentors</span><span>● 19 Assigned Interns</span><span>● 3 Pending Invites</span></span>
        <label className="flex min-w-0 flex-1 basis-full items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400 sm:min-w-[220px] sm:basis-auto"><Search size={14} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
        <select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.track}</option></select><select className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700"><option>{t.status}</option></select>
        <button type="button" onClick={() => notify(language === "ar" ? "تم فتح إعادة الإسناد الجماعي" : "Bulk reassignment opened")} className="flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">⇄ {t.bulk}</button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[850px] text-start text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{["☐", t.mentor, t.email, t.tracks, t.interns, t.statusCol, t.actions].map((h) => <th key={h} className="px-4 py-3 text-start font-medium">{h}</th>)}</tr></thead>
          <tbody>{visible.map((m) => <tr key={m.id} className="border-t border-slate-100"><td className="px-4 py-4"><input type="checkbox" /></td><td className="px-4 py-4"><div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-[9px] font-bold text-blue-700">{m.name.split(" ").slice(-2).map((x) => x[0]).join("")}</span><span><span className="block font-semibold text-slate-900">{m.name}</span><span className="block text-[10px] text-slate-500">{m.role}</span></span></div></td><td className="px-4 py-4 text-slate-600">{m.email}</td><td className="px-4 py-4"><div className="flex flex-wrap gap-1">{m.tracks.map((track) => <span key={track} className="rounded bg-blue-50 px-2 py-1 text-[9px] text-blue-700">{track}</span>)}</div></td><td className="px-4 py-4"><span className="rounded bg-teal-50 px-3 py-1 text-[10px] font-bold text-teal-700">{m.interns} Interns</span></td><td className="px-4 py-4"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${m.status === "Active" ? "bg-teal-50 text-teal-700" : m.status === "Pending" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>● {m.status}</span></td><td className="px-4 py-4 text-slate-500">{m.status === "Deactivated" ? "↻ ⟳" : <><Pencil size={13} className="me-2 inline" /><Users size={13} className="me-2 inline" />⋮</>}</td></tr>)}</tbody></table>
        <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 px-4 py-3 text-[10px] text-slate-500"><span>{t.showing} | {t.rows}</span><span>‹ 1 2 3 ›</span></div>
      </div>

      {modal && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 sm:items-center sm:p-4" role="dialog" aria-modal="true"><div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-xl sm:p-5">
        <div className="flex items-start justify-between"><div className="flex gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><UserPlus size={18} /></span><div><h2 className="text-sm font-bold text-slate-900">{t.modalTitle}</h2><p className="text-[10px] text-slate-500">{t.modalSub}</p></div></div><button type="button" onClick={() => setModal(false)} className="text-slate-400"><X size={18} /></button></div>
        <label className="mt-4 block text-[11px] font-semibold text-slate-800">{t.fullName} *<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Eng. Faisal Al-Harbi" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label><p className="text-[9px] text-slate-500">{t.fullNameHelp}</p>
        <label className="mt-3 block text-[11px] font-semibold text-slate-800">{t.emailLabel} *<div className="mt-1 flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2"><Mail size={13} className="text-slate-400" /><input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="f.harbi@apexcloud.sa" className="w-full text-xs font-normal outline-none" /></div></label><p className="text-[9px] text-slate-500">{t.emailHelp}</p>
        <div className="mt-3 flex justify-between"><p className="text-[11px] font-semibold text-slate-800">{t.assign} *</p><button type="button" onClick={() => setForm((p) => ({ ...p, tracks: TRACK_OPTIONS.map(([track]) => track) }))} className="text-[9px] font-semibold text-blue-700 hover:underline">{t.selectAll}</button></div>
        <div className="mt-1 rounded-lg border border-slate-200 bg-blue-50/50 p-2"><div className="flex flex-wrap gap-1">{form.tracks.map((track) => <button key={track} type="button" onClick={() => toggleTrack(track)} className="rounded bg-blue-700 px-2 py-1 text-[9px] text-white">{track} ✕</button>)}<input placeholder={t.typeHere} className="min-w-[140px] flex-1 bg-transparent text-[9px] outline-none" /></div></div>
        <div className="mt-2 rounded-lg border border-slate-200 p-2">{TRACK_OPTIONS.map(([track, seats]) => <label key={track} className="flex items-center justify-between gap-2 border-b border-slate-100 py-2 text-[10px] last:border-0"><span className="flex items-center gap-2"><input type="checkbox" checked={form.tracks.includes(track)} onChange={() => toggleTrack(track)} className="accent-blue-700" />{track}</span><span className={seats.includes("in progress") ? "text-amber-600" : "text-teal-700"}>{seats}</span></label>)}</div>
        <label className="mt-3 block text-[11px] font-semibold text-slate-800">{t.capacity}<div className="mt-1 flex flex-wrap items-center gap-3"><input type="number" min={1} max={10} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: Number(e.target.value) })} className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-xs" /><span className="text-[9px] font-normal text-slate-500">{t.capacityHelp}</span></div></label>
        <p className="mt-3 flex gap-2 rounded-lg bg-blue-50 p-3 text-[10px] leading-5 text-slate-600">🛡 {t.notice}</p>
        <div className="mt-4 flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end sm:gap-3"><button type="button" onClick={() => setModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{t.cancel}</button><button type="button" onClick={sendInvite} className="flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white">➤ {t.send}</button></div>
      </div></div>}
      {toast && <div role="status" className="fixed bottom-20 end-3 z-50 md:bottom-5 md:end-5 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
