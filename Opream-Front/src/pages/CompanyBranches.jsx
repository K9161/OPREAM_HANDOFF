import { useState } from "react";
import { MapPin, Search } from "lucide-react";
import { useI18n } from "../useI18n";
import { BRANCHES } from "../data/companyData";

const text = {
  en: { title: "Branches", sub: "Manage accredited physical training offices and automated geofence perimeters for student attendance tracking.", add: "Add New Branch", configured: "Configured Branches", active: "Active", search: "Search branch name, district, or city...", map: "Interactive Geofence Configuration — Riyadh HQ", coords: "Lat / Long Coordinates: 24.7136° N, 46.6753° E • EPSG:4326 Projection", radius: "Active Radius: 500 Meters", zone: "Validation Zone: Valid for GPS Attendance", anchor: "HQ Anchor Point", drag: "Drag pin to adjust office center or handles to scale radius", radiusLabel: "Geofence Radius (50m – 1000m)", radiusHelp: "Defines allowable check-in tolerance around verified physical campus coordinates", presets: "Quick Presets", reject: "Attendance check-in will be rejected if the student location is outside this verified boundary.", reset: "Reset to Default", test: "Test Radius Accuracy", save: "Save Location & Perimeter", notice: "Policy Notice: Students must verify mobile GPS presence within the branch geofence boundary during daily check-in hours (08:00 – 17:00). Check-in logs outside the radius require manual mentor override." },
  ar: { title: "الفروع", sub: "إدارة المكاتب التدريبية المعتمدة والمحاطق الجغرافية الآلية لتتبع حضور الطلاب.", add: "إضافة فرع جديد", configured: "الفروع المُعدّة", active: "نشط", search: "ابحث باسم الفرع أو الحي أو المدينة...", map: "إعداد النطاق الجغرافي التفاعلي — المقر الرئيسي بالرياض", coords: "الإحداثيات: 24.7136° ش، 46.6753° ش • إسقاط EPSG:4326", radius: "النطاق النشط: 500 متر", zone: "منطقة التحقق: صالحة لتسجيل الحضور GPS", anchor: "نقطة المقر الرئيسي", drag: "اسحب الدبوس لضبط المركز أو المقابض لتغيير النطاق", radiusLabel: "نصف قطر النطاق (50م – 1000م)", radiusHelp: "يحدد نطاق التسجيل المسموح حول إحداثيات الحرم المؤكدة", presets: "إعدادات سريعة", reject: "سيُرفض تسجيل الحضور إذا كان موقع الطالب خارج هذا النطاق الموثّق.", reset: "إعادة للافتراضي", test: "اختبار دقة النطاق", save: "حفظ الموقع والنطاق", notice: "إشعار السياسة: يجب على الطلاب التحقق من موقع الهاتف داخل نطاق الفرع أثناء ساعات التسجيل (08:00 – 17:00). التسجيلات خارج النطاق تتطلب تدخل المشرف." },
};

