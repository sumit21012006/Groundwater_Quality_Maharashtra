import { AlertTriangle, Droplets, Loader2, RefreshCw } from "lucide-react";
import { priorityStyle } from "../lib/theme.js";

export function KpiCard({ icon: Icon, value, label, sub, accent = "#087E8B", loading }) {
  return (
    <div className="card card-pad relative overflow-hidden">
      <span
        className="absolute left-0 top-0 h-full w-1"
        style={{ backgroundColor: accent }}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="label">{label}</p>
          {loading ? (
            <div className="skeleton mt-3 h-9 w-28" />
          ) : (
            <p className="num mt-2 text-[30px] font-extrabold leading-none text-ink">
              {value}
            </p>
          )}
          {sub ? <p className="mt-2 text-xs text-muted">{sub}</p> : null}
        </div>
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}14`, color: accent }}
        >
          <Icon size={20} strokeWidth={2} />
        </span>
      </div>
    </div>
  );
}

export function StatusBadge({ priority, label }) {
  const s = priorityStyle(priority);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] ring-1 ${s.bg} ${s.text} ${s.ring}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {label || String(priority || "—").toUpperCase()}
    </span>
  );
}

export function SectionCard({ title, subtitle, right, children, className = "", bodyClass = "" }) {
  return (
    <section className={`card overflow-hidden ${className}`}>
      {title ? (
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[#EDF2F8] px-5 py-4">
          <div>
            <h2 className="text-[15px] font-bold text-navy">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-muted">{subtitle}</p> : null}
          </div>
          {right}
        </header>
      ) : null}
      <div className={bodyClass || "p-5"}>{children}</div>
    </section>
  );
}

export function Spinner({ size = 16, className = "" }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function LoadingBlock({ label = "Loading data…", rows = 3 }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-medium text-muted">
        <Spinner /> {label}
      </div>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="skeleton h-10 w-full" />
      ))}
    </div>
  );
}

export function ErrorState({ message, onRetry, title = "Unable to load this section" }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[#D9E3EF] bg-mist/60 px-6 py-10 text-center">
      <AlertTriangle size={22} className="text-warn" />
      <div>
        <p className="text-sm font-semibold text-ink">{title}</p>
        <p className="mt-1 max-w-md text-xs text-muted">{message}</p>
      </div>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E3EF] bg-white px-3 py-1.5 text-xs font-semibold text-navy transition hover:border-teal hover:text-teal"
        >
          <RefreshCw size={13} /> Retry
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({ title, message, icon: Icon = Droplets }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[#D9E3EF] bg-mist/60 px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-teal shadow-card">
        <Icon size={20} />
      </span>
      <p className="text-sm font-semibold text-ink">{title}</p>
      {message ? <p className="max-w-sm text-xs text-muted">{message}</p> : null}
    </div>
  );
}

export function ProgressBar({ value, color = "#087E8B", track = "#EAF0F7", height = 8 }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="w-full overflow-hidden rounded-full"
      style={{ backgroundColor: track, height }}
    >
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}
