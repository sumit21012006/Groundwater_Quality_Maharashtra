import { useMemo, useState } from "react";
import {
  ArrowDownUp,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Mountain,
  Search,
  ShieldCheck,
  Siren,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  ErrorState,
  KpiCard,
  SectionCard,
  StatusBadge,
} from "../components/Ui.jsx";
import { chartAxis, chartTooltipStyle, PALETTE, priorityStyle } from "../lib/theme.js";
import { asPct, fmt, fmtInt, pctText, round } from "../lib/format.js";
import { BIS_HARDNESS } from "../lib/theme.js";

const COLUMNS = [
  { key: "rank", label: "Rank", numeric: true, render: (d) => `#${d.rank ?? "—"}` },
  { key: "district", label: "District", render: (d) => d.district },
  {
    key: "mean_hardness",
    label: "Hardness (mg/L)",
    numeric: true,
    render: (d) => <span className="font-semibold">{fmt(d.mean_hardness, 0)}</span>,
  },
  { key: "mean_tds", label: "TDS (mg/L)", numeric: true, render: (d) => fmt(d.mean_tds, 0) },
  { key: "mean_ec", label: "EC (µS/cm)", numeric: true, render: (d) => fmt(d.mean_ec, 0) },
  { key: "mean_ph", label: "pH", numeric: true, render: (d) => fmt(d.mean_ph, 2) },
  {
    key: "potable_rate",
    label: "Potability %",
    numeric: true,
    render: (d) => {
      const p = asPct(d.potable_rate);
      return (
        <span
          className={
            p !== null && p >= 60
              ? "font-semibold text-success"
              : p !== null && p >= 30
              ? "font-semibold text-[#B97A1E]"
              : "font-semibold text-danger"
          }
        >
          {pctText(d.potable_rate, 1)}
        </span>
      );
    },
  },
  {
    key: "lime_kg_per_mld",
    label: "Lime (kg/MLD)",
    numeric: true,
    render: (d) => fmt(d.lime_kg_per_mld, 1),
  },
  {
    key: "priority",
    label: "Status",
    render: (d) => <StatusBadge priority={d.priority} label={d.priority_label} />,
  },
];

function SortHeader({ col, sort, onSort }) {
  const active = sort.key === col.key;
  return (
    <th
      className={`th ${col.numeric ? "text-right" : ""} ${active ? "text-teal" : ""}`}
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
    >
      <button
        type="button"
        onClick={() => onSort(col.key)}
        className={`inline-flex items-center gap-1 transition hover:text-navy ${
          col.numeric ? "flex-row-reverse" : ""
        }`}
      >
        {col.label}
        {active ? (
          <ArrowUp
            size={11}
            className={`transition-transform ${sort.dir === "desc" ? "rotate-180" : ""}`}
          />
        ) : (
          <ArrowDownUp size={11} className="opacity-30" />
        )}
      </button>
    </th>
  );
}

