import { useEffect, useState } from "react";
import { AlertTriangle, Building2, Check, Download, Eye, FileText, Pencil, Plus, Search, ShieldAlert, ShieldCheck, X } from "lucide-react";
import { useI18n } from "../useI18n";
import { downloadText } from "../data/validation";
import DetailModal from "../Component/DetailModal";
import { apiRequest } from "../services/apiClient";
import { ErrorState, LoadingState } from "../Component/StateComponents";

const text = {
  en: {
    eyebrow: "Institutional enterprise registry", title: "Partner Companies & Affiliations",
    subtitle: "Manage institutional MoUs, contract compliance, training quotas, and corporate lifecycle statuses across accredited university internship programs.",
    export: "Export Registry", add: "Add Partner Company", search: "Search corporate entity, CRN, or industry...",
    status: "Status: All Contracts", sector: "Sector: All Specializations",
    name: "Company name & sector", contract: "Contract status", capacity: "Agreed capacity",
    placements: "Active placements", actions: "Administrative actions",
    view: "View Details", suspend: "Suspend", terminate: "Terminate", approve: "Approve MoU",
    reinstate: "Reinstate", edit: "Submit for review", audit: "Audit Case File",
    footer: "partner companies in the registry",
    auditDetails: "Company status changes are recorded in the backend audit log.",
    suspendTitle: "Suspend Corporate Partnership", terminateTitle: "Terminate Corporate Partnership",
    reference: "MOU Registry Reference", warning: "Academic Continuity Warning",
    warningText: "Suspending this partner will immediately freeze new opportunity approvals and flag active intern placements for academic coordinator review.",
    terminateText: "Terminating this agreement will archive the company and require a resolution for every active placement before college sign-off.",
    reason: "Reason for Action", reasonHelp: "Please provide formal regulatory justification as per University MoU Chapter 4...",
    minReason: "Minimum 20 characters", auditNote: "Logged into the immutable Dean Academic Affairs Audit Trail (Bilingual AR/EN archive).",
    cancel: "Cancel", confirmSuspend: "Confirm Suspension", confirmTerminate: "Confirm Termination",
  },
  ar: {
    eyebrow: "سجل المؤسسات الشريكة", title: "الشركات الشريكة والانتماءات",
    subtitle: "إدارة مذكرات التفاهم والامتثال التعاقدي والحصص التدريبية وحالات دورة حياة الشركات في برامج التدريب الجامعي المعتمدة.",
    export: "تصدير السجل", add: "إضافة شركة شريكة", search: "ابحث بالكيان أو السجل التجاري أو القطاع...",
    status: "الحالة: كل العقود", sector: "القطاع: كل التخصصات",
    name: "الشركة والقطاع", contract: "حالة العقد", capacity: "السعة المتفق عليها",
    placements: "التعيينات النشطة", actions: "الإجراءات الإدارية",
    view: "عرض التفاصيل", suspend: "تعليق", terminate: "إنهاء", approve: "اعتماد مذكرة التفاهم",
    reinstate: "إعادة التفعيل", edit: "إرسال للمراجعة", audit: "ملف التدقيق",
    footer: "شركة شريكة في السجل",
    auditDetails: "تُسجّل تغييرات حالة الشركة في سجل التدقيق بالخادم.",
    suspendTitle: "تعليق الشراكة المؤسسية", terminateTitle: "إنهاء الشراكة المؤسسية",
    reference: "مرجع سجل مذكرة التفاهم", warning: "تحذير استمرارية أكاديمية",
    warningText: "سيؤدي تعليق هذا الشريك إلى تجميد اعتماد الفرص فورًا وإشعار التعيينات النشطة لمراجعة المنسق الأكاديمي.",
    terminateText: "سيؤدي إنهاء الاتفاقية إلى أرشفة الشركة ويتطلب حلًا لكل تعيين نشط قبل اعتماد الكلية.",
    reason: "سبب الإجراء", reasonHelp: "يرجى تقديم مبرر تنظيمي رسمي وفق الفصل الرابع من مذكرة التفاهم...",
    minReason: "الحد الأدنى 20 حرفًا", auditNote: "يُسجّل في السجل الثابت لشؤون العميد الأكاديمية (أرشيف ثنائي اللغة).",
    cancel: "إلغاء", confirmSuspend: "تأكيد التعليق", confirmTerminate: "تأكيد الإنهاء",
  },
};

function StatusBadge({ status }) {
  const tone = status === "Active" ? "bg-teal-50 text-teal-700" : status === "Under Review" ? "bg-amber-50 text-amber-700" : status === "Suspended" ? "bg-orange-50 text-orange-700" : status === "Terminated" ? "bg-rose-50 text-rose-700" : "bg-slate-100 text-slate-600";
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-semibold ${tone}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status}</span>;
}

