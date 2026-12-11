import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Droplets,
  Filter,
  MapPin,
  RotateCcw,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ErrorState, KpiCard, SectionCard } from "../components/Ui.jsx";
import { getJSON } from "../lib/api.js";
import { fmt } from "../lib/format.js";
import { BIS_HARDNESS, BIS_TDS, chartAxis, chartTooltipStyle, PALETTE } from "../lib/theme.js";

const YEARS = Array.from({ length: 25 }, (_, i) => 2000 + i);

export default function HistoricalBI({ districts }) {
  const [district, setDistrict] = useState("ALL");
  const [cluster, setCluster] = useState("ALL");
  const [yearFrom, setYearFrom] = useState(2000);
  const [yearTo, setYearTo] = useState(2024);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadBi = useCallback(async (dist, cl, yf, yt) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        year_from: String(Math.min(yf, yt)),
        year_to: String(Math.max(yf, yt)),
      });
      if (dist !== "ALL") params.set("district", dist);
      if (cl !== "ALL") params.set("cluster", cl);
      const res = await getJSON(`/api/bi-analytics?${params.toString()}`);
      setData(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBi(district, cluster, yearFrom, yearTo);
  }, [district, cluster, yearFrom, yearTo, loadBi]);

  const resetFilters = () => {
    setDistrict("ALL");
    setCluster("ALL");
    setYearFrom(2000);
    setYearTo(2024);
  };

  const kpis = data?.kpis || {};
  const yearly = data?.yearly_trend || [];
  const wqi = data?.wqi_breakdown || [];
  const clusters = data?.cluster_breakdown || [];
  const irrigation = data?.irrigation_breakdown || [];
  const purifier = data?.purifier_breakdown || [];
  const distComp = data?.district_comparison || [];
  const stations = data?.station_table || [];

  return (
    <div className="space-y-6">
      {/* Interactive BI Slicers */}
      <div className="card card-pad space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal/10 text-teal">
              <Filter size={16} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-navy">Interactive BI Slicers (2000–2024)</h2>
              <p className="text-[11px] text-muted">
                Slice all 18,249 CGWB samples across years, districts, and K-Means aquifer clusters
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#DCE5F0] bg-mist px-3 py-1.5 text-xs font-semibold text-navy hover:border-teal hover:text-teal"
          >
            <RotateCcw size={12} /> Reset Slicers
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="label" htmlFor="bi-dist">
              District
            </label>
            <select
              id="bi-dist"
              value={district}
              onChange={(e) => setDistrict(e.target.value)}
              className="input mt-1 text-xs font-semibold"
            >
              <option value="ALL">All 35 Districts (Statewide)</option>
              {(districts || [])
                .slice()
                .sort((a, b) => a.district.localeCompare(b.district))
                .map((d) => (
                  <option key={d.district} value={d.district}>
                    {d.district}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="bi-cluster">
              Aquifer Facies (K-Means)
            </label>
            <select
              id="bi-cluster"
              value={cluster}
              onChange={(e) => setCluster(e.target.value)}
              className="input mt-1 text-xs font-semibold"
            >
              <option value="ALL">All 3 Aquifer Clusters</option>
              <option value="0">Pristine Soft Aquifer</option>
              <option value="2">Deccan Basalt Hardwater</option>
              <option value="1">Hyper-Mineralized Saline</option>
            </select>
          </div>

          <div>
            <label className="label" htmlFor="bi-yfrom">
              From Year
            </label>
            <select
              id="bi-yfrom"
              value={yearFrom}
              onChange={(e) => setYearFrom(Number(e.target.value))}
              className="input mt-1 num text-xs font-semibold"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="bi-yto">
              To Year
            </label>
            <select
              id="bi-yto"
              value={yearTo}
              onChange={(e) => setYearTo(Number(e.target.value))}
              className="input mt-1 num text-xs font-semibold"
            >
              {YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {error ? <ErrorState message={error} onRetry={() => loadBi(district, cluster, yearFrom, yearTo)} /> : null}

      {/* KPI Scorecards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          icon={Calendar}
          label="Filtered Samples"
          value={fmt(kpis.total_samples, 0)}
          sub={`${Math.min(yearFrom, yearTo)}–${Math.max(yearFrom, yearTo)} window`}
          accent={PALETTE.navy}
          loading={loading}
        />
        <KpiCard
          icon={MapPin}
          label="Monitoring Wells"
          value={fmt(kpis.unique_stations, 0)}
          sub="Unique CGWB stations"
          accent={PALETTE.teal}
          loading={loading}
        />
        <KpiCard
          icon={Droplets}
          label="Avg Hardness"
          value={`${fmt(kpis.avg_hardness, 0)} mg/L`}
          sub="BIS limit: 300 mg/L"
          accent={kpis.avg_hardness > 300 ? PALETTE.danger : PALETTE.success}
          loading={loading}
        />
        <KpiCard
          icon={TrendingUp}
          label="Avg TDS"
          value={`${fmt(kpis.avg_tds, 0)} mg/L`}
          sub="Desirable: 500 mg/L"
          accent={kpis.avg_tds > 500 ? PALETTE.warn : PALETTE.success}
          loading={loading}
        />
        <KpiCard
          icon={ShieldCheck}
          label="Potability Rate"
          value={`${fmt(kpis.potable_pct, 1)}%`}
          sub={`Mean WQI: ${fmt(kpis.avg_wqi, 1)}`}
          accent={kpis.potable_pct >= 60 ? PALETTE.success : PALETTE.danger}
          loading={loading}
        />
      </div>

      {/* 25-Year Trend + WQI Grade Breakdown */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Longitudinal Water Quality Trend (2000–2024)"
          subtitle="Tracks whether average TDS and Hardness are improving or degrading over 25 years"
          bodyClass="px-5 pb-5 pt-4"
        >
          {loading ? (
            <div className="skeleton h-[320px] w-full" />
          ) : (
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={yearly} margin={{ top: 10, right: 20, bottom: 8, left: 4 }}>
                  <CartesianGrid stroke={PALETTE.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="year" tick={chartAxis.tick} axisLine={chartAxis.axisLine} tickLine={false} />
                  <YAxis tick={chartAxis.tick} axisLine={chartAxis.axisLine} tickLine={false} />
                  <Tooltip {...chartTooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <ReferenceLine
                    y={BIS_HARDNESS}
                    stroke={PALETTE.danger}
                    strokeDasharray="4 4"
                    label={{ value: "BIS Hardness 300", position: "insideTopLeft", fill: PALETTE.danger, fontSize: 10 }}
                  />
                  <ReferenceLine
                    y={BIS_TDS}
                    stroke={PALETTE.warn}
                    strokeDasharray="4 4"
                    label={{ value: "BIS TDS 500", position: "insideBottomLeft", fill: "#9A6310", fontSize: 10 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_tds"
                    name="Mean TDS (mg/L)"
                    stroke={PALETTE.navy}
                    strokeWidth={2.3}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="avg_hardness"
                    name="Mean Hardness (mg/L)"
                    stroke={PALETTE.teal}
                    strokeWidth={2.3}
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </SectionCard>

        <SectionCard
          title="K-Means Aquifer Facies Split"
          subtitle="Share of groundwater samples in each unsupervised geological cluster"
          bodyClass="px-5 pb-5 pt-2"
        >
          {loading ? (
            <div className="skeleton h-[320px] w-full" />
          ) : (
            <>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={clusters}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={56}
                      outerRadius={88}
                      paddingAngle={3}
                    >
                      {clusters.map((c) => (
                        <Cell key={c.name} fill={c.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      {...chartTooltipStyle}
                      formatter={(v, _n, p) => [`${fmt(v, 0)} samples (${p.payload.pct}%)`, p.payload.name]}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 text-xs">
                {clusters.map((c) => (
                  <div key={c.name} className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 font-medium text-ink">
                      <i className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: c.color }} />
                      {c.name}
                    </span>
                    <span className="num font-bold text-navy">{c.pct}%</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </SectionCard>
      </div>

      {/* WQI Grade + Irrigation & Purifier Splits */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <SectionCard
          title="WQI Water Quality Grades"
          subtitle="Distribution across BIS 10500 Weighted Arithmetic WQI classes"
          bodyClass="px-5 pb-5 pt-4"
        >
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={wqi} margin={{ top: 8, right: 12, bottom: 6, left: 0 }}>
                <CartesianGrid vertical={false} stroke={PALETTE.grid} />
                <XAxis dataKey="name" tick={{ fontSize: 10.5, fill: PALETTE.ink }} axisLine={chartAxis.axisLine} tickLine={false} />
                <YAxis tick={chartAxis.tick} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltipStyle} formatter={(v, _n, p) => [`${fmt(v, 0)} (${p.payload.pct}%)`, "Samples"]} />
                <Bar dataKey="count" radius={[5, 5, 0, 0]} barSize={32}>
                  {wqi.map((w) => (
                    <Cell key={w.name} fill={w.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Farmer Irrigation Hazard Split"
          subtitle="USSL EC × SAR suitability across filtered borewells"
          bodyClass="p-5 space-y-3"
        >
          {irrigation.map((item) => (
            <div key={item.name} className="rounded-xl border border-[#EDF2F8] bg-mist/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-navy">{item.name}</span>
                <span className="num font-extrabold" style={{ color: item.color }}>
                  {item.pct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6EEF7]">
                <div className="h-full rounded-full" style={{ width: `${item.pct}%`, backgroundColor: item.color }} />
              </div>
              <p className="mt-1 text-[10.5px] text-muted">{fmt(item.count, 0)} well readings</p>
            </div>
          ))}
        </SectionCard>

        <SectionCard
          title="Citizen Purifier Requirement Split"
          subtitle="Shows how many wells actually need RO vs. simple UV+Carbon"
          bodyClass="p-5 space-y-3"
        >
          {purifier.map((item) => (
            <div key={item.name} className="rounded-xl border border-[#EDF2F8] bg-mist/60 p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-navy">{item.name}</span>
                <span className="num font-extrabold" style={{ color: item.color }}>
                  {item.pct}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#E6EEF7]">
                <div className="h-full rounded-full" style={{ width: `${item.pct}%`, backgroundColor: item.color }} />
              </div>
              <p className="mt-1 text-[10.5px] text-muted">{fmt(item.count, 0)} well readings</p>
            </div>
          ))}
        </SectionCard>
      </div>

      {/* Top Districts Bar + Station Drill-Down Table */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SectionCard
          title="District Hardness Comparison (Filtered Window)"
          subtitle="Highest hardness districts in the selected year/cluster slice"
          bodyClass="px-5 pb-5 pt-4"
        >
          <div className="h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distComp} layout="vertical" margin={{ top: 4, right: 20, bottom: 4, left: 10 }}>
                <CartesianGrid horizontal={false} stroke={PALETTE.grid} />
                <XAxis type="number" tick={chartAxis.tick} axisLine={chartAxis.axisLine} tickLine={false} />
                <YAxis type="category" dataKey="district" width={92} tick={{ fill: PALETTE.ink, fontSize: 11, fontWeight: 600 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltipStyle} formatter={(v) => [`${fmt(v, 1)} mg/L`, "Mean Hardness"]} />
                <ReferenceLine x={BIS_HARDNESS} stroke={PALETTE.navy} strokeDasharray="4 4" />
                <Bar dataKey="avg_hardness" radius={[0, 4, 4, 0]} barSize={15}>
                  {distComp.map((d) => (
                    <Cell
                      key={d.district}
                      fill={d.avg_hardness > 400 ? PALETTE.danger : d.avg_hardness > 300 ? PALETTE.warn : PALETTE.success}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard
          title="Station & Village Drill-Down (Top 60 by Hardness)"
          subtitle="Granular station metrics matching your active slicers"
          bodyClass="p-0"
        >
          <div className="max-h-[360px] overflow-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 bg-white shadow-[0_1px_0_#E4EBF4]">
                <tr>
                  <th className="th">Station / Village</th>
                  <th className="th">District</th>
                  <th className="th text-right">Hardness</th>
                  <th className="th text-right">TDS</th>
                  <th className="th text-right">Potable</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((s) => (
                  <tr key={`${s.station}-${s.district}`} className="border-b border-[#F0F4F9] text-xs">
                    <td className="td font-semibold text-navy">
                      {s.station}
                      <p className="text-[10.5px] font-normal text-muted">
                        {s.tehsil} · {s.village}
                      </p>
                    </td>
                    <td className="td text-xs">{s.district}</td>
                    <td className="td num text-right font-bold">{fmt(s.avg_hardness, 0)}</td>
                    <td className="td num text-right">{fmt(s.avg_tds, 0)}</td>
                    <td className="td num text-right font-semibold">
                      <span className={s.potable_pct >= 60 ? "text-success" : "text-danger"}>
                        {fmt(s.potable_pct, 0)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
