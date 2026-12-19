import { useEffect, useState } from "react";
import { Clock3, MapPin } from "lucide-react";
import { useI18n } from "../useI18n";
import DetailModal from "../Component/DetailModal";
import { loadState } from "../data/localStore";
import { apiRequest } from "../services/apiClient";
import { EmptyState, ErrorState, LoadingState } from "../Component/StateComponents";

// Backend shape (GET /api/applications/mine) -> the shape this page renders.
function mapApplication(item) {
  return {
    id: item.id,
    title: item.opportunity?.title || item.trackTitle || "—",
    track: item.trackTitle,
    status: item.status,
    submittedAt: item.timeline?.[0]?.at,
  };
}

export default function Applications() {
  const { t } = useI18n();
  const [detail, setDetail] = useState(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [apiApplications, setApiApplications] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("/api/applications/mine")
      .then((response) => {
        if (active) setApiApplications((response.data || []).map(mapApplication));
      })
      .catch((error) => {
        if (active) setApiError(error.message || "Unable to load applications.");
      })
      .finally(() => {
        if (active) setApiLoading(false);
      });
    return () => { active = false; };
  }, []);

  const allApplications = (apiApplications || loadState().applications || []).map((item) => ({
    ...item,
    id: item.id || item.internshipId,
    organization: item.organization || "Information Technology Institute",
    shortName: item.shortName || "ITI",
    track: item.track || "Web Development",
    location: item.location || "Cairo / Hybrid",
    date: item.date || (item.submittedAt ? new Date(item.submittedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }) : "—"),
  }));

  return (
    <section className="mx-auto max-w-6xl">
      <h1 className="mb-4 text-xs font-medium uppercase tracking-wider text-slate-400 sm:mb-6">
        {t("applications")}
      </h1>

      <div className="space-y-3">
        {apiLoading && <LoadingState label={t("loading")} />}
        {!apiLoading && apiError && <ErrorState message={apiError} />}
        {!apiLoading && !apiError && allApplications.length === 0 && <EmptyState title={t("noResults")} />}
        {allApplications.map((app) => (
          <article
            key={app.id}
            className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start gap-3 sm:flex-nowrap sm:gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white text-xs font-bold">
                {app.shortName}
              </div>
              <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
                <span className="text-xs text-slate-500 block mb-0.5">
                  {app.organization}
                </span>
                <h3 className="mb-1 text-base font-bold text-slate-900 sm:text-lg">
                  {app.title}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] font-medium text-slate-400">
                      {t("track")}
                    </span>
                    <p className="font-semibold text-slate-800">{app.track}</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <MapPin size={12} className="text-slate-400" />
                    <span className="font-semibold text-slate-800">
                      {app.location}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock3 size={12} className="text-slate-400" />
                    <span className="text-[10px] font-medium text-slate-400">{t("registrationDate")}</span>
                    <span className="font-semibold text-slate-800">{app.date}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDetail(app)}
                className="w-full shrink-0 self-start rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-50 sm:w-auto sm:py-2"
              >
                {t("viewDetails")}
              </button>
            </div>
          </article>
        ))}
      </div>

      <DetailModal open={Boolean(detail)} title={t("applicationDetails")} onClose={() => setDetail(null)}>
        {detail && (
          <>
            <p className="text-base font-semibold text-slate-900">{detail.title}</p>
            <p className="text-sm text-slate-500">{detail.organization}</p>
            <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-xs sm:grid-cols-2 [&>span]:break-words">
              <span><strong className="text-slate-800">{t("track")}:</strong> {detail.track}</span>
              <span><strong className="text-slate-800">{t("location")}:</strong> {detail.location}</span>
              <span><strong className="text-slate-800">{t("registrationDate")}:</strong> {detail.date}</span>
              <span><strong className="text-slate-800">{t("status")}:</strong> {detail.status || t("submitted")}</span>
              {detail.cv && <span className="sm:col-span-2"><strong className="text-slate-800">{t("cvSelected")}:</strong> {detail.cv}</span>}
              {detail.statement && <span className="sm:col-span-2"><strong className="text-slate-800">{t("personalStatement")}:</strong> {detail.statement}</span>}
            </div>
          </>
        )}
      </DetailModal>
    </section>
  );
}
