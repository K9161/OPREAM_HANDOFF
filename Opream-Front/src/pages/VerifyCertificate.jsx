import { useState } from "react";
import { Award, Check, Download, KeyRound, Landmark, Search, ShieldCheck } from "lucide-react";
import { useI18n } from "../useI18n";
import { CERTIFICATE } from "../data/adminData";

function makeCertificatePdf(lines) {
  const escape = (value) => String(value).replace(/[\\()]/g, "\\$&");
  const content = `BT /F1 12 Tf 50 790 Td 18 TL\n${lines.map((line) => `(${escape(line)}) Tj T*`).join("\n")}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [];
  objects.forEach((object, index) => {
    offsets.push(pdf.length);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
  });
  const startXref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  offsets.forEach((offset) => { pdf += `${String(offset).padStart(10, "0")} 00000 n \n`; });
  return `${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${startXref}\n%%EOF`;
}

const text = {
  en: {
    council: "Council for Higher Academic Accreditation", title: "Verify Internship Certificate",
    subtitle: "Official public verification gate for accredited university cooperative training certificates.",
    credential: "Certificate Credential Number", verify: "Verify",
    privacy: "Cryptographically sealed record. Institutional GPA and private identification metrics are restricted from public disclosure.",
    valid: "Valid Certificate", active: "Active Registry", validated: "Validated against National Cooperative Training Ledger",
    tamper: "SHA-256 Hash Verified & Tamper-Proof", candidate: "Candidate Name", track: "Academic Training Track",
    sponsor: "Sponsoring Company & Classification", fingerprint: "Certificate Registry ID & Issuance", issued: "Issued",
    duration: "Training Duration & Workload", status: "Institutional Status", completed: "Completed & Accredited",
    proof: "Cryptographic Proof", immutable: "Immutable Timestamped", qr: "Digital Validation Token",
    qrHelp: "Scan to re-authenticate live TLS 1.3 certified", download: "Download Verified PDF",
    footer: "Higher Education Public Record Compliance Directive (ISO 27001) | Opream Academic Trust Network",
    notFound: "Certificate not found. Check the credential number and try again.",
    back: "Back to portal",
  },
  ar: {
    council: "مجلس الاعتماد الأكاديمي العالي", title: "التحقق من شهادة التدريب",
    subtitle: "بوابة تحقق عامة رسمية لشهادات التدريب التعاوني الجامعي المعتمدة.",
    credential: "رقم الشهادة المؤهل", verify: "تحقق",
    privacy: "سجل مختوم تشفيريًا. المعدل الأكاديمي وبيانات التعريف الخاصة محجوبة عن الإفصاح العام.",
    valid: "شهادة صالحة", active: "سجل نشط", validated: "موثّقة مقابل السجل الوطني للتدريب التعاوني",
    tamper: "تجزئة SHA-256 موثّقة ومضادة للتلاعب", candidate: "اسم المرشح", track: "المسار التدريبي الأكاديمي",
    sponsor: "الشركة الراعية والتصنيف", fingerprint: "رقم السجل وتاريخ الإصدار", issued: "تاريخ الإصدار",
    duration: "مدة التدريب وعبء العمل", status: "الحالة المؤسسية", completed: "مكتملة ومعتمدة",
    proof: "الإثبات التشفيري", immutable: "طابع زمني ثابت", qr: "رمز التحقق الرقمي",
    qrHelp: "امسح لإعادة المصادقة المباشرة بتشفير TLS 1.3", download: "تحميل PDF موثّق",
    footer: "توجيه الامتثال للسجلات العامة للتعليم العالي (ISO 27001) | شبكة أوبريم الأكاديمية للثقة",
    notFound: "الشهادة غير موجودة. تحقق من رقم القيد وحاول مرة أخرى.",
    back: "العودة للبوابة",
  },
};

export default function VerifyCertificate() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [number, setNumber] = useState(CERTIFICATE.number);
  const [result, setResult] = useState(true);
  const [checked, setChecked] = useState(CERTIFICATE.number);
  const [toast, setToast] = useState("");

  function downloadVerifiedPdf() {
    if (!result) return;
    const lines = [
      "COUNCIL FOR HIGHER ACADEMIC ACCREDITATION",
      "VERIFIED INTERNSHIP CERTIFICATE", "",
      `Certificate: ${CERTIFICATE.number}`,
      `Candidate: ${CERTIFICATE.name}`,
      `Track: ${CERTIFICATE.track}`,
      `Company: ${CERTIFICATE.company}`,
      `Status: Valid / Active Registry`,
      `Issued: ${CERTIFICATE.issued}`, "",
      `Cryptographic proof: ${CERTIFICATE.hash}`,
      `Timestamp: ${CERTIFICATE.timestamp}`,
    ];
    const blob = new Blob([makeCertificatePdf(lines)], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${CERTIFICATE.number}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
    setToast(language === "ar" ? "تم تحميل الشهادة الموثّقة" : "Verified certificate downloaded");
    window.setTimeout(() => setToast(""), 3200);
  }

  return (
    <div className="min-h-screen bg-[#f7f7fc] px-3 py-4 sm:px-4 sm:py-8" dir={language === "ar" ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-3xl rounded-2xl bg-white p-4 shadow-lg sm:p-10">
        <div className="flex justify-center gap-2">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><Landmark size={24} /></span>
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white"><Award size={24} /></span>
        </div>
        <p className="mt-5 text-center text-[10px] font-bold uppercase tracking-wider text-teal-700">{t.council}</p>
        <h1 className="mt-1 text-center text-2xl font-bold text-slate-900">{t.title}</h1>
        <p className="mx-auto mt-2 max-w-lg text-center text-xs leading-6 text-slate-500">{t.subtitle}</p>

        <label className="mt-7 block text-xs font-semibold text-slate-800">{t.credential}</label>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-slate-400"><KeyRound size={15} /><input value={number} onChange={(event) => { setNumber(event.target.value); setResult(true); }} className="w-full bg-transparent text-sm font-semibold text-slate-800 outline-none" /></div>
          <button type="button" onClick={() => { setChecked(number); setResult(number.trim().toUpperCase() === CERTIFICATE.number); }} className="flex min-h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-xs font-semibold text-white hover:bg-blue-800"><Search size={14} />{t.verify}</button>
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[10px] text-slate-500"><ShieldCheck size={12} />{t.privacy}</p>

        {!result ? (
          <p role="alert" className="mt-6 rounded-lg border border-rose-200 bg-rose-50 px-5 py-6 text-center text-sm font-semibold text-rose-700">{t.notFound}</p>
        ) : (
          <div className="mt-6 rounded-xl bg-blue-50/50 p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100 text-teal-700"><Check size={22} /></span><div><p className="flex flex-wrap items-center gap-2 text-base font-bold text-slate-900">{t.valid}<span className="flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[9px] font-semibold text-teal-700"><span className="h-1.5 w-1.5 rounded-full bg-teal-600" />{t.active}</span></p><p className="mt-1 text-[10px] text-slate-500">{t.validated}</p></div></div>
              <span className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-[10px] font-semibold text-blue-700 ring-1 ring-blue-100"><ShieldCheck size={13} />{t.tamper}</span>
            </div>

            <div className="mt-4 grid gap-x-8 gap-y-4 rounded-xl bg-white p-4 sm:grid-cols-2 sm:p-5">
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.candidate}</p><p className="mt-1 flex items-center gap-1.5 text-xs font-bold text-slate-900">👤 {CERTIFICATE.name}</p></div>
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.track}</p><p className="mt-1 text-xs font-bold text-slate-900">{'< />'} {CERTIFICATE.track}</p></div>
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.sponsor}</p><p className="mt-1 text-xs font-bold text-slate-900">🏢 {CERTIFICATE.company}</p><p className="text-[10px] font-semibold text-teal-700">{CERTIFICATE.tier}</p></div>
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.fingerprint}</p><p className="mt-1 text-xs font-bold text-blue-700">{checked}</p><p className="text-[10px] text-slate-500">{t.issued}: {CERTIFICATE.issued}</p></div>
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.duration}</p><p className="mt-1 text-xs font-bold text-slate-900">📅 {CERTIFICATE.duration}</p><p className="text-[10px] text-slate-500">{CERTIFICATE.workload}</p></div>
              <div><p className="text-[9px] font-semibold uppercase text-slate-400">{t.status}</p><p className="mt-1 text-xs font-bold text-slate-900">🎓 {CERTIFICATE.status}</p><p className="text-[10px] font-semibold text-teal-700">{CERTIFICATE.credits}</p></div>
            </div>

            <p className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-[10px] text-slate-600"><ShieldCheck size={12} className="text-blue-700" />{t.proof}: <span className="break-all font-mono text-[9px] text-slate-500">{CERTIFICATE.hash}</span><span className="ms-auto font-semibold text-teal-700">{t.immutable}</span></p>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3 rounded-lg bg-white px-4 py-3"><span className="grid h-14 w-14 grid-cols-4 gap-0.5 rounded bg-slate-900 p-1.5">{Array.from({ length: 16 }, (_, i) => <span key={i} className={(i * 5) % 3 === 0 ? "bg-white" : "bg-slate-900"} />)}</span><span className="text-[10px]"><strong className="block text-xs text-slate-900">{t.qr}</strong><span className="text-slate-500">{t.qrHelp}</span></span></div>
              <div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700">✍</span><span className="text-[11px] font-bold text-slate-900">{CERTIFICATE.dean}<span className="mt-0.5 block text-[9px] font-normal text-slate-500">{CERTIFICATE.deanRole}</span></span><Check size={14} className="text-teal-600" /></div>
              <button type="button" onClick={downloadVerifiedPdf} className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-xs font-semibold text-white hover:bg-blue-800 sm:ms-auto sm:w-auto"><Download size={14} />{t.download}</button>
            </div>
          </div>
        )}

        <p className="mt-6 flex flex-wrap items-center justify-center gap-2 text-center text-[9px] text-slate-400">○ {t.footer}<span>•</span>Timestamp: {CERTIFICATE.timestamp}</p>
      </div>
      {toast && <div role="status" className="fixed bottom-5 end-5 z-50 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </div>
  );
}
