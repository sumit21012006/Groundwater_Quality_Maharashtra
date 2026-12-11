import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronDown, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  ProgressBar,
  SectionCard,
  StatusBadge,
} from "../components/Ui.jsx";
import { chartTooltipStyle, PALETTE } from "../lib/theme.js";
import { asPct, fmt, pctText } from "../lib/format.js";
import { getJSON } from "../lib/api.js";

const GRADE_COLORS = {
  "A+": PALETTE.success,
  A: PALETTE.success,
  B: PALETTE.aqua,
  C: PALETTE.warn,
  D: PALETTE.danger,
};

function gradeColor(grade) {
  return GRADE_COLORS[String(grade || "").toUpperCase()] || PALETTE.muted;
}

function PurifierIcon({ color }) {
  const tone = String(color || "").toLowerCase();
  let glyph = "💧";
  if (tone.includes("e9a23b") || tone.includes("ff") || tone.includes("amber")) glyph = "⚠️";
  if (tone.includes("dc5a5a") || tone.includes("red")) glyph = "🚫";
  return <span className="text-2xl leading-none">{glyph}</span>;
}

export default function DistrictIntelligence({ districts, selected, onSelect }) {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const current = selected || districts[0]?.district || "";

  const load = useCallback(async (name) => {
    if (!name) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getJSON(`/api/district/${encodeURIComponent(name)}`);
      setProfile(data);
    } catch (err) {
      setError(err.message);
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(current);
  }, [current, load]);

  const sortedDistricts = useMemo(
    () => [...districts].sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999)),
    [districts]
  );

  const metrics = profile?.metrics || {};
  const radar = profile?.radar;
  const purifier = profile?.purifier;
  const impacts = profile?.household_impacts;

  const radarData = useMemo(() => {
    if (!radar?.categories) return [];
    return radar.categories.map((cat, i) => ({
      category: cat,
      district: radar.values?.[i] ?? 0,
      benchmark: radar.benchmark_100?.[i] ?? 100,
    }));
  }, [radar]);

  const radarMax = useMemo(() => {
    const values = radarData.flatMap((d) => [d.district, d.benchmark]);
    return Math.max(120, Math.ceil((Math.max(...values, 100) || 100) / 20) * 20);
  }, [radarData]);

  const potable = asPct(metrics.potable_rate);
  const hardness = metrics.mean_hardness;
  const tds = metrics.mean_tds;

  return (
    <div className="space-y-6">
      <div className="card card-pad flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal/10 text-teal">
            <MapPin size={18} />
          </span>
          <div>
            <p className="label">Select district</p>
            <p className="text-[11px] text-muted">
              Profiles computed from CGWB monitoring wells · 35 districts
            </p>
          </div>
        </div>
        <div className="relative w-full max-w-xs">
          <select
            value={current}
            onChange={(e) => onSelect(e.target.value)}
            className="input appearance-none pr-9 font-semibold text-navy"
            aria-label="Select district"
          >
            {!sortedDistricts.length ? <option value="">Loading districts…</option> : null}
            {sortedDistricts.map((d) => (
              <option key={d.district} value={d.district}>
                #{d.rank} · {d.district}
              </option>
            ))}
          </select>
          <ChevronDown
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          />
        </div>
      </div>

      {error && !loading ? (
        <div className="card card-pad">
          <ErrorState
            title={`Could not load ${current}`}
            message={`${error} This section needs GET /api/district/${current}.`}
            onRetry={() => load(current)}
          />
        </div>
      ) : null}

      {loading || (!profile && !error) ? (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="card card-pad xl:col-span-2">
            <div className="skeleton h-24 w-full" />
            <div className="mt-5 grid grid-cols-3 gap-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="skeleton h-24 w-full" />
              ))}
            </div>
          </div>
          <div className="card card-pad">
            <LoadingBlock label="Fetching district profile…" rows={4} />
          </div>
        </div>
      ) : null}

      {profile && !loading ? (
        <>
          {/* Header */}
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-6 px-6 py-6">
              <div className="flex items-center gap-5">
                <span
                  className="flex h-[76px] w-[76px] items-center justify-center rounded-full text-xl font-extrabold text-white shadow-card"
                  style={{ backgroundColor: gradeColor(profile.grade) }}
                  title="Water quality grade"
                >
                  {profile.grade || "—"}
                </span>
                <div>
                  <h2 className="text-[28px] font-extrabold leading-none text-navy">
                    {profile.district}
                  </h2>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} />
                      {profile.coordinates
                        ? `${fmt(profile.coordinates.lat, 3)}° N, ${fmt(
                            profile.coordinates.lon,
                            3
                          )}° E`
                        : "Maharashtra"}
                    </span>
                    <span className="text-[#C9D6E4]">|</span>
                    <span>
                      Mean WQI <strong className="text-ink">{fmt(metrics.mean_wqi, 1)}</strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="rounded-xl border border-[#E4EBF4] bg-mist px-4 py-2 text-center">
                  <p className="label">State rank</p>
                  <p className="num text-lg font-extrabold text-navy">
                    #{profile.rank ?? "—"}
                    <span className="text-xs font-semibold text-muted"> / 35</span>
                  </p>
                </div>
                <StatusBadge priority={metrics.priority} label={metrics.priority_label} />
                <span className="rounded-lg bg-teal/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.06em] text-teal">
                  Grade {profile.grade || "—"}
                </span>
              </div>
            </div>
          </div>

          {/* Metrics row */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="card card-pad">
              <p className="label">Mean hardness</p>
              <p className="num mt-1 text-2xl font-extrabold text-ink">
                {fmt(hardness, 0)}
                <span className="ml-1 text-xs font-semibold text-muted">mg/L</span>
              </p>
              <div className="mt-3">
                <ProgressBar
                  value={Math.min(100, (hardness / 600) * 100)}
                  color={hardness > 300 ? PALETTE.danger : PALETTE.success}
                />
                <div className="mt-2 flex justify-between text-[10.5px] text-muted">
                  <span>BIS limit 300 mg/L</span>
                  <span
                    className={
                      hardness > 300 ? "font-bold text-danger" : "font-bold text-success"
                    }
                  >
                    {hardness > 300
                      ? `${fmt(hardness - 300, 0)} over limit`
                      : `${fmt(300 - hardness, 0)} within limit`}
                  </span>
                </div>
              </div>
            </div>

            <div className="card card-pad">
              <p className="label">Mean TDS</p>
              <p className="num mt-1 text-2xl font-extrabold text-ink">
                {fmt(tds, 0)}
                <span className="ml-1 text-xs font-semibold text-muted">mg/L</span>
              </p>
              <div className="mt-3">
                <ProgressBar
                  value={Math.min(100, (tds / 1200) * 100)}
                  color={tds > 500 ? PALETTE.warn : PALETTE.success}
                />
                <div className="mt-2 flex justify-between text-[10.5px] text-muted">
                  <span>Desirable 500 mg/L</span>
                  <span
                    className={tds > 500 ? "font-bold text-[#B97A1E]" : "font-bold text-success"}
                  >
                    {tds > 500 ? "Above desirable" : "Acceptable"}
                  </span>
                </div>
              </div>
            </div>

            <div className="card card-pad">
              <p className="label">Potability rate</p>
              <p
                className="num mt-1 text-2xl font-extrabold"
                style={{ color: potable >= 60 ? PALETTE.success : PALETTE.danger }}
              >
                {pctText(metrics.potable_rate, 1)}
              </p>
              <div className="mt-3">
                <ProgressBar
                  value={potable ?? 0}
                  color={potable >= 60 ? PALETTE.success : PALETTE.danger}
                />
                <div className="mt-2 flex justify-between text-[10.5px] text-muted">
                  <span>BIS-compliant wells</span>
                  <span className="inline-flex items-center gap-1 font-bold text-ink">
                    <ShieldCheck size={11} /> {fmt(metrics.wells, 0)} wells
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Radar + purifier */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <SectionCard
              title="Geochemical Fingerprint"
              subtitle="District values normalised against BIS 10500:2012 limits (limit = 100)"
              bodyClass="px-5 pb-5 pt-2"
            >
              {radarData.length ? (
                <>
                  <div className="h-[330px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData} outerRadius="72%">
                        <PolarGrid stroke={PALETTE.grid} />
                        <PolarAngleAxis
                          dataKey="category"
                          tick={{ fill: PALETTE.ink, fontSize: 11.5, fontWeight: 600 }}
                        />
                        <PolarRadiusAxis
                          angle={90}
                          domain={[0, radarMax]}
                          tick={{ fill: PALETTE.muted, fontSize: 9 }}
                          axisLine={false}
                          tickCount={4}
                        />
                        <Tooltip {...chartTooltipStyle} />
                        <Radar
                          name="BIS Limit = 100%"
                          dataKey="benchmark"
                          stroke={PALETTE.danger}
                          strokeDasharray="5 4"
                          strokeWidth={1.6}
                          fill={PALETTE.danger}
                          fillOpacity={0.03}
                        />
                        <Radar
                          name="District Values"
                          dataKey="district"
                          stroke={PALETTE.teal}
                          strokeWidth={2}
                          fill={PALETTE.aqua}
                          fillOpacity={0.3}
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-1 flex items-center justify-center gap-5 text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="h-2.5 w-2.5 rounded-sm bg-aqua" /> District Values
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <i className="h-[2px] w-4 border-t-2 border-dashed border-danger" /> BIS
                      Limit = 100%
                    </span>
                  </div>
                </>
              ) : (
                <EmptyState
                  title="Radar data unavailable"
                  message="The district payload did not include a radar block."
                />
              )}
            </SectionCard>

            <SectionCard
              title="Recommended Purification Train"
              subtitle="Matched to the dominant contaminant profile"
              bodyClass="p-5"
            >
              {purifier ? (
                <div className="overflow-hidden rounded-xl border border-[#E4EBF4]">
                  <div
                    className="flex items-center gap-3 px-5 py-4 text-white"
                    style={{ backgroundColor: purifier.color || PALETTE.teal }}
                  >
                    <PurifierIcon color={purifier.color} />
                    <div className="min-w-0">
                      <p className="text-[15px] font-extrabold leading-tight">
                        {purifier.tech}
                      </p>
                      <span className="mt-1 inline-block rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em]">
                        {purifier.tag}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-4 bg-white px-5 py-5">
                    <div>
                      <p className="label">Why this train</p>
                      <p className="mt-1 text-[13px] leading-relaxed text-ink/85">
                        {purifier.reason}
                      </p>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-mist px-4 py-3">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                        Indicative cost
                      </span>
                      <span className="num text-sm font-bold text-navy">
                        {purifier.cost_range}
                      </span>
                    </div>
                    <div className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                      <Sparkles size={13} className="mt-0.5 shrink-0 text-teal" />
                      Sizing assumes a typical rural household connection at 100–150 LPCD.
                    </div>
                  </div>
                </div>
              ) : (
                <EmptyState
                  title="No purifier mapping"
                  message="This district has no purifier recommendation in the payload."
                />
              )}
            </SectionCard>
          </div>

          {/* Household impacts */}
          <SectionCard
            title="Household Impact Projection"
            subtitle="Estimated appliance and health burden from the current water chemistry"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {[
                {
                  key: "kidney_stone_risk_pct",
                  label: "Kidney Stone Risk",
                  value: impacts?.kidney_stone_risk_pct,
                  display: `${fmt(impacts?.kidney_stone_risk_pct, 0)}%`,
                  max: 100,
                  reverse: true,
                  note: "Derived from hardness and TDS exposure",
                },
                {
                  key: "geyser_scaling_risk_pct",
                  label: "Geyser Scaling Risk",
                  value: impacts?.geyser_scaling_risk_pct,
                  display: `${fmt(impacts?.geyser_scaling_risk_pct, 0)}%`,
                  max: 100,
                  note: "CaCO₃ deposition on heating elements",
                },
                {
                  key: "detergent_waste_multiplier",
                  label: "Soap / Detergent Waste",
                  value:
                    impacts?.detergent_waste_multiplier != null
                      ? Math.min(100, (impacts.detergent_waste_multiplier / 4) * 100)
                      : null,
                  display: `${fmt(impacts?.detergent_waste_multiplier, 2)}×`,
                  max: 100,
                  note: "Extra surfactant needed vs soft water",
                },
              ].map((item) => {
                const v = item.value;
                const color =
                  item.reverse && v != null
                    ? v > 50
                      ? PALETTE.danger
                      : v > 30
                      ? PALETTE.warn
                      : PALETTE.success
                    : v != null && v > 60
                    ? PALETTE.danger
                    : v != null && v > 35
                    ? PALETTE.warn
                    : PALETTE.success;
                return (
                  <div key={item.key} className="rounded-xl border border-[#EDF2F8] bg-mist/60 p-4">
                    <div className="flex items-start justify-between">
                      <p className="text-[12.5px] font-semibold text-ink">{item.label}</p>
                      <Users size={14} className="text-muted/70" />
                    </div>
                    <p
                      className="num mt-2 text-[26px] font-extrabold leading-none"
                      style={{ color }}
                    >
                      {item.display}
                    </p>
                    <div className="mt-3">
                      <ProgressBar value={v ?? 0} color={color} />
                    </div>
                    <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{item.note}</p>
                  </div>
                );
              })}
            </div>
          </SectionCard>
        </>
      ) : null}
    </div>
  );
}
