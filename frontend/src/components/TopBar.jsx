import { ChevronRight, Clock, Cpu } from "lucide-react";

export default function TopBar({ title, subtitle, crumb, updatedAt, modelCount }) {
  return (
    <header className="sticky top-0 z-20 border-b border-[#E4EBF4] bg-mist/90 px-8 py-5 backdrop-blur">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <span className="text-teal">HydroML</span>
            <ChevronRight size={12} className="text-[#B9C6D6]" />
            <span>{crumb}</span>
          </div>
          <h1 className="text-[22px] font-extrabold leading-tight text-navy">{title}</h1>
          <p className="mt-0.5 text-[12.5px] text-muted">{subtitle}</p>
        </div>

        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4EBF4] bg-white px-3 py-1.5 text-[11px] font-semibold text-muted shadow-card">
            <Clock size={13} className="text-teal" />
            {updatedAt ? `Last updated ${updatedAt}` : "Awaiting sync"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-[11px] font-bold text-white shadow-card">
            <Cpu size={13} className="text-aqua" />
            {modelCount} Models Active
          </span>
        </div>
      </div>
    </header>
  );
}
