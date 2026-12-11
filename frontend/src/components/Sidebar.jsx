import { BarChart3, Bot, Droplet, Landmark, Map, ShieldAlert } from "lucide-react";

export const NAV_ITEMS = [
  { id: "overview", label: "Government Command Center", icon: Landmark },
  { id: "district", label: "District Intelligence", icon: Map },
  { id: "ml", label: "ML Testing Terminal", icon: Bot },
  { id: "gallery", label: "ML Diagnostics Gallery", icon: BarChart3 },
];

export default function Sidebar({ page, onNavigate, health, wellCount }) {
  const online = health.status === "online";

  return (
    <aside className="fixed inset-y-0 left-0 z-30 flex w-[240px] flex-col bg-navy text-white">
      <div className="border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-aqua/15 text-aqua">
            <Droplet size={18} strokeWidth={2.4} />
          </span>
          <span className="text-lg font-extrabold tracking-tight">
            Hydro<span className="text-aqua">ML</span>
          </span>
        </div>
        <p className="mt-2 text-[11px] leading-snug text-white/55">
          Maharashtra Groundwater Platform
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
          Intelligence
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? "page" : undefined}
              className={`group relative flex w-full items-start gap-2.5 rounded-lg px-3 py-2.5 text-left text-[12.5px] font-medium leading-snug transition ${
                active
                  ? "bg-aqua/10 text-white"
                  : "text-white/65 hover:bg-white/5 hover:text-white"
              }`}
            >
              <span
                className={`absolute left-0 top-1/2 h-7 w-[3px] -translate-y-1/2 rounded-r ${
                  active ? "bg-aqua" : "bg-transparent"
                }`}
              />
              <Icon
                size={16}
                className={`mt-0.5 shrink-0 ${active ? "text-aqua" : "text-white/50"}`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="space-y-3 border-t border-white/10 px-4 py-4 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-white/45">Backend</span>
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                health.status === "checking"
                  ? "bg-warn"
                  : online
                  ? "animate-pulse bg-aqua"
                  : "bg-danger"
              }`}
            />
            {health.status === "checking" ? "CHECKING" : online ? "ONLINE" : "OFFLINE"}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/45">Regulatory</span>
          <span className="rounded border border-white/15 px-1.5 py-0.5 font-semibold text-white/85">
            BIS 10500:2012
          </span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-white/45">Data</span>
          <span className="font-semibold text-white/85">
            {wellCount ? `${Number(wellCount).toLocaleString("en-IN")} CGWB Wells` : "CGWB Wells"}
          </span>
        </div>
        <div className="flex items-start gap-1.5 rounded-lg bg-danger/15 px-2.5 py-2 text-[10.5px] font-medium leading-snug text-[#FFC7C7]">
          <ShieldAlert size={13} className="mt-0.5 shrink-0" />
          <span>No Random Forest used — coursework constraint</span>
        </div>
        <p className="text-[10px] leading-relaxed text-white/30">
          HydroML v1.0 · Groundwater Quality Division
        </p>
      </div>
    </aside>
  );
}
