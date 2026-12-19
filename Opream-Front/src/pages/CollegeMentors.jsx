import { useEffect, useState } from "react";
import { Search, UserRoundCog } from "lucide-react";
import { apiRequest } from "../services/apiClient";
import { EmptyState, ErrorState, LoadingState } from "../Component/StateComponents";
import { useI18n } from "../useI18n";

export default function CollegeMentors() {
  const { language } = useI18n();
  const ar = language === "ar";
  const [mentors, setMentors] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState(null);

  async function loadMentors(search = "") {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("q", search.trim());
      const response = await apiRequest(`/api/mentors${params.size ? `?${params}` : ""}`);
      setMentors(response.data || []);
    } catch (requestError) {
      setError(requestError.message || "Unable to load mentors.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    apiRequest("/api/mentors")
      .then((response) => { if (active) setMentors(response.data || []); })
      .catch((requestError) => { if (active) setError(requestError.message || "Unable to load mentors."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function toggleStatus(mentor) {
    setSavingId(mentor.id);
    setError("");
    try {
      const status = mentor.status === "active" ? "inactive" : "active";
      const response = await apiRequest(`/api/mentors/${mentor.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setMentors((rows) => rows.map((row) => row.id === mentor.id ? response.data : row));
    } catch (requestError) {
      setError(requestError.message || "Unable to update mentor status.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section className="mx-auto max-w-6xl space-y-5">
      <header>
        <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700"><UserRoundCog size={16} />{ar ? "إدارة الكلية" : "College Administration"}</p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{ar ? "إدارة الموجهين" : "Mentor Management"}</h1>
        <p className="mt-2 text-sm text-slate-500">{ar ? "إدارة حسابات الموجهين وحالة الوصول الخاصة بهم." : "Review mentor accounts and manage their access status."}</p>
      </header>

      <form onSubmit={(event) => { event.preventDefault(); loadMentors(query); }} className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <Search size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={ar ? "ابحث بالاسم أو البريد..." : "Search by name or email..."} className="min-h-11 w-full rounded-xl border border-slate-200 bg-white ps-10 pe-3 text-sm" />
        </label>
        <button className="min-h-11 rounded-xl bg-blue-700 px-4 text-sm font-bold text-white sm:px-5">{ar ? "بحث" : "Search"}</button>
      </form>

      {loading && <LoadingState label={ar ? "جارٍ تحميل الموجهين..." : "Loading mentors..."} />}
      {!loading && error && <ErrorState message={error} onRetry={() => loadMentors(query)} retryLabel={ar ? "إعادة المحاولة" : "Retry"} />}
      {!loading && !error && !mentors.length && <EmptyState title={ar ? "لا توجد حسابات موجهين" : "No mentor accounts found"} />}

      {!loading && !error && mentors.length > 0 && (
        <>
        <ul className="space-y-2 md:hidden">
          {mentors.map((mentor) => (
            <li key={mentor.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800">{mentor.name || mentor.fullName || mentor.email}</p>
                  <p className="break-all text-xs text-slate-500">{mentor.email}</p>
                </div>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${mentor.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{mentor.status}</span>
              </div>
              <button type="button" disabled={savingId === mentor.id} onClick={() => toggleStatus(mentor)} className="mt-3 min-h-11 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
                {savingId === mentor.id ? (ar ? "جارٍ الحفظ..." : "Saving...") : mentor.status === "active" ? (ar ? "إيقاف الحساب" : "Deactivate") : (ar ? "تفعيل الحساب" : "Activate")}
              </button>
            </li>
          ))}
        </ul>
        <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white md:block">
          <table className="w-full min-w-[600px] text-start">
            <thead className="bg-slate-50 text-xs font-bold text-slate-600">
              <tr><th className="px-4 py-3 text-start">{ar ? "الموجه" : "Mentor"}</th><th className="px-4 py-3 text-start">{ar ? "الحالة" : "Status"}</th><th className="px-4 py-3 text-end">{ar ? "الإجراء" : "Action"}</th></tr>
            </thead>
            <tbody>
              {mentors.map((mentor) => (
                <tr key={mentor.id} className="border-t border-slate-100">
                  <td className="px-4 py-4">
                    <span className="block text-sm font-semibold text-slate-800">{mentor.name || mentor.fullName || mentor.email}</span>
                    <span className="text-xs text-slate-500">{mentor.email}</span>
                  </td>
                  <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${mentor.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{mentor.status}</span></td>
                  <td className="px-4 py-4 text-end">
                    <button type="button" disabled={savingId === mentor.id} onClick={() => toggleStatus(mentor)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
                      {savingId === mentor.id ? (ar ? "جارٍ الحفظ..." : "Saving...") : mentor.status === "active" ? (ar ? "إيقاف الحساب" : "Deactivate") : (ar ? "تفعيل الحساب" : "Activate")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
