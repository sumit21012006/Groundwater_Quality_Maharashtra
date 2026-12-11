import { AlertTriangle, Terminal } from "lucide-react";

export default function OfflineBanner({ onRetry, retrying }) {
  return (
    <div className="mb-5 flex flex-wrap items-start gap-3 rounded-card border border-danger/25 bg-danger/5 px-5 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-danger/10 text-danger">
        <AlertTriangle size={18} />
      </span>
      <div className="min-w-[240px] flex-1">
        <p className="text-sm font-bold text-[#B23F3F]">
          Backend Offline — data cannot be loaded
        </p>
        <p className="mt-1 text-xs leading-relaxed text-[#97605F]">
          HydroML could not reach the FastAPI service at{" "}
          <code className="rounded bg-white px-1 py-0.5 font-mono text-[11px] text-ink">
            http://127.0.0.1:8000
          </code>
          . Start it from the backend directory, then retry.
        </p>
        <div className="mt-2 inline-flex items-center gap-2 rounded-md bg-[#1C2B3A] px-2.5 py-1.5 font-mono text-[11px] text-[#B8F0E2]">
          <Terminal size={12} />
          uvicorn main:app --reload --port 8000
        </div>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="rounded-lg border border-danger/30 bg-white px-3.5 py-2 text-xs font-bold text-[#B23F3F] transition hover:bg-danger/5 disabled:opacity-60"
      >
        {retrying ? "Checking…" : "Retry connection"}
      </button>
    </div>
  );
}
