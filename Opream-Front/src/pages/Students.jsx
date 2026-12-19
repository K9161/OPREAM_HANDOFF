import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, Plus, Search, Upload } from "lucide-react";
import { useI18n } from "../useI18n";
import { validateStudent, downloadText } from "../data/validation";
import ConfirmModal from "../Component/ConfirmModal";
import DetailModal from "../Component/DetailModal";
import { apiRequest } from "../services/apiClient";
import { ErrorState, LoadingState } from "../Component/StateComponents";

const text = {
  en: {
    eyebrow: "Student administration", title: "Student management",
    subtitle: "Create student accounts and manage seasonal eligibility and placements.",
    total: "Total students", eligible: "Eligible this season", pending: "Pending review", placed: "Placed students",
    add: "Add Student", import: "Import Students", export: "Export",
    active: "Active students", archived: "Archived",
    search: "Search name, University ID, or academic email",
    name: "Student name", nameAr: "Full Name (Arabic)", nameEn: "Full Name (English)",
    nationalId: "National ID", universityId: "University ID", email: "Academic email", mobile: "Mobile",
    department: "Department", level: "Level", gpa: "GPA", season: "Season",
    eligibility: "Eligibility", placement: "Placement", actions: "Actions",
    view: "View", change: "Change", pendingActivation: "Pending Activation", all: "All", perPage: "/ page",
    showing: "Showing", of: "of", studentsWord: "students",
    newStudent: "Add a new student", save: "Save", cancel: "Cancel",
    required: "Please review the highlighted fields.", details: "Student details",
    changeEligibility: "Change eligibility", reason: "Reason", reasonHelp: "A reason of at least 10 characters is required.",
    tabs: ["Profile", "Documents", "Applications", "Placement", "Attendance", "Result"],
    noData: "No data available for this section.", documents: "Uploaded documents are managed by the College.",
    eligibilityUpdated: "Eligibility updated and recorded in the audit history.",
  },
  ar: {
    eyebrow: "إدارة الطلاب", title: "إدارة الطلاب",
    subtitle: "أنشئ حسابات الطلاب وأدر الأهلية والتعيينات بالموسم.",
    total: "إجمالي الطلاب", eligible: "المؤهلون هذا الموسم", pending: "قيد المراجعة", placed: "الطلاب المعيّنون",
    add: "إضافة طالب", import: "استيراد الطلاب", export: "تصدير",
    active: "الطلاب النشطون", archived: "المؤرشفون",
    search: "ابحث بالاسم أو الرقم الجامعي أو البريد الأكاديمي",
    name: "اسم الطالب", nameAr: "الاسم الكامل (عربي)", nameEn: "الاسم الكامل (إنجليزي)",
    nationalId: "الرقم القومي", universityId: "الرقم الجامعي", email: "البريد الأكاديمي", mobile: "رقم الهاتف",
    department: "القسم", level: "المستوى", gpa: "المعدل", season: "الموسم",
    eligibility: "الأهلية", placement: "التعيين", actions: "الإجراءات",
    view: "عرض", change: "تعديل", pendingActivation: "بانتظار التفعيل", all: "الكل", perPage: "/ صفحة",
    showing: "عرض", of: "من", studentsWord: "طالب",
    newStudent: "إضافة طالب جديد", save: "حفظ", cancel: "إلغاء",
    required: "يرجى مراجعة الحقول المطلوبة.", details: "تفاصيل الطالب",
    changeEligibility: "تعديل الأهلية", reason: "السبب", reasonHelp: "السبب مطلوب بـ 10 أحرف على الأقل.",
    tabs: ["الملف", "المستندات", "الطلبات", "التعيين", "الحضور", "النتيجة"],
    noData: "لا توجد بيانات في هذا القسم.", documents: "المستندات يديرها مكتب الكلية.",
    eligibilityUpdated: "تم تحديث الأهلية وتسجيلها في سجل التغييرات.",
  },
};

const EMPTY_FORM = {
  nameAr: "", nameEn: "", nationalId: "", universityId: "", email: "", mobile: "",
  department: "Computer Science", level: 4, gpa: "", season: "Summer 2026",
};

function mapStudentRow(row) {
  return {
    ...row,
    nameAr: row.name_ar || row.nameAr,
    nameEn: row.name_en || row.nameEn,
    nationalId: row.national_id || row.nationalId,
    universityId: row.university_id || row.universityId,
    name: row.name_en || row.nameEn || row.name,
    season: row.season || "—",
  };
}

