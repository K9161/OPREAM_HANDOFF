import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import readXlsxFile from "read-excel-file/browser";
import { AlertTriangle, CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react";
import { useI18n } from "../useI18n";
import { validateStudent, downloadText } from "../data/validation";
import { apiRequest } from "../services/apiClient";

const text = {
  en: {
    title: "Bulk Import Students", subtitle: "Upload a CSV or XLSX file, review errors, then confirm.",
    step1: "Source Upload", step2: "Data Validation & Parsing", step3: "Commit to Database",
    template: "Download template", choose: "Choose file", drop: "or drop a file here",
    fileTypes: "CSV or XLSX · max 5 MB · max 2,000 rows",
    fileTooLarge: "The import file must be 5 MB or smaller.",
    tooManyRows: "The file contains more than 2,000 rows.",
    badFile: "Could not read this file. Use the template above.",
    noRows: "No data rows were found in the file.",
    preview: "Preview", rows: "rows", valid: "valid", invalid: "invalid",
    errorReport: "Download error report", next: "Next", back: "Back",
    row: "Row", status: "Status", errors: "Errors",
    mode: "Import mode", create: "Create new students", upsert: "Update existing by University ID",
    confirmImport: "Confirm import", done: "Import complete",
    imported: "imported", updated: "updated", skipped: "skipped",
    studentsPage: "Back to student list", importAnother: "Import another file",
    note: "Only valid rows are written. Invalid rows are listed in the error report.",
  },
  ar: {
    title: "استيراد الطلاب جماعيًا", subtitle: "ارفع ملف CSV أو XLSX، راجع الأخطاء، ثم أكّد.",
    step1: "رفع المصدر", step2: "التحقق والتحليل", step3: "الإرسال للقاعدة",
    template: "تحميل القالب", choose: "اختر ملفًا", drop: "أو اسحب ملفًا هنا",
    fileTypes: "CSV أو XLSX · الحد الأقصى 5 ميجابايت · 2,000 صف",
    fileTooLarge: "يجب ألا يتجاوز الملف 5 ميجابايت.",
    tooManyRows: "الملف يحتوي على أكثر من 2,000 صف.",
    badFile: "تعذرت قراءة الملف. استخدم القالب أعلاه.",
    noRows: "لم يتم العثور على صفوف بيانات في الملف.",
    preview: "المعاينة", rows: "صف", valid: "صالح", invalid: "غير صالح",
    errorReport: "تحميل تقرير الأخطاء", next: "التالي", back: "رجوع",
    row: "الصف", status: "الحالة", errors: "الأخطاء",
    mode: "وضع الاستيراد", create: "إنشاء طلاب جدد", upsert: "تحديث الموجود بالرقم الجامعي",
    confirmImport: "تأكيد الاستيراد", done: "اكتمل الاستيراد",
    imported: "تم إنشاؤه", updated: "تم تحديثه", skipped: "تم تخطيه",
    studentsPage: "العودة لقائمة الطلاب", importAnother: "استيراد ملف آخر",
    note: "تُكتب الصفوف الصالحة فقط. الصفوف غير الصالحة موجودة في تقرير الأخطاء.",
  },
};

const TEMPLATE_HEADERS = ["nameAr", "nameEn", "nationalId", "universityId", "email", "mobile", "department", "level", "gpa", "season"];
const TEMPLATE_EXAMPLE = ["أحمد العتيبي", "Ahmed Al-Otaibi", "10000000000001", "20230001", "student@uni.edu.sa", "01123456789", "Computer Science", "4", "3.75", "Summer 2026"];

const ALIASES = {
  nameAr: ["nameAr", "full name (arabic)", "الاسم العربي", "الاسم بالعربية"],
  nameEn: ["nameEn", "full name (english)", "الاسم الانجليزي", "name"],
  nationalId: ["nationalId", "national id", "الرقم القومي", "رقم الهوية"],
  universityId: ["universityId", "university id", "الرقم الجامعي"],
  email: ["email", "academic email", "البريد الأكاديمي"],
  mobile: ["mobile", "phone", "رقم الهاتف"],
  department: ["department", "القسم"],
  level: ["level", "المستوى"],
  gpa: ["gpa", "المعدل"],
  season: ["season", "الموسم"],
};

function normalizeHeaders(headers) {
  return headers.map((header) => {
    const key = String(header || "").trim().toLowerCase();
    const found = Object.entries(ALIASES).find(([, names]) => names.some((name) => name.toLowerCase() === key));
    return found ? found[0] : String(header || "").trim();
  });
}

function readCsv(text) {
  const lines = String(text).trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return [];
  const headers = normalizeHeaders(lines[0].split(","));
  return lines.slice(1).map((line) => Object.fromEntries(headers.map((header, index) => [header, (line.split(",")[index] || "").trim()])));
}

async function readWorkbook(file) {
  const matrix = await readXlsxFile(file);
  if (matrix.length < 2) return [];
  const headers = normalizeHeaders(matrix[0]);
  return matrix.slice(1).map((row) => Object.fromEntries(headers.map((header, index) => [header, String(row[index] ?? "").trim()])));
}

function StepLine({ number, label, active, done }) {
  return (
    <div className={`flex flex-1 items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold ${active ? "bg-blue-700 text-white" : done ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-500"}`}>
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${active ? "bg-white text-blue-700" : "bg-white/70"}`}>{done ? "✓" : number}</span>
      {label}
    </div>
  );
}

export default function ImportStudents() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [step, setStep] = useState(1);
  const [rows, setRows] = useState([]);
  const [rawRows, setRawRows] = useState([]);
  const [fileName, setFileName] = useState("");
  const [message, setMessage] = useState("");
  const [mode, setMode] = useState("create");
  const [summary, setSummary] = useState(null);
  const [existingStudents, setExistingStudents] = useState([]);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/api/students?limit=200")
      .then((response) => {
        if (!active) return;
        const students = response.data || response || [];
        setExistingStudents(students.map((student) => ({
          ...student,
          universityId: student.university_id || student.universityId,
          nationalId: student.national_id || student.nationalId,
        })));
      })
      .catch((error) => {
        if (active) setApiError(error.message || "Unable to load current student records.");
      })
      .finally(() => {
        if (active) setApiLoading(false);
      });
    return () => { active = false; };
  }, []);

  const validCount = rows.filter((row) => Object.keys(row.errors).length === 0).length;
  const invalidCount = rows.length - validCount;

  function validateAll(raw, nextMode) {
    return raw.map((row, index) => {
      const existing = existingStudents.find((item) => String(item.universityId) === String(row.universityId));
      const ignoreId = nextMode === "upsert" && existing ? existing.id : null;
      const { errors, value } = validateStudent(row, existingStudents, { mode: nextMode, ignoreId });
      return { number: index + 1, raw: row, value, errors, existingId: existing?.id || null };
    });
  }

  function changeMode(nextMode) {
    setMode(nextMode);
    setRows(validateAll(rawRows, nextMode));
  }

  async function handleFile(file) {
    setMessage("");
    setSummary(null);
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage(t.fileTooLarge);
      return;
    }
    try {
      const raw = /\.csv$/i.test(file.name)
        ? readCsv(await file.text())
        : await readWorkbook(file);
      if (raw.length === 0) {
        setMessage(t.noRows);
        return;
      }
      if (raw.length > 2000) {
        setMessage(t.tooManyRows);
        return;
      }
      setRawRows(raw);
      setRows(validateAll(raw, mode));
      setFileName(file.name);
      setStep(2);
    } catch {
      setMessage(t.badFile);
    }
  }

  function downloadTemplate() {
    downloadText("students-template.csv", [TEMPLATE_HEADERS.join(","), TEMPLATE_EXAMPLE.join(",")].join("\n"));
  }

  function downloadErrors() {
    const lines = rows.filter((row) => Object.keys(row.errors).length).map((row) => `"${row.number}","${row.raw.universityId || ""}","${Object.values(row.errors).join("; ").replace(/"/g, '""')}"`);
    downloadText("students-import-errors.csv", ["row,universityId,errors", ...lines].join("\n"));
  }

  async function confirmImport() {
    if (importing) return;
    setImporting(true);
    setMessage("");
    try {
      const validRows = rows.filter((row) => Object.keys(row.errors).length === 0);
      const response = await apiRequest("/api/students/import", {
        method: "POST",
        body: JSON.stringify({ mode, rows: validRows.map((row) => row.value) }),
      });
      const result = response.data || response;
      setSummary({
        imported: result.imported || 0,
        updated: result.updated || 0,
        skipped: invalidCount + (result.skipped?.length || 0),
      });
      setStep(3);
    } catch (error) {
      setMessage(error.message || "The student import could not be completed.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl space-y-5">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>
      </div>

      <div className="flex flex-wrap gap-2">
        <StepLine key={1} number={1} label={t.step1} active={step === 1} done={step > 1} />
        <StepLine key={2} number={2} label={t.step2} active={step === 2} done={step > 2} />
        <StepLine key={3} number={3} label={t.step3} active={step === 3} done={false} />
      </div>
      {apiLoading && <p role="status" className="text-sm text-slate-500">Loading student records…</p>}
      {apiError && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700">{apiError}</p>}

      {step === 1 && (
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">{t.fileTypes}</p>
            <button type="button" onClick={downloadTemplate} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 sm:w-auto"><Download size={14} />{t.template}</button>
          </div>
          <label className="flex cursor-pointer flex-col items-center gap-3 rounded-xl border-2 border-dashed border-blue-200 bg-blue-50/50 px-4 py-9 text-center sm:px-6 sm:py-12 hover:border-blue-400">
            <FileSpreadsheet size={40} className="text-blue-700" />
            <span className="text-sm font-semibold text-slate-800">{t.choose}</span>
            <span className="text-xs text-slate-500">{t.drop}</span>
            <input type="file" accept=".csv,.xlsx" disabled={apiLoading || Boolean(apiError)} className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} />
          </label>
          {message && <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg bg-rose-50 px-4 py-3 text-xs text-rose-700"><AlertTriangle size={14} />{message}</p>}
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:px-5 sm:py-4">
            <div className="text-xs text-slate-600"><strong className="text-slate-900">{fileName}</strong> · {rows.length} {t.rows} · <span className="text-teal-700">{validCount} {t.valid}</span> · <span className="text-rose-700">{invalidCount} {t.invalid}</span></div>
            <button type="button" onClick={downloadErrors} disabled={invalidCount === 0} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:opacity-50 sm:w-auto"><Download size={14} />{t.errorReport}</button>
          </div>
          <ul className="space-y-2 md:hidden">
            {rows.map((row) => {
              const invalid = Object.keys(row.errors).length > 0;
              return (
                <li key={row.number} className={`rounded-xl border p-3 text-xs ${invalid ? "border-rose-200 bg-rose-50/50" : "border-slate-200 bg-white"}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] text-slate-400">#{row.number}</p>
                      <p className="truncate text-sm font-semibold text-slate-900">{row.value.nameEn || row.raw.nameEn || "—"}</p>
                    </div>
                    {invalid
                      ? <span className="shrink-0 rounded bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-700">{t.invalid}</span>
                      : <span className="flex shrink-0 items-center gap-1 text-teal-700"><CheckCircle2 size={14} />{t.valid}</span>}
                  </div>
                  <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600">
                    <div><dt className="text-[10px] text-slate-400">{t.nationalId}</dt><dd className="break-all">{row.value.nationalId || "—"}</dd></div>
                    <div><dt className="text-[10px] text-slate-400">{t.universityId}</dt><dd className="break-all">{row.value.universityId || "—"}</dd></div>
                    <div className="col-span-2"><dt className="text-[10px] text-slate-400">{t.email}</dt><dd className="break-all">{row.value.email || "—"}</dd></div>
                  </dl>
                  {invalid && <p className="mt-2 text-[11px] text-rose-700">{Object.values(row.errors).join(" · ")}</p>}
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full min-w-[900px] text-start text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr>{[t.row, t.nameEn, t.nationalId, t.universityId, t.email, t.status, t.errors].map((head) => <th key={head} className="px-4 py-3 text-start font-medium">{head}</th>)}</tr></thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.number} className={`border-t border-slate-100 ${Object.keys(row.errors).length ? "bg-rose-50/40" : ""}`}>
                    <td className="px-4 py-3 text-slate-500">{row.number}</td>
                    <td className="px-4 py-3 text-slate-700">{row.value.nameEn || row.raw.nameEn || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{row.value.nationalId || "—"}</td>
                    <td className="px-4 py-3 text-slate-600">{row.value.universityId || "—"}</td>
                    <td className="px-4 py-3 text-slate-500">{row.value.email || "—"}</td>
                    <td className="px-4 py-3">{Object.keys(row.errors).length ? <span className="rounded bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-700">{t.invalid}</span> : <span className="flex items-center gap-1 text-teal-700"><CheckCircle2 size={14} />{t.valid}</span>}</td>
                    <td className="px-4 py-3 text-[11px] text-rose-700">{Object.values(row.errors).join(" · ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-500">{t.note}</p>
          <div className="flex gap-3 sm:justify-end">
            <button type="button" onClick={() => setStep(1)} className="flex-1 rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.back}</button>
            <button type="button" onClick={confirmImport} disabled={validCount === 0 || importing} className="flex-1 rounded-lg bg-blue-700 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 sm:flex-none">{importing ? "…" : t.confirmImport}</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="mx-auto max-w-xl space-y-5 rounded-xl border border-slate-200 bg-white p-5 text-center shadow-sm sm:p-8">
          <CheckCircle2 size={48} className="mx-auto text-teal-600" />
          <h2 className="text-lg font-bold text-slate-900">{t.done}</h2>
          <div className="grid gap-2 text-sm text-slate-600">
            <span>{t.imported}: <strong className="text-teal-700">{summary?.imported || 0}</strong></span>
            <span>{t.updated}: <strong className="text-blue-700">{summary?.updated || 0}</strong></span>
            <span>{t.skipped}: <strong className="text-rose-700">{summary?.skipped || 0}</strong></span>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
            <Link to="/students" className="rounded-lg text-center bg-blue-700 px-6 py-2.5 text-xs font-semibold text-white no-underline hover:bg-blue-800">{t.studentsPage}</Link>
            <button type="button" onClick={() => { setRows([]); setStep(1); setSummary(null); }} className="rounded-lg border border-slate-200 px-6 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">{t.importAnother}</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <label className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-700 shadow-sm sm:gap-3 sm:px-5 sm:py-4">
          <span className="font-semibold">{t.mode}:</span>
          <select value={mode} onChange={(event) => changeMode(event.target.value)} className="min-w-0 flex-1 rounded-lg sm:flex-none border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-500">
            <option value="create">{t.create}</option>
            <option value="upsert">{t.upsert}</option>
          </select>
        </label>
      )}

      {step === 1 && <p className="flex items-center gap-2 text-xs text-slate-500"><Upload size={14} />{t.fileTypes}</p>}
    </section>
  );
}
