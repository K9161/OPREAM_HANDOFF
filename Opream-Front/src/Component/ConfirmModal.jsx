import { AlertTriangle } from "lucide-react";
import { useI18n } from "../useI18n";

// Reusable confirmation dialog used for logout, application submission and withdrawal.
export default function ConfirmModal({ open, title, body, confirmLabel, confirmDisabled = false, onConfirm, onCancel, danger = false, centered = false, children }) {
  const { t } = useI18n();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
        <div className={centered ? "text-center" : "flex gap-4"}>
          {!centered && (
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${danger ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-700"}`}>
              <AlertTriangle size={20} />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {body && <p className={`mt-2 text-sm leading-6 text-slate-600 ${centered ? "font-semibold text-slate-800" : ""}`}>{body}</p>}
            {children}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onCancel} className="w-full rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 sm:w-auto">
            {t("cancel")}
          </button>
          <button type="button" disabled={confirmDisabled} onClick={onConfirm} className={`w-full rounded-lg px-5 py-2.5 text-sm font-semibold text-white transition sm:w-auto disabled:cursor-not-allowed disabled:opacity-50 ${danger ? "bg-rose-700 hover:bg-rose-800" : "bg-blue-700 hover:bg-blue-800"}`}>
            {confirmLabel || t("confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}