function Badge({ value }) {
  const tone = value === "Eligible" || value === "Placed"
    ? "bg-teal-50 text-teal-700"
    : value === "Not Eligible"
      ? "bg-rose-50 text-rose-700"
      : value === "In review" || value === "Not placed"
        ? "bg-amber-50 text-amber-700"
        : "bg-blue-50 text-blue-700";
  return <span className={`inline-block rounded px-3 py-1 text-[10px] font-semibold ${tone}`}>{value}</span>;
}

export default function Students() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const navigate = useNavigate();

  const [state, setState] = useState({ students: [] });
  const [filters, setFilters] = useState({ q: "", season: "All", department: "All", level: "All", eligibility: "All", placement: "All" });
  const [page, setPage] = useState(1);
  const pageSize = 6;
  const [detail, setDetail] = useState(null);
  const [detailTab, setDetailTab] = useState(0);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [eligibility, setEligibility] = useState(null);
  const [eligibilityReason, setEligibilityReason] = useState("");
  const [eligibilityError, setEligibilityError] = useState("");
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/api/students?limit=200")
      .then((response) => {
        if (!active) return;
        const students = (response.data || response || []).map(mapStudentRow);
        setState((current) => ({ ...current, students }));
      })
      .catch((error) => {
        if (active) setApiError(error.message || "Unable to load students.");
      })
      .finally(() => {
        if (active) setApiLoading(false);
      });
    return () => { active = false; };
  }, []);

  const allStudents = state.students;

  const rows = useMemo(() => {
    const term = filters.q.trim().toLowerCase();
    return allStudents.filter((row) => {
      if (term && !`${row.nameAr || ""} ${row.name || ""} ${row.universityId} ${row.email}`.toLowerCase().includes(term)) return false;
      return ["season", "department", "level", "eligibility", "placement"].every((key) => filters[key] === "All" || String(row[key]) === String(filters[key]));
    });
  }, [allStudents, filters]);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  const visible = rows.slice((page - 1) * pageSize, page * pageSize);
  const options = useMemo(() => ({
    seasons: ["All", ...new Set(allStudents.map((row) => row.season))],
    departments: ["All", ...new Set(allStudents.map((row) => row.department))],
    levels: ["All", ...new Set(allStudents.map((row) => String(row.level)))],
  }), [allStudents]);

  function updateFilter(key, value) {
    setFilters((previous) => ({ ...previous, [key]: value }));
    setPage(1);
  }

  async function addStudent() {
    const { errors, value } = validateStudent(form, allStudents);
    if (Object.keys(errors).length) {
      setFormErrors(errors);
      return;
    }
    setSaving(true);
    setApiError("");
    try {
      const response = await apiRequest("/api/students", {
        method: "POST",
        body: JSON.stringify(value),
      });
      const student = mapStudentRow(response.data || response);
      setState((current) => ({ ...current, students: [student, ...current.students] }));
      setAdding(false);
      setForm(EMPTY_FORM);
      setFormErrors({});
    } catch (error) {
      setApiError(error.message || "Student could not be saved to the backend.");
    } finally {
      setSaving(false);
    }
  }

  async function saveEligibility() {
    if (eligibilityReason.trim().length < 10) {
      setEligibilityError(t.reasonHelp);
      return;
    }
    setSaving(true);
    setApiError("");
    try {
      const response = await apiRequest(`/api/students/${eligibility.id}/eligibility`, {
        method: "POST",
        body: JSON.stringify({ eligibility: eligibility.value, reason: eligibilityReason.trim() }),
      });
      const updatedStudent = mapStudentRow(response.data || response);
      setState((current) => ({
        ...current,
        students: current.students.map((row) => row.id === updatedStudent.id ? updatedStudent : row),
      }));
      setEligibility(null);
      setEligibilityReason("");
      setEligibilityError("");
    } catch (error) {
      setApiError(error.message || "Eligibility could not be saved to the backend.");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    const header = [t.nameAr, t.nameEn, t.nationalId, t.universityId, t.email, t.mobile, t.department, t.level, t.gpa, t.season, t.eligibility, t.placement];
    const lines = rows.map((row) => [row.nameAr, row.nameEn, row.nationalId, row.universityId, row.email, row.mobile, row.department, row.level, row.gpa, row.season, row.eligibility, row.placement].map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","));
    downloadText("students.csv", [header.join(","), ...lines].join("\n"));
  }

  const statCards = [
    { label: t.total, value: allStudents.length },
    { label: t.eligible, value: allStudents.filter((student) => student.eligibility === "Eligible").length, tone: "text-teal-700" },
    { label: t.pending, value: allStudents.filter((student) => student.eligibility === "In review").length },
    { label: t.placed, value: allStudents.filter((student) => student.placement === "Placed").length },
  ];

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wide text-blue-700">{t.eyebrow}</p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
      </div>
      {apiLoading && <LoadingState label="Loading students..." />}
      {!apiLoading && apiError && <ErrorState message={apiError} />}

      <div className="m-kpis grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <article key={card.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] text-slate-500">{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold ${card.tone || "text-slate-900"}`}>{Number(card.value || 0).toLocaleString("en-US")}</p>
          </article>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={() => { setForm(EMPTY_FORM); setFormErrors({}); setAdding(true); }} className="flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800"><Plus size={15} />{t.add}</button>
        <button type="button" onClick={() => navigate("/import-students")} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Upload size={15} />{t.import}</button>
        <button type="button" onClick={exportCsv} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Download size={15} />{t.export}</button>
        <p className="ms-auto text-[11px] text-slate-500">{t.active} {allStudents.filter((student) => student.status === "active").length.toLocaleString("en-US")} <span className="mx-2 text-slate-300">|</span> {t.archived} {allStudents.filter((student) => student.status === "archived").length}</p>
      </div>

      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-slate-400 lg:col-span-2">
          <Search size={15} />
          <input value={filters.q} onChange={(event) => updateFilter("q", event.target.value)} placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" />
        </label>
        {[
          ["season", options.seasons], ["department", options.departments], ["level", options.levels],
          ["eligibility", ["All", "Eligible", "Not Eligible", "In review"]],
          ["placement", ["All", "Placed", "In progress", "Not placed"]],
        ].map(([key, values]) => (
          <select key={key} value={filters[key]} onChange={(event) => updateFilter(key, event.target.value)} aria-label={t[key]} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 outline-none focus:border-blue-500">
            {values.map((value) => <option key={value} value={value}>{value === "All" ? `${t.all} ${t[key]}` : value}</option>)}
          </select>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[1100px] text-start text-xs">
          <thead className="bg-slate-50 text-slate-500"><tr>{[t.name, t.nationalId, t.universityId, t.email, t.department, t.level, t.gpa, t.season, t.eligibility, t.placement, t.actions].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50/60">
                <td className="px-4 py-4 font-semibold text-slate-900">{row.nameAr || row.name}{row.status === "pending" && <span className="mt-1 block text-[10px] font-normal text-amber-700">{t.pendingActivation}</span>}</td>
                <td className="px-4 py-4 text-slate-600">{row.nationalId}</td>
                <td className="px-4 py-4 text-slate-600">{row.universityId}</td>
                <td className="px-4 py-4 text-slate-500">{row.email}</td>
                <td className="px-4 py-4 text-slate-700">{row.department}</td>
                <td className="px-4 py-4 text-slate-700">{row.level}</td>
                <td className="px-4 py-4 text-slate-700">{row.gpa ?? "—"}</td>
                <td className="px-4 py-4 text-slate-600">{row.season}</td>
                <td data-rt-data className="px-4 py-4"><button type="button" onClick={() => { setEligibility({ id: row.id, universityId: row.universityId, value: row.eligibility }); setEligibilityReason(""); setEligibilityError(""); }} className="flex items-center gap-2"><Badge value={row.eligibility} /><span className="text-[10px] text-blue-700">{t.change}</span></button></td>
                <td className="px-4 py-4"><Badge value={row.placement} /></td>
                <td className="px-4 py-4"><button type="button" onClick={() => { setDetail(row); setDetailTab(0); }} className="font-semibold text-blue-700 hover:text-blue-900">{t.view}</button><button type="button" onClick={() => { setDetail(row); setDetailTab(0); }} aria-label="More actions" className="ms-2 text-slate-400 hover:text-blue-700">···</button></td>
              </tr>
            ))}
            {visible.length === 0 && <tr><td colSpan={11} className="px-4 py-10 text-center text-slate-500">—</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500">
        <span>{t.showing} {rows.length ? (page - 1) * pageSize + 1 : 0}–{Math.min(page * pageSize, rows.length)} {t.of} {rows.length} {t.studentsWord}</span>
        <div className="flex items-center gap-2">
          <button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded px-2 py-1 text-slate-500 disabled:opacity-40">‹</button>
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <button key={number} type="button" onClick={() => setPage(number)} className={`rounded px-2 py-1 ${number === page ? "bg-blue-700 font-bold text-white" : "text-slate-500 hover:bg-slate-100"}`}>{number}</button>
          ))}
          <button type="button" disabled={page === pages} onClick={() => setPage((value) => value + 1)} className="rounded px-2 py-1 text-slate-500 disabled:opacity-40">›</button>
          <span className="ms-2">{pageSize} {t.perPage}</span>
        </div>
      </div>

      <DetailModal open={Boolean(detail)} title={t.details} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <div className="flex flex-wrap gap-2 border-b border-slate-100 pb-3">
              {t.tabs.map((label, index) => (
                <button key={label} type="button" onClick={() => setDetailTab(index)} className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${detailTab === index ? "bg-blue-700 text-white" : "bg-slate-100 text-slate-600"}`}>{label}</button>
              ))}
            </div>
            {detailTab === 0 && <div className="grid gap-2 sm:grid-cols-2">{[t.nameAr, t.nameEn, t.nationalId, t.universityId, t.email, t.mobile, t.department, t.level, t.gpa, t.season, t.eligibility, t.placement].map((label, index) => (
              <span key={label}><strong className="text-slate-800">{label}:</strong> {[detail.nameAr, detail.nameEn, detail.nationalId, detail.universityId, detail.email, detail.mobile, detail.department, detail.level, detail.gpa, detail.season, detail.eligibility, detail.placement][index] ?? "—"}</span>
            ))}</div>}
            {detailTab === 1 && <p>{t.documents}</p>}
            {detailTab === 2 && <p>{(state.applications || []).length} {t.of} {t.studentsWord}</p>}
            {detailTab === 3 && <p><Badge value={detail.placement} /></p>}
            {detailTab === 4 && <p>{t.noData}</p>}
            {detailTab === 5 && <p>{t.noData}</p>}
          </>
        )}
      </DetailModal>

      <ConfirmModal open={adding} title={t.newStudent} confirmLabel={saving ? "…" : t.save} confirmDisabled={saving} onCancel={() => setAdding(false)} onConfirm={addStudent}>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ["nameAr", t.nameAr], ["nameEn", t.nameEn], ["nationalId", t.nationalId],
            ["universityId", t.universityId], ["email", t.email], ["mobile", t.mobile],
            ["department", t.department], ["level", t.level], ["gpa", t.gpa], ["season", t.season],
          ].map(([key, label]) => (
            <label key={key} className="text-[11px] font-semibold text-slate-700">{label}
              {key === "level" ? (
                <select value={form.level} onChange={(event) => setForm((previous) => ({ ...previous, level: Number(event.target.value) }))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500">
                  {[1, 2, 3, 4].map((level) => <option key={level} value={level}>{level}</option>)}
                </select>
              ) : (
                <input value={form[key]} onChange={(event) => setForm((previous) => ({ ...previous, [key]: event.target.value }))} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" />
              )}
              {formErrors[key] && <span className="mt-1 block text-[10px] font-normal text-rose-700">{formErrors[key]}</span>}
            </label>
          ))}
          {Object.keys(formErrors).length > 0 && <p role="alert" className="text-[11px] text-rose-700 sm:col-span-2">{t.required}</p>}
        </div>
      </ConfirmModal>

      <ConfirmModal open={Boolean(eligibility)} title={t.changeEligibility} confirmLabel={saving ? "…" : t.save} confirmDisabled={saving} onCancel={() => setEligibility(null)} onConfirm={saveEligibility}>
        <div className="mt-4 space-y-3">
          <select value={eligibility?.value || "Eligible"} onChange={(event) => setEligibility((previous) => ({ ...previous, value: event.target.value }))} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500">
            <option value="Eligible">Eligible</option><option value="Not Eligible">Not Eligible</option><option value="In review">In review</option>
          </select>
          <label className="block text-[11px] font-semibold text-slate-700">{t.reason}
            <textarea value={eligibilityReason} onChange={(event) => { setEligibilityReason(event.target.value); setEligibilityError(""); }} rows={3} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-blue-500" />
          </label>
          <p className="text-[10px] text-slate-500">{t.reasonHelp}</p>
          {eligibilityError && <p role="alert" className="text-[11px] text-rose-700">{eligibilityError}</p>}
        </div>
      </ConfirmModal>
    </section>
  );
}