const statusLabels = {
  active: "Active",
  under_review: "Under Review",
  draft: "Draft",
  suspended: "Suspended",
  terminated: "Terminated",
};

// The API sends lower-case web statuses (active, under_review, ...). Older/other responses may still carry the
// workflow status (Draft / Under Review / Approved / Rejected) with the contract status next to it, so accept both.
function resolveStatusLabel(company) {
  const raw = String(company.status || "").trim();
  const key = raw.toLowerCase().replace(/[\s-]+/g, "_");
  if (statusLabels[key]) return statusLabels[key];
  if (key === "approved") {
    const contract = String(company.contract_status || company.contract?.status || "").toLowerCase();
    if (contract === "active") return "Active";
    if (contract === "suspended" || contract === "expired") return "Suspended";
    if (contract === "terminated") return "Terminated";
    return "Under Review";
  }
  if (key === "rejected") return "Terminated";
  return "Draft";
}

function mapCompany(company) {
  const used = Number(company.active_placements) || 0;
  const capacity = Number(company.capacity ?? company.contract?.agreedCapacity) || 0;
  return {
    ...company,
    code: `CO-${String(company.id).slice(-6).toUpperCase().padStart(4, "0")}`,
    sector: company.sector || "—",
    tier: company.contract_status || company.contract?.status || "Partner",
    status: resolveStatusLabel(company),
    capacity,
    used,
    allocation: capacity ? "Configured capacity" : "Capacity not configured",
    note: "",
  };
}

