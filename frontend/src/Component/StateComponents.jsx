export function LoadingState({ label = "Loading..." }) {
  return (
    <div className="flex min-h-40 items-center justify-center rounded-2xl border border-slate-200 bg-white" role="status" aria-live="polite">
      <span className="text-sm font-medium text-slate-500">{label}</span>
    </div>
  );
}

export function EmptyState({ title = "No data available", description }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
      <p className="text-sm font-bold text-slate-700">{title}</p>
      {description && <p className="mt-2 text-xs text-slate-500">{description}</p>}
    </div>
  );
}

export function ErrorState({ message = "Unable to load data.", retryLabel = "Try again", onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4">
      <p className="text-sm font-semibold text-red-700">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-3 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100">
          {retryLabel}
        </button>
      )}
    </div>
  );
}
