import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/apiClient";

export default function AccountRequests() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadRequests = useCallback(async () => {
    try {
      const result = await apiRequest("/api/college/account-requests");
      const data = result?.data || result;
      setRequests(Array.isArray(data.requests) ? data.requests : []);
      setError("");
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialLoad = window.setTimeout(loadRequests, 0);
    const timer = window.setInterval(loadRequests, 30000);
    return () => {
      window.clearTimeout(initialLoad);
      window.clearInterval(timer);
    };
  }, [loadRequests]);

  async function decide(request, decision) {
    const reason = decision === "reject"
      ? window.prompt("سبب الرفض (اختياري) / Rejection reason (optional):", "")
      : "";
    if (decision === "reject" && reason === null) return;

    setBusyId(request.id);
    setError("");
    try {
      await apiRequest(`/api/college/account-requests/${request.id}/${decision}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: reason || "" }),
      });
      await loadRequests();
    } catch (decisionError) {
      setError(decisionError.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-3 py-5 sm:px-5 sm:py-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">طلبات إنشاء الحسابات · Account Requests</h1>
          <p className="mt-1 text-slate-500">مراجعة طلبات التسجيل والتحقق من بيانات المتقدمين.</p>
        </div>
        <span className="rounded-full bg-amber-100 px-4 py-2 text-sm font-semibold text-amber-900" aria-live="polite">
          {requests.length} قيد المراجعة · pending
        </span>
      </header>

      {error && <p role="alert" className="mb-4 rounded-lg bg-red-50 p-3 text-red-700">{error}</p>}
      {loading ? (
        <p role="status">جارٍ تحميل الطلبات… · Loading requests…</p>
      ) : requests.length === 0 ? (
        <p className="rounded-xl border border-slate-200 p-6 text-slate-600">لا توجد طلبات معلقة حاليًا · No pending requests.</p>
      ) : (
        <div className="space-y-4">
          {requests.map((request) => (
            <article key={request.id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold">{request.full_name || request.name || "—"}</h2>
                  <p className="break-all text-slate-600">{request.email || "—"} · {request.role || "—"}</p>
                </div>
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
                  <button type="button" disabled={busyId === request.id} onClick={() => decide(request, "approve")} className="min-h-11 rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white disabled:opacity-50">
                    قبول وتفعيل · Approve
                  </button>
                  <button type="button" disabled={busyId === request.id} onClick={() => decide(request, "reject")} className="min-h-11 rounded-lg bg-rose-600 px-4 py-2 font-medium text-white disabled:opacity-50">
                    رفض · Reject
                  </button>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3">
                {Object.entries(request.metadata || {}).map(([key, value]) => (
                  <div key={key} className="rounded bg-slate-50 p-2">
                    <dt className="font-medium text-slate-500">{key.replaceAll("_", " ")}</dt>
                    <dd className="break-words text-slate-800">{String(value ?? "—")}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