export default function CollegeCompanies() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sectorFilter, setSectorFilter] = useState("All");
  const [action, setAction] = useState(null);
  const [reason, setReason] = useState("");
  const [toast, setToast] = useState("");
  const [detail, setDetail] = useState(null);
  const [addModal, setAddModal] = useState(false);
  const [draft, setDraft] = useState({ name: "", sector: "", capacity: 10, taxId: "" });
  const [saving, setSaving] = useState(false);
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  useEffect(() => {
    let active = true;
    apiRequest("/api/companies")
      .then((response) => {
        if (active) setRows((response.data || response || []).map(mapCompany));
      })
      .catch((error) => {
        if (active) setApiError(error.message || "Unable to load companies.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  function exportRegistry() {
    const lines = rows.map((r) => [r.name, r.code, r.status, r.capacity, r.used, r.sector].join(","));
    downloadText("partner-companies.csv", ["name,code,status,capacity,used,sector", ...lines].join("\n"));
    notify(language === "ar" ? "تم تصدير سجل الشركات" : "Registry exported");
  }
  async function addCompany() {
    if (!draft.name.trim() || saving) return;
    setSaving(true);
    setApiError("");
    try {
      const response = await apiRequest("/api/companies", {
        method: "POST",
        body: JSON.stringify({
          name: draft.name.trim(),
          sector: draft.sector.trim(),
          capacity: Number(draft.capacity) || 0,
          // Optional: without it the server stores a temporary PENDING-<id> value to correct before the contract is activated.
          ...(draft.taxId.trim() ? { taxId: draft.taxId.trim() } : {}),
        }),
      });
      setRows((previous) => [mapCompany(response.data || response), ...previous]);
      setAddModal(false);
      setDraft({ name: "", sector: "", capacity: 10, taxId: "" });
      notify(language === "ar" ? "تمت إضافة الشركة" : "Company added");
    } catch (error) {
      setApiError(error.message || "Company could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  const visible = rows.filter((row) => {
    const term = query.trim().toLowerCase();
    if (term && !`${row.name} ${row.code} ${row.sector}`.toLowerCase().includes(term)) return false;
    return (statusFilter === "All" || row.status === statusFilter)
      && (sectorFilter === "All" || row.sector === sectorFilter);
  });
  const sectors = [...new Set(rows.map((row) => row.sector).filter((sector) => sector && sector !== "—"))];

  async function updateStatus(row, status, actionReason = "") {
    setApiError("");
    try {
      const response = await apiRequest(`/api/companies/${row.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status: status.toLowerCase().replace(" ", "_"), reason: actionReason }),
      });
      setRows((previous) => previous.map((item) => item.id === row.id ? mapCompany(response.data || response) : item));
      return true;
    } catch (error) {
      setApiError(error.message || "Company status could not be updated.");
      return false;
    }
  }

  async function applyAction() {
    if (!action || reason.trim().length < 20 || saving) return;
    setSaving(true);
    const updated = await updateStatus(action.company, action.type === "terminate" ? "Terminated" : "Suspended", reason.trim());
    if (updated) {
      setAction(null);
      setReason("");
    }
    setSaving(false);
  }

  async function quickAction(row, status) {
    if (saving) return;
    setSaving(true);
    if (await updateStatus(row, status)) {
      notify(language === "ar" ? "تم تحديث حالة الشركة" : "Company status updated");
    }
    setSaving(false);
  }

  const totalCapacity = rows.reduce((total, row) => total + row.capacity, 0);
  const totalPlacements = rows.reduce((total, row) => total + row.used, 0);
  const reviewCount = rows.filter((row) => row.status === "Under Review").length;
  const companyKpis = [
    { label: language === "ar" ? "إجمالي السعة المسجلة" : "Total registered capacity", value: totalCapacity, sub: language === "ar" ? "مقاعد" : "Configured seats" },
    { label: language === "ar" ? "التعيينات النشطة" : "Active placements", value: `${totalPlacements} / ${totalCapacity}`, sub: language === "ar" ? "وفق بيانات التعيين" : "From active placements", percent: totalCapacity ? Math.min(100, (totalPlacements / totalCapacity) * 100) : 0 },
    { label: language === "ar" ? "الشركات النشطة" : "Active companies", value: rows.filter((row) => row.status === "Active").length, sub: language === "ar" ? "من قاعدة البيانات" : "From the database" },
    { label: language === "ar" ? "بانتظار الاعتماد" : "Awaiting approval", value: reviewCount, sub: language === "ar" ? "شركات قيد المراجعة" : "Companies under review" },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">{t.subtitle}</p>
        </div>
        <div className="flex gap-2"><button type="button" onClick={exportRegistry} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={14} />{t.export}</button><button type="button" onClick={() => setAddModal(true)} className="flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Plus size={14} />{t.add}</button></div>
      </div>
      {loading && <LoadingState label="Loading companies..." />}
      {!loading && apiError && <ErrorState message={apiError} />}

      <div className="m-kpis grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {companyKpis.map((kpi) => (
          <article key={kpi.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2"><p className="text-[10px] font-semibold uppercase text-slate-500">{kpi.label}</p><Building2 size={14} className="text-blue-700" /></div>
            <p className="mt-2 text-xl font-bold text-slate-900">{kpi.value}</p>
            {kpi.percent && <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${kpi.percent}%` }} /></div>}
            <p className={`mt-1 text-[10px] ${kpi.delta ? "text-teal-700" : "text-slate-500"}`}>{kpi.sub} {kpi.delta && `• ${kpi.delta}`}</p>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <label className="flex min-w-[260px] flex-1 items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none"><option value="All">{t.status}</option>{["Active", "Under Review", "Draft", "Suspended", "Terminated"].map((s) => <option key={s}>{s}</option>)}</select>
        <select value={sectorFilter} onChange={(event) => setSectorFilter(event.target.value)} className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none"><option value="All">{t.sector}</option>{sectors.map((sector) => <option key={sector}>{sector}</option>)}</select>
        <span className="rounded-lg bg-slate-50 p-2 text-slate-500">⚙</span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1000px] text-start text-xs">
          <thead className="bg-slate-50 text-slate-500"><tr>{[t.name, t.contract, t.capacity, t.placements, t.actions].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-t border-slate-100">
                <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Building2 size={16} /></span><span><span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-slate-900">{row.name}</span><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">{row.code}</span></span><span className="mt-1 block text-[10px] text-slate-500">{row.sector} • {row.tier}</span></span></div></td>
                <td className="px-4 py-4"><StatusBadge status={row.status} /></td>
                <td className="px-4 py-4"><span className="font-semibold text-slate-800">{row.capacity} Seats</span><span className="mt-1 block text-[10px] text-slate-500">{row.allocation}</span></td>
                <td className="px-4 py-4"><span className="font-semibold text-slate-800">{row.used} / {row.capacity}</span><div className="mt-1 h-1.5 w-28 rounded-full bg-slate-100"><div className="h-full rounded-full" style={{ width: `${row.capacity ? (row.used / row.capacity) * 100 : 0}%`, backgroundColor: row.status === "Suspended" ? "#f59e0b" : "#0f8b83" }} /></div><span className="mt-1 block text-[10px] text-slate-500">{row.capacity ? Math.round((row.used / row.capacity) * 100) : 0}%{row.note ? ` • ${row.note}` : ""}</span></td>
                <td className="px-4 py-4"><div className="flex flex-wrap gap-1.5">
                  <button type="button" onClick={() => setDetail({ kind: "view", row })} className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"><Eye size={11} />{t.view}</button>
                  {row.status === "Active" && <><button type="button" onClick={() => { setAction({ company: row, type: "suspend" }); setReason(""); }} className="flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700"><ShieldAlert size={11} />{t.suspend}</button><button type="button" onClick={() => { setAction({ company: row, type: "terminate" }); setReason(""); }} className="flex items-center gap-1 rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[10px] font-semibold text-rose-700"><X size={11} />{t.terminate}</button></>}
                  {row.status === "Under Review" && <button type="button" onClick={() => quickAction(row, "Active")} className="flex items-center gap-1 rounded bg-teal-700 px-2 py-1 text-[10px] font-semibold text-white"><Check size={11} />{t.approve}</button>}
                  {row.status === "Suspended" && <button type="button" onClick={() => quickAction(row, "Active")} className="flex items-center gap-1 rounded bg-teal-50 px-2 py-1 text-[10px] font-semibold text-teal-700">➤ {t.reinstate}</button>}
                  {row.status === "Draft" && <button type="button" disabled={saving} onClick={() => quickAction(row, "Under Review")} className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"><Pencil size={11} />{t.edit}</button>}
                  {row.status === "Terminated" && <button type="button" onClick={() => setDetail({ kind: "audit", row })} className="flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-600 hover:bg-slate-50"><FileText size={11} />{t.audit}</button>}
                </div></td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-500">—</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="text-[10px] text-slate-500">{rows.length} {t.footer}</div>

      {action && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3"><h2 className="text-sm font-bold text-slate-900">{action.type === "terminate" ? t.terminateTitle : t.suspendTitle} — {action.company.name}</h2><button type="button" onClick={() => setAction(null)} className="text-slate-400"><X size={18} /></button></div>
            <p className="mt-1 text-[10px] font-semibold text-slate-500">{t.reference}: {action.company.code}</p>
            <div className="mt-4 flex gap-3 rounded-lg bg-amber-50 p-3"><AlertTriangle size={18} className="shrink-0 text-amber-700" /><div><p className="text-[11px] font-bold text-amber-800">{t.warning}</p><p className="mt-1 text-[11px] leading-5 text-amber-700">{action.type === "terminate" ? t.terminateText : t.warningText}</p></div></div>
            <label className="mt-4 block text-xs font-semibold text-slate-800">{t.reason} <span className="text-rose-600">*</span><span className="float-right text-[10px] font-normal text-slate-500">{reason.length} / 280 ({t.minReason})</span><textarea rows={3} maxLength={280} value={reason} onChange={(event) => setReason(event.target.value)} placeholder={t.reasonHelp} className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" /></label>
            <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500"><ShieldCheck size={12} />{t.auditNote}</p>
            <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={() => setAction(null)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{t.cancel}</button><button type="button" onClick={applyAction} disabled={saving || reason.trim().length < 20} className="rounded-lg bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">{action.type === "terminate" ? t.confirmTerminate : t.confirmSuspend}</button></div>
          </div>
        </div>
      )}

      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}

      <DetailModal open={Boolean(detail)} title={detail?.row?.name || ""} onClose={() => setDetail(null)}>
        {detail && <div className="grid gap-2 sm:grid-cols-2">{[["Code", detail.row.code], [t.status, detail.row.status], [t.capacity, `${detail.row.capacity} seats`], [t.placements, `${detail.row.used} / ${detail.row.capacity}`], ["Sector", detail.row.sector], ["Tax ID", detail.row.taxId || "—"], ["Tier", detail.row.tier], ...(detail.kind === "audit" ? [["Audit", t.auditDetails]] : [])].map(([label, value]) => <span key={label}><strong className="text-slate-800">{label}:</strong> {value}</span>)}</div>}
      </DetailModal>

      {addModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-xl bg-white p-5 shadow-2xl"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.add}</h2><button type="button" onClick={() => setAddModal(false)} className="text-slate-400"><X size={18} /></button></div>
        <label className="mt-4 block text-[10px] font-semibold text-slate-700">{t.name}<input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">Sector<input value={draft.sector} onChange={(e) => setDraft({ ...draft, sector: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{language === "ar" ? "الرقم الضريبي (اختياري)" : "Tax ID (optional)"}<input value={draft.taxId} onChange={(e) => setDraft({ ...draft, taxId: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
        <label className="mt-3 block text-[10px] font-semibold text-slate-700">{t.capacity}<input type="number" min={1} value={draft.capacity} onChange={(e) => setDraft({ ...draft, capacity: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none" /></label>
        <div className="mt-5 flex justify-end gap-3 border-t border-slate-100 pt-4"><button type="button" onClick={() => setAddModal(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-600">{language === "ar" ? "إلغاء" : "Cancel"}</button><button type="button" disabled={saving} onClick={addCompany} className="rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{saving ? "…" : language === "ar" ? "حفظ" : "Save"}</button></div>
      </div></div>}
    </section>
  );
}