export default function CommandCenter({ overview, loading, error, onRetry, onSelectDistrict }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "rank", dir: "asc" });

  const districts = overview?.districts || [];
  const metrics = overview?.metrics || {};
  const top10 = overview?.top10 || [];

  const handleSort = (key) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "district" ? "asc" : "asc" }
    );
  };

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? districts.filter((d) => String(d.district || "").toLowerCase().includes(q))
      : districts;

    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const av = a[sort.key];
      const bv = b[sort.key];
      if (typeof av === "string" || typeof bv === "string") {
        return String(av ?? "").localeCompare(String(bv ?? "")) * dir;
      }
      return ((av ?? 0) - (bv ?? 0)) * dir;
    });
  }, [districts, query, sort]);

  const chartData = useMemo(
    () =>
      [...top10]
        .sort((a, b) => (b.mean_hardness ?? 0) - (a.mean_hardness ?? 0))
        .map((d) => ({
          ...d,
          name: d.district,
          fill: priorityStyle(d.priority).bar,
        })),
    [top10]
  );

  // --- Lime dosing simulator ---
  const rankedDistricts = useMemo(
    () => [...districts].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)),
    [districts]
  );
  const [mld, setMld] = useState(50);
  const [simDistrict, setSimDistrict] = useState("");

  const activeSim = useMemo(() => {
    if (!rankedDistricts.length) return null;
    return (
      rankedDistricts.find((d) => d.district === simDistrict) || rankedDistricts[0]
    );
  }, [rankedDistricts, simDistrict]);

  const simHardness = activeSim?.mean_hardness ?? 0;
  const limeKgPerKL = Math.max(0, simHardness - BIS_HARDNESS) * 0.74;
  const limeTonnesPerDay = (limeKgPerKL * mld * 1000) / 1000;

  if (error && !overview) {
    return (
      <div className="card card-pad">
        <ErrorState
          title="State dataset unavailable"
          message={`${error} The command center needs GET /api/overview from the FastAPI backend.`}
          onRetry={onRetry}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          loading={loading}
          icon={Mountain}
          accent={PALETTE.teal}
          label="Wells Monitored"
          value={fmtInt(metrics.total_wells)}
          sub={`Across ${fmtInt(metrics.total_districts ?? 35)} districts · CGWB network`}
        />
        <KpiCard
          loading={loading}
          icon={Siren}
          accent={PALETTE.danger}
          label="Critical Districts"
          value={fmtInt(metrics.critical_count)}
          sub={`${fmtInt(metrics.high_count)} high-priority · ${fmtInt(
            metrics.compliant_count
          )} compliant`}
        />
        <KpiCard
          loading={loading}
          icon={ShieldCheck}
          accent={PALETTE.success}
          label="State Potability"
          value={pctText(metrics.state_potable_pct, 1)}
          sub="Mean BIS 10500:2012 compliance rate"
        />
        <KpiCard
          loading={loading}
          icon={FlaskConical}
          accent={PALETTE.warn}
          label="Daily Lime Need"
          value={`${fmt(metrics.daily_state_lime_tonnes, 1)} t`}
          sub={`Avg hardness ${fmt(metrics.state_avg_hardness, 0)} mg/L · TDS ${fmt(
            metrics.state_avg_tds,
            0
          )} mg/L`}
        />
      </div>

      {/* District table */}
      <SectionCard
        title="District Priority Register"
        subtitle="All monitored districts ranked by mean groundwater hardness against BIS 10500:2012"
        right={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search district…"
                className="input w-56 pl-8"
                aria-label="Search districts"
              />
            </div>
            <div className="relative">
              <select
                value={`${sort.key}:${sort.dir}`}
                onChange={(e) => {
                  const [key, dir] = e.target.value.split(":");
                  setSort({ key, dir });
                }}
                className="input w-48 appearance-none pr-8 text-xs font-medium"
                aria-label="Sort districts"
              >
                <option value="rank:asc">Sort: Priority rank</option>
                <option value="district:asc">Sort: District A–Z</option>
                <option value="mean_hardness:desc">Sort: Hardness (high)</option>
                <option value="mean_tds:desc">Sort: TDS (high)</option>
                <option value="potable_rate:asc">Sort: Potability (low)</option>
                <option value="lime_kg_per_mld:desc">Sort: Lime dose (high)</option>
              </select>
              <ChevronDown
                size={14}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
              />
            </div>
          </div>
        }
        bodyClass=""
      >
        {loading ? (
          <div className="space-y-2 p-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="skeleton h-9 w-full" />
            ))}
          </div>
        ) : (
          <>
            <div className="max-h-[440px] overflow-auto">
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-white shadow-[0_1px_0_#E4EBF4]">
                  <tr>
                    {COLUMNS.map((col) => (
                      <SortHeader key={col.key} col={col} sort={sort} onSort={handleSort} />
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d, i) => (
                    <tr
                      key={d.district}
                      onClick={() => onSelectDistrict(d.district)}
                      className={`cursor-pointer border-b border-[#F0F4F9] transition hover:bg-teal/[0.04] ${
                        i % 2 === 1 ? "bg-[#FAFCFE]" : "bg-white"
                      }`}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") onSelectDistrict(d.district);
                      }}
                    >
                      {COLUMNS.map((col) => (
                        <td
                          key={col.key}
                          className={`td num ${col.numeric ? "text-right" : ""}`}
                        >
                          {col.key === "district" ? (
                            <span className="inline-flex items-center gap-1 font-semibold text-navy">
                              {d.district}
                              <ChevronRight size={13} className="text-teal/60" />
                            </span>
                          ) : (
                            col.render(d)
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                  {rows.length === 0 ? (
                    <tr>
                      <td className="td py-8 text-center text-muted" colSpan={COLUMNS.length}>
                        No district matches “{query}”.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#EDF2F8] px-5 py-3 text-[11px] text-muted">
              <span>
                Showing <strong className="text-ink">{rows.length}</strong> of{" "}
                {districts.length} districts · click any row for the district profile
              </span>
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-2 w-2 rounded-full bg-danger" /> Critical
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-2 w-2 rounded-full bg-warn" /> High
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="h-2 w-2 rounded-full bg-success" /> Compliant
                </span>
              </span>
            </div>
          </>
        )}
      </SectionCard>

      {/* Chart + simulator */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Top 10 Districts — Hardness vs BIS 10500:2012 Limit"
          subtitle="Mean calcium carbonate hardness (mg/L); dashed line marks the 300 mg/L permissible limit"
          bodyClass="px-5 pb-5 pt-4"
        >
          {loading ? (
            <div className="skeleton h-[340px] w-full" />
          ) : chartData.length ? (
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartData}
                  layout="vertical"
                  margin={{ top: 4, right: 56, bottom: 4, left: 8 }}
                  barCategoryGap={8}
                >
                  <CartesianGrid horizontal={false} stroke={PALETTE.grid} />
                  <XAxis
                    type="number"
                    tick={chartAxis.tick}
                    axisLine={chartAxis.axisLine}
                    tickLine={false}
                    domain={[0, 600]}
                    label={{
                      value: "Hardness (mg/L as CaCO₃)",
                      position: "insideBottom",
                      offset: -2,
                      fill: PALETTE.muted,
                      fontSize: 11,
                    }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={92}
                    tick={{ fill: PALETTE.ink, fontSize: 11.5, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    {...chartTooltipStyle}
                    formatter={(v) => [`${fmt(v, 0)} mg/L`, "Mean hardness"]}
                  />
                  <ReferenceLine
                    x={BIS_HARDNESS}
                    stroke={PALETTE.navy}
                    strokeDasharray="5 4"
                    strokeWidth={1.5}
                    label={{
                      value: "BIS 300",
                      position: "top",
                      fill: PALETTE.navy,
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                  <Bar dataKey="mean_hardness" radius={[0, 4, 4, 0]} barSize={18}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <ErrorState
              title="No ranking data"
              message="GET /api/overview did not return a top10 array."
              onRetry={onRetry}
            />
          )}
        </SectionCard>

        <SectionCard
          title="Lime Dosing Simulator"
          subtitle="Softening reagent demand for a treatment plant"
          bodyClass="space-y-5 p-5"
        >
          <div>
            <label className="label" htmlFor="sim-district">
              Source district
            </label>
            <select
              id="sim-district"
              value={activeSim?.district || ""}
              onChange={(e) => setSimDistrict(e.target.value)}
              disabled={!rankedDistricts.length}
              className="input mt-1.5 font-medium"
            >
              {rankedDistricts.map((d) => (
                <option key={d.district} value={d.district}>
                  {d.district} — {fmt(d.mean_hardness, 0)} mg/L
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-end justify-between">
              <label className="label" htmlFor="sim-mld">
                Treatment plant capacity
              </label>
              <span className="num text-sm font-bold text-teal">{mld} MLD</span>
            </div>
            <input
              id="sim-mld"
              type="range"
              min={1}
              max={1000}
              step={1}
              value={mld}
              onChange={(e) => setMld(Number(e.target.value))}
              className="mt-3 w-full"
              aria-label="Treatment plant capacity in MLD"
            />
            <div className="mt-1 flex justify-between text-[10px] text-muted">
              <span>1 MLD</span>
              <span>1,000 MLD</span>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4EBF4] bg-mist p-4">
            <p className="label">Required lime dose</p>
            <p className="num mt-1 text-[34px] font-extrabold leading-none text-navy">
              {fmt(limeTonnesPerDay, 2)}
              <span className="ml-1 text-base font-bold text-muted">t/day</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink/80">
              Lime required for a <strong>{mld} MLD</strong> plant treating{" "}
              <strong>{activeSim?.district || "—"}</strong> water at{" "}
              <strong>{fmt(simHardness, 0)} mg/L</strong> hardness.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-white px-3 py-2">
                <p className="text-muted">Dose per kL</p>
                <p className="num font-bold text-ink">{fmt(limeKgPerKL, 2)} kg/kL</p>
              </div>
              <div className="rounded-lg bg-white px-3 py-2">
                <p className="text-muted">Excess hardness</p>
                <p className="num font-bold text-ink">
                  {fmt(Math.max(0, simHardness - BIS_HARDNESS), 0)} mg/L
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-lg bg-[#163A5F]/[0.04] px-3 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted">
              Formula
            </p>
            <code className="mt-1 block font-mono text-[11px] leading-relaxed text-navy">
              Lime (kg) = max(0, hardness − 300) × 0.74
            </code>
            <p className="mt-1 text-[10.5px] text-muted">
              tonnes/day = dose (kg/kL) × plant capacity (MLD) · Ca(OH)₂ softening
            </p>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