export default function CompanyBranches() {
  const { language } = useI18n();
  const t = text[language === "ar" ? "ar" : "en"];
  const [selected, setSelected] = useState(BRANCHES[0]);
  const [radius, setRadius] = useState(BRANCHES[0].radius);
  const [mapMode, setMapMode] = useState("Street");
  const [zoom, setZoom] = useState(1);
  const [toast, setToast] = useState("");
  function notify(message) { setToast(message); window.setTimeout(() => setToast(""), 3200); }
  function pick(branch) { setSelected(branch); setRadius(branch.radius); }

  return (
    <section className="mx-auto w-full max-w-7xl space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-2xl font-semibold text-slate-900">{t.title} <span className="mt-2 block w-fit max-w-full rounded-full bg-teal-100 px-3 py-1 text-[10px] font-semibold text-teal-700 sm:ms-2 sm:mt-0 sm:inline-block">● 3 Active Locations • Geofence Monitoring Enabled</span></h1><p className="mt-2 max-w-2xl text-sm text-slate-500">{t.sub}</p></div><button type="button" onClick={() => notify(language === "ar" ? "نموذج إضافة فرع جاهز" : "Add branch form ready")} className="w-full rounded-lg bg-blue-700 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 sm:w-auto">＋ {t.add}</button></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex justify-between"><h2 className="text-sm font-bold text-slate-900">{t.configured}</h2><span className="text-[10px] text-teal-700">SYNC: LIVE</span></div><label className="mt-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-slate-400"><Search size={14} /><input placeholder={t.search} className="w-full bg-transparent text-xs text-slate-700 outline-none" /></label>
            <div className="mt-3 space-y-2">{BRANCHES.map((b) => <button key={b.id} type="button" onClick={() => pick(b)} className={`w-full rounded-lg border p-3 text-start ${selected.id === b.id ? "border-blue-400 bg-blue-50/60" : "border-slate-100"}`}><div className="flex items-start justify-between"><span className="flex items-center gap-2"><MapPin size={14} className="text-blue-700" /><span className="text-xs font-bold text-slate-900">{b.name}</span></span><span className="rounded bg-blue-50 px-2 py-0.5 text-[9px] font-semibold text-blue-700">{b.code}</span></div><p className="ms-6 mt-1 text-[10px] text-slate-500">{b.address}</p><div className="ms-6 mt-2 flex flex-wrap gap-1.5"><span className="rounded bg-blue-50 px-2 py-1 text-[9px] text-blue-700">◎ {b.radius}m Geofence Perimeter</span><span className="rounded bg-slate-50 px-2 py-1 text-[9px] text-slate-600">▤ {b.interns} Active Interns • {b.mentors} Mentors</span></div><p className="ms-6 mt-1 text-[9px] text-teal-700">● GPS Accuracy: {b.gps}</p></button>)}</div>
          </div>
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-[10px] leading-5 text-slate-600">ⓘ <strong>{t.notice}</strong></div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-bold text-slate-900">● {t.map}</h2><p className="mt-1 text-[10px] text-slate-500">{t.coords}</p>
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => setMapMode("Street")} className={`rounded border px-3 py-1 text-[10px] font-semibold ${mapMode === "Street" ? "bg-blue-50 text-blue-700 border-blue-200" : "border-slate-200 text-slate-600"}`}>Street</button><button type="button" onClick={() => setMapMode("Satellite")} className={`rounded border px-3 py-1 text-[10px] font-semibold ${mapMode === "Satellite" ? "bg-blue-50 text-blue-700 border-blue-200" : "border-slate-200 text-slate-600"}`}>Satellite</button><button type="button" onClick={() => setZoom((z) => Math.min(z + 1, 5))} className="rounded border border-slate-200 px-2 py-1 text-slate-600">＋</button><button type="button" onClick={() => setZoom((z) => Math.max(z - 1, 1))} className="rounded border border-slate-200 px-2 py-1 text-slate-600">−</button></div>
          <div className="relative mt-3 flex h-60 items-center sm:h-72 justify-center overflow-hidden rounded-lg bg-[linear-gradient(135deg,#e8eef5,#f4f7fb)]">
            <div className="absolute h-56 w-56 rounded-full border-2 border-dashed border-blue-500 bg-blue-200/30" /><div className="absolute h-40 w-40 rounded-full border border-blue-300 bg-blue-100/50" />
            <div className="relative rounded-lg bg-white px-4 py-2 text-center shadow-lg"><MapPin size={20} className="mx-auto text-blue-700" /><span className="text-[10px] font-semibold text-slate-800">{t.anchor}</span></div>
            <span className="absolute left-2 top-2 rounded bg-white/90 px-2 py-1 text-[9px] font-semibold text-blue-700">◎ {t.radius}</span><span className="absolute left-2 top-8 rounded bg-white/90 px-2 py-1 text-[9px] font-semibold text-teal-700">✓ {t.zone}</span><span className="absolute bottom-2 start-2 hidden text-[9px] text-slate-500 sm:inline">{t.drag}</span><span className="absolute bottom-2 end-2 text-[9px] text-slate-500">{mapMode} · {zoom}x · 200 m ━</span>
          </div>
          <div className="mt-4 flex items-center justify-between"><p className="text-xs font-semibold text-slate-800">{t.radiusLabel}</p><span className="rounded bg-blue-50 px-3 py-1 text-sm font-bold text-blue-700">{radius} m</span></div>
          <p className="mt-1 text-[10px] text-slate-500">{t.radiusHelp}</p>
          <input type="range" min={50} max={1000} value={radius} onChange={(event) => setRadius(Number(event.target.value))} className="mt-3 w-full accent-blue-700" />
          <div className="mt-1 flex justify-between gap-1 text-[9px] text-slate-400"><span>50m (Min)</span><span className="hidden sm:inline">250m</span><span className="hidden sm:inline">500m (Standard)</span><span className="hidden sm:inline">750m</span><span>1000m (Max)</span></div>
          <p className="mt-3 text-[10px] font-semibold text-slate-700">{t.presets}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">{[150, 300, 500, 750].map((preset) => <button key={preset} type="button" onClick={() => setRadius(preset)} className="rounded bg-slate-50 px-3 py-1 text-[10px] text-slate-600 hover:bg-blue-50">{preset}m</button>)}</div>
          <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-[10px] text-slate-600">⇄ {t.reject}</p>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap"><button type="button" onClick={() => setRadius(500)} className="rounded-lg border border-slate-200 px-4 py-2 text-[10px] font-semibold text-slate-600">↺ {t.reset}</button><button type="button" onClick={() => notify(language === "ar" ? `دقة النطاق: ${radius}m · GPS ±3m` : `Radius accuracy: ${radius}m · GPS ±3m`)} className="rounded-lg border border-slate-200 px-4 py-2 text-[10px] font-semibold text-slate-600 hover:bg-slate-50">◎ {t.test}</button><button type="button" onClick={() => notify(language === "ar" ? `تم حفظ ${selected.name} بنطاق ${radius}m` : `${selected.name} saved with ${radius}m radius`)} className="rounded-lg bg-blue-700 px-5 py-2 text-[10px] font-semibold text-white hover:bg-blue-800">✓ {t.save}</button></div>
        </div>
      </div>
      {toast && <div role="status" className="fixed bottom-20 end-3 z-50 md:bottom-5 md:end-5 rounded-lg bg-slate-900 px-5 py-3 text-xs font-semibold text-white shadow-xl">{toast}</div>}
    </section>
  );
}
