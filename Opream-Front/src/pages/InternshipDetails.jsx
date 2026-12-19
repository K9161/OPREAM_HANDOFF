import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft, ArrowUpRight, BookOpen, CalendarDays, CalendarRange, CheckCircle2,
  ClipboardCheck, Clock3, Code2, Layers, MapPin, Share2, Timer, Users,
} from "lucide-react";
import { useI18n } from "../useI18n";
import { OPPORTUNITIES } from "../data/staticData";

export default function InternshipDetails() {
  const { id } = useParams();
  const { t, language } = useI18n();
  const [copied, setCopied] = useState(false);
  const isAr = language === "ar";
  const internship = OPPORTUNITIES.find((item) => String(item.id) === id) || {};

  async function share() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt(t("share"), url);
    }
  }

  const requirements = [
    [t("academicStanding"), t("academicStandingDesc")],
    [t("minimumGpa"), t("minimumGpaDesc")],
    [t("technicalFoundation"), t("technicalFoundationDesc")],
  ];

  const tracks = internship.tracks || [
    { name: "internshipFrontend", seats: 20 },
    { name: "internshipBackend", seats: 23 },
  ];

  return (
    <section className="mx-auto w-full max-w-6xl space-y-4 sm:space-y-5">
      <Link to="/internship" className="inline-flex items-center gap-2 text-xs font-medium text-slate-500 no-underline hover:text-blue-700">
        <ArrowLeft size={14} className={isAr ? "rotate-180" : ""} /> {t("backToInternships")}
      </Link>

      <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-200 p-4 sm:p-5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold italic text-white">ITI</div>
          <span className="text-xs font-semibold italic text-slate-700">{t("organization")}</span>
          <div className="ms-auto flex items-center gap-2">
            <button onClick={share} title={copied ? t("copied") : t("share")} className="flex h-10 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Share2 size={16}/></button>
            <Link to={`/internship/${id}/apply`} className="rounded-lg bg-blue-700 px-6 py-3 text-xs font-semibold text-white no-underline shadow-sm transition hover:bg-blue-800 max-md:hidden">{t("apply")}</Link>
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <h1 className="mb-5 text-xl font-bold text-slate-900 sm:text-2xl">{t("title")}</h1>
          <div className="grid grid-cols-2 gap-4 border-b border-slate-200 pb-5 lg:grid-cols-4">
            <div><p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400">{t("track")}</p><p className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Code2 size={14} className="text-blue-600"/>{t("web")}</p></div>
            <div><p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400">{t("location")}</p><p className="flex items-center gap-2 text-xs font-semibold text-slate-800"><MapPin size={14} className="text-blue-600"/>{t("cairo")}</p></div>
            <div><p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400">{t("applicationDeadline")}</p><p className="flex items-center gap-2 text-xs font-semibold text-slate-800"><CalendarDays size={14} className="text-blue-600"/>{internship.deadline || (isAr ? "30 يونيو 2026" : "June 30, 2026")}</p></div>
            <div><p className="mb-1 text-[10px] font-semibold tracking-wide text-slate-400">{t("startDateEndDate")}</p><p className="flex items-center gap-2 text-xs font-semibold italic text-slate-800"><CalendarRange size={14} className="text-blue-600"/>{internship.startDate || "1/7/2026"} – {internship.endDate || "1/8/2026"}</p></div>
          </div>

          <div className="grid gap-6 border-b border-slate-200 py-5 sm:gap-7 sm:py-6 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-800"><Layers size={18} className="text-blue-700"/>{t("availableTracks")}</h2>
              <div className="space-y-3">
                {tracks.map((track, trackIndex) => (
                  <div key={`${track.name}-${trackIndex}`} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3">
                    <span className="text-sm font-semibold italic text-slate-900">{t(track.name)}</span>
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700"><Users size={14} className="text-blue-600"/>{t("seats")}: {track.seats}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-slate-800"><Clock3 size={18} className="text-blue-700"/>{t("workingSchedule")}</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-[10px] font-medium text-slate-500">{t("dailyWorkingHours")}</p>
                  <p className="mt-2 text-sm font-bold text-slate-900">{t("hours120")}</p>
                </div>
                <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4">
                  <p className="text-[10px] font-medium text-slate-500">{t("dailyWorkingDays")}</p>
                  <p className="mt-2 text-sm font-bold text-slate-900">{t("days30")}</p>
                </div>
              </div>
            </div>
          </div>

          <p className="py-5 text-sm italic leading-7 text-slate-600">{t("description")}</p>

          <div className="grid gap-6 border-t border-slate-200 pt-5 sm:gap-7 lg:grid-cols-2">
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800"><ClipboardCheck size={17} className="text-blue-700"/>{t("requirements")}</h2>
              <div className="space-y-4">
                {requirements.map(([heading, description], reqIndex) => <div key={`${heading}-${reqIndex}`} className="flex gap-3"><CheckCircle2 size={17} className="mt-0.5 shrink-0 text-teal-700"/><div><h3 className="text-xs font-semibold text-slate-800">{heading}</h3><p className="mt-1 text-[11px] leading-5 text-slate-500">{description}</p></div></div>)}
              </div>
            </div>
            <div>
              <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800"><BookOpen size={17} className="text-blue-700"/>{t("entranceInfo")}</h2>
              <div className="rounded-xl border border-violet-100 bg-[#f7f5ff] p-4">
                <div className="flex gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-blue-700"><Timer size={19}/></span><div><h3 className="text-xs font-bold text-slate-800">{t("mandatoryAssessment")}</h3><p className="mt-1 text-[11px] leading-5 text-slate-500">{t("assessmentDesc")}</p></div></div>
                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-violet-200 pt-3"><div><p className="text-[10px] text-slate-500">{t("duration")}</p><p className="mt-1 flex items-center gap-1 text-xs font-semibold text-slate-800"><Clock3 size={13}/>{t("duration45")}</p></div><div><p className="text-[10px] text-slate-500">{t("timing")}</p><p className="mt-1 text-xs font-semibold text-slate-800">{t("afterReview")}</p></div></div>
                <p className="mt-3 border-t border-violet-200 pt-3 text-[10px] leading-5 text-slate-500">{t("personalizedLinkNote")}</p>
              </div>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-4 sm:px-6"><p className="text-[11px] italic text-slate-500">{t("officialNote")}</p><Link to={`/internship/${id}/apply`} className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-3 text-xs font-semibold text-white no-underline hover:bg-blue-800 max-md:hidden">{t("apply")} <ArrowUpRight size={14}/></Link></div>
      </article>

      {/* Phones: primary action stays reachable, floating just above the bottom tab bar. */}
      <div className="pointer-events-none fixed inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 md:hidden">
        <Link to={`/internship/${id}/apply`} className="pointer-events-auto flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-6 py-3.5 text-sm font-semibold text-white no-underline shadow-lg shadow-blue-900/25 active:bg-blue-800">{t("apply")} <ArrowUpRight size={16} className={isAr ? "-scale-x-100" : ""}/></Link>
      </div>
    </section>
  );
}
