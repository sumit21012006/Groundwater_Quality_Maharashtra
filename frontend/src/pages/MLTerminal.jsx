import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Beaker,
  Crosshair,
  FlaskConical,
  Gauge,
  Layers,
  Play,
  ScanSearch,
  Star,
  Waves,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import {
  EmptyState,
  ErrorState,
  LoadingBlock,
  ProgressBar,
  SectionCard,
  Spinner,
} from "../components/Ui.jsx";
import {
  chartAxis,
  chartTooltipStyle,
  CLUSTER_FALLBACK,
  PALETTE,
} from "../lib/theme.js";
import { fmt, round } from "../lib/format.js";
import { getJSON, postJSON } from "../lib/api.js";

const PRESETS = [
  {
    id: "pristine",
    name: "Pristine Ghats",
    hint: "Soft, low-mineral hill water",
    values: {
      ph: 7.2,
      ec: 245,
      calcium: 28,
      magnesium: 12,
      sodium: 18,
      chloride: 35,
      sulphate: 12,
      bicarbonate: 85,
      tds_calc: 155,
      sar: 0.6,
    },
  },
  {
    id: "pune",
    name: "Pune Municipal",
    hint: "Urban municipal borewell",
    values: {
      ph: 7.6,
      ec: 920,
      calcium: 95,
      magnesium: 55,
      sodium: 65,
      chloride: 160,
      sulphate: 90,
      bicarbonate: 290,
      tds_calc: 580,
      sar: 1.4,
    },
  },
  {
    id: "vidarbha",
    name: "Vidarbha Hardwater",
    hint: "Basalt aquifer, high hardness",
    values: {
      ph: 7.8,
      ec: 1480,
      calcium: 165,
      magnesium: 98,
      sodium: 95,
      chloride: 285,
      sulphate: 155,
      bicarbonate: 420,
      tds_calc: 950,
      sar: 1.6,
    },
  },
  {
    id: "marathwada",
    name: "Marathwada Severe",
    hint: "Severe mineralisation",
    values: {
      ph: 7.9,
      ec: 2800,
      calcium: 260,
      magnesium: 155,
      sodium: 290,
      chloride: 620,
      sulphate: 380,
      bicarbonate: 580,
      tds_calc: 1780,
      sar: 3.2,
    },
  },
  {
    id: "saline",
    name: "Saline Intrusion",
    hint: "Coastal saline ingress",
    values: {
      ph: 8.1,
      ec: 5200,
      calcium: 185,
      magnesium: 90,
      sodium: 980,
      chloride: 2100,
      sulphate: 850,
      bicarbonate: 220,
      tds_calc: 3250,
      sar: 14.8,
    },
  },
];

const PARAMS = [
  { key: "ph", label: "pH", unit: "", min: 4, max: 11, step: 0.1, digits: 1 },
  { key: "ec", label: "Electrical Conductivity", unit: "µS/cm", min: 10, max: 10000, step: 10, digits: 0 },
  { key: "calcium", label: "Calcium", unit: "mg/L", min: 0, max: 1000, step: 1, digits: 0 },
  { key: "magnesium", label: "Magnesium", unit: "mg/L", min: 0, max: 1000, step: 1, digits: 0 },
  { key: "sodium", label: "Sodium", unit: "mg/L", min: 0, max: 3000, step: 1, digits: 0 },
  { key: "chloride", label: "Chloride", unit: "mg/L", min: 0, max: 5000, step: 1, digits: 0 },
  { key: "sulphate", label: "Sulphate", unit: "mg/L", min: 0, max: 2000, step: 1, digits: 0 },
  { key: "bicarbonate", label: "Bicarbonate", unit: "mg/L", min: 0, max: 2000, step: 1, digits: 0 },
  { key: "tds_calc", label: "TDS", unit: "mg/L", min: 0, max: 10000, step: 10, digits: 0 },
  { key: "sar", label: "SAR", unit: "ratio", min: 0, max: 50, step: 0.1, digits: 1 },
];

const MODEL_ORDER = [
  { key: "decision_tree", label: "Decision Tree" },
  { key: "svm_rbf", label: "SVM (RBF)" },
  { key: "knn_5", label: "KNN-5" },
  { key: "logistic_regression", label: "Logistic Regression" },
  { key: "naive_bayes", label: "Gaussian Naive Bayes" },
];

const DEFAULT_VALUES = PRESETS[1].values;

function accuracyNumber(str) {
  const n = parseFloat(String(str ?? "").replace("%", ""));
  return Number.isFinite(n) ? n : 0;
}

const makeDot = (color) => (props) => {
  const { cx, cy } = props;
  if (cx == null || cy == null) return <g />;
  return <circle cx={cx} cy={cy} r={2.8} fill={color} fillOpacity={0.45} />;
};

const StarMarker = (props) => {
  const { cx, cy } = props;
  if (cx == null || cy == null) return <g />;
  return (
    <g>
      <circle cx={cx} cy={cy} r={12} fill={PALETTE.navy} fillOpacity={0.12} />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={24}
        fill={PALETTE.navy}
      >
        ★
      </text>
    </g>
  );
};

function PcaTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload;
  if (!p) return null;
  const isSample = p.district == null;
  return (
    <div style={chartTooltipStyle.contentStyle}>
      <p style={{ color: PALETTE.navy, fontWeight: 700, marginBottom: 2 }}>
        {isSample ? "★ Your sample" : p.district}
      </p>
      <p style={{ fontSize: 11.5 }}>
        PC1 {fmt(p.pc1, 2)} · PC2 {fmt(p.pc2, 2)}
      </p>
      {p.hardness != null ? (
        <p style={{ fontSize: 11.5, color: PALETTE.muted }}>
          Hardness {fmt(p.hardness, 0)} mg/L
        </p>
      ) : (
        <p style={{ fontSize: 11.5, color: PALETTE.muted }}>Predicted sample location</p>
      )}
    </div>
  );
}

function ParamRow({ param, value, onChange }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label
          htmlFor={`param-${param.key}`}
          className="text-[11.5px] font-semibold leading-tight text-ink"
        >
          {param.label}
          {param.unit ? <span className="ml-1 font-normal text-muted">{param.unit}</span> : null}
        </label>
        <input
          id={`param-${param.key}`}
          type="number"
          value={value}
          min={param.min}
          max={param.max}
          step={param.step}
          onChange={(e) => onChange(param.key, Number(e.target.value))}
          className="w-[74px] rounded-md border border-[#D9E3EF] bg-white px-2 py-1 text-right text-[12px] font-bold text-navy outline-none focus:border-teal focus:ring-2 focus:ring-teal/20"
        />
      </div>
      <input
        type="range"
        min={param.min}
        max={param.max}
        step={param.step}
        value={value}
        onChange={(e) => onChange(param.key, Number(e.target.value))}
        className="mt-1.5 w-full"
        aria-label={param.label}
      />
    </div>
  );
}

export default function MLTerminal() {
  const [values, setValues] = useState(DEFAULT_VALUES);
  const [activePreset, setActivePreset] = useState("pune");
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);

  const [background, setBackground] = useState(null);
  const [bgError, setBgError] = useState(null);
  const [bgLoading, setBgLoading] = useState(true);

  const loadBackground = useCallback(async () => {
    setBgLoading(true);
    setBgError(null);
    try {
      setBackground(await getJSON("/api/pca-background"));
    } catch (err) {
      setBgError(err.message);
      setBackground(null);
    } finally {
      setBgLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBackground();
  }, [loadBackground]);

  const setParam = (key, v) => {
    const p = PARAMS.find((x) => x.key === key);
    const clamped = Math.max(p.min, Math.min(p.max, Number.isFinite(v) ? v : 0));
    setValues((prev) => ({ ...prev, [key]: round(clamped, p.step < 1 ? 1 : 0) }));
    setActivePreset(null);
  };

  const applyPreset = (preset) => {
    setValues(preset.values);
    setActivePreset(preset.id);
  };

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const data = await postJSON("/api/predict", values);
      setResult(data);
    } catch (err) {
      setError(err.message);
      setResult(null);
    } finally {
      setRunning(false);
    }
  };

  const consensus = result?.consensus;
  const models = result?.models || {};
  const regression = result?.regression;
  const ordination = result?.ordination;

  const modelRows = useMemo(
    () => MODEL_ORDER.map((m) => ({ ...m, ...(models[m.key] || {}) })),
    [models]
  );

  const accuracyData = useMemo(
    () =>
      modelRows.map((m) => ({
        name: m.label,
        accuracy: accuracyNumber(m.accuracy),
        fill:
          accuracyNumber(m.accuracy) > 95
            ? PALETTE.success
            : accuracyNumber(m.accuracy) >= 90
            ? PALETTE.warn
            : PALETTE.danger,
      })),
    [modelRows]
  );

  const clusters = background?.clusters || CLUSTER_FALLBACK;
  const variance = background?.variance_ratio || { pc1: 56.55, pc2: 14.07 };

  const grouped = useMemo(() => {
    const g = { 0: [], 1: [], 2: [] };
    (background?.points || []).forEach((p) => {
      if (g[p.cluster]) g[p.cluster].push(p);
    });
    return g;
  }, [background]);

  const samplePoint =
    ordination?.pc1 != null && ordination?.pc2 != null
      ? [{ pc1: ordination.pc1, pc2: ordination.pc2, district: null, hardness: null }]
      : [];

  const clusterInfo =
    ordination?.cluster_info ||
    (ordination?.cluster_id != null ? clusters[ordination.cluster_id] : null);

  const isPotable = consensus?.is_potable;
  const votes = consensus?.potable_votes ?? 0;
  const totalModels = consensus?.total_models ?? 5;

  const regimeTone = (() => {
    const r = String(regression?.regime || "").toLowerCase();
    if (r.includes("critical")) return { bg: "bg-danger/10", text: "text-danger", bar: PALETTE.danger };
    if (r.includes("high")) return { bg: "bg-warn/10", text: "text-[#B97A1E]", bar: PALETTE.warn };
    if (r.includes("moderate")) return { bg: "bg-teal/10", text: "text-teal", bar: PALETTE.teal };
    return { bg: "bg-success/10", text: "text-success", bar: PALETTE.success };
  })();

  const hardnessScale = Math.max(600, regression?.svr_predicted_hardness ?? 0, regression?.knn_predicted_hardness ?? 0);
  const bisMark = ((regression?.bis_limit ?? 300) / hardnessScale) * 100;

  return (
    <div className="space-y-6">
      {/* Presets */}
      <div className="card card-pad">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <p className="label">Sample water presets</p>
            <p className="text-[11.5px] text-muted">
              Load a real-world hydrochemical profile into the terminal
            </p>
          </div>
          <span className="rounded-full bg-teal/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-teal">
            5 reference profiles
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-5">
          {PRESETS.map((preset) => {
            const active = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset)}
                className={`rounded-xl border px-3.5 py-3 text-left transition ${
                  active
                    ? "border-teal bg-teal/[0.07] shadow-card"
                    : "border-[#E4EBF4] bg-white hover:border-aqua hover:bg-aqua/[0.04]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-navy">{preset.name}</span>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      active ? "bg-teal" : "bg-[#D9E3EF]"
                    }`}
                  />
                </div>
                <p className="mt-1 text-[10.5px] leading-snug text-muted">{preset.hint}</p>
                <p className="num mt-2 text-[10.5px] font-semibold text-ink/70">
                  TDS {preset.values.tds_calc} · pH {preset.values.ph}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Inputs */}
        <SectionCard
          className="xl:col-span-5"
          title="Parameter Input Panel"
          subtitle="10 hydrochemical attributes · POST /api/predict"
          bodyClass="space-y-4 p-5"
        >
          <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2">
            {PARAMS.map((p) => (
              <ParamRow key={p.key} param={p} value={values[p.key]} onChange={setParam} />
            ))}
          </div>

          <button type="button" onClick={run} disabled={running} className="btn-primary !mt-5">
            {running ? <Spinner /> : <Play size={15} />}
            {running ? "Running inference…" : "Run ML Analysis →"}
          </button>

          {error ? (
            <ErrorState title="Inference failed" message={error} onRetry={run} />
          ) : (
            <p className="text-[10.5px] leading-relaxed text-muted">
              Consensus of 5 classifiers + 2 regressors, PCA projection and K-Means cluster
              assignment run server-side.
            </p>
          )}
        </SectionCard>

        {/* Consensus + models */}
        <div className="space-y-5 xl:col-span-7">
          {consensus ? (
            <div
              className="card overflow-hidden"
              style={{
                borderColor: isPotable ? "rgba(38,155,114,0.35)" : "rgba(220,90,90,0.35)",
              }}
            >
              <div
                className="flex flex-wrap items-center justify-between gap-4 px-6 py-5 text-white"
                style={{ backgroundColor: isPotable ? PALETTE.success : PALETTE.danger }}
              >
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/70">
                    Ensemble consensus verdict
                  </p>
                  <p className="mt-1 text-[30px] font-extrabold leading-none tracking-tight">
                    {consensus.verdict || (isPotable ? "POTABLE" : "NON-POTABLE")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
                    Model agreement
                  </p>
                  <p className="num text-2xl font-extrabold leading-tight">
                    {votes}
                    <span className="text-sm font-semibold text-white/70"> / {totalModels}</span>
                  </p>
                  <div className="mt-2 flex justify-end gap-1.5">
                    {Array.from({ length: totalModels }).map((_, i) => (
                      <span
                        key={i}
                        className={`h-2.5 w-2.5 rounded-full transition ${
                          i < votes ? "bg-white" : "bg-white/25"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 divide-x divide-[#EDF2F8] bg-white">
                <div className="px-6 py-4">
                  <p className="label">Derived hardness</p>
                  <p className="num mt-1 text-xl font-extrabold text-navy">
                    {fmt(result.derived_hardness, 1)}
                    <span className="ml-1 text-[11px] font-semibold text-muted">mg/L</span>
                  </p>
                </div>
                <div className="px-6 py-4">
                  <p className="label">BIS 10500:2012 envelope</p>
                  <p className="mt-1 text-[12.5px] font-semibold text-ink">
                    Hardness ≤ 300 mg/L · TDS ≤ 500 mg/L
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="card card-pad">
              <EmptyState
                icon={ScanSearch}
                title="No analysis yet"
                message="Load a preset or tune the parameters, then run the analysis to generate a consensus verdict."
              />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
            {result
              ? modelRows.map((m) => {
                  const potable = m.vote === 1 || m.vote === true;
                  return (
                    <div
                      key={m.key}
                      className="card flex flex-col gap-2 px-4 py-3"
                      style={{
                        borderLeft: `3px solid ${potable ? PALETTE.success : PALETTE.danger}`,
                      }}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12px] font-bold leading-tight text-navy">{m.label}</p>
                        <span className="shrink-0 rounded bg-navy/[0.06] px-1.5 py-0.5 text-[9.5px] font-bold text-navy">
                          {m.accuracy}
                        </span>
                      </div>
                      <p
                        className="text-[11.5px] font-extrabold uppercase tracking-[0.04em]"
                        style={{ color: potable ? PALETTE.success : PALETTE.danger }}
                      >
                        {potable ? "POTABLE ✓" : "NON-POTABLE ✗"}
                      </p>
                      <p className="num text-[10px] text-muted">
                        F1 {m.f1} · vote {String(m.vote)}
                      </p>
                    </div>
                  );
                })
              : Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="card px-4 py-3">
                    <div className="skeleton h-4 w-24" />
                    <div className="skeleton mt-3 h-3 w-20" />
                    <div className="skeleton mt-2 h-2.5 w-16" />
                  </div>
                ))}
          </div>
        </div>
      </div>

      {/* Accuracy + regression */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SectionCard
          title="Classification Model Performance Comparison"
          subtitle="Held-out test accuracy across the 5 classifier ensemble"
          bodyClass="px-5 pb-5 pt-3"
        >
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={accuracyData}
                layout="vertical"
                margin={{ top: 4, right: 44, bottom: 4, left: 4 }}
                barCategoryGap={10}
              >
                <CartesianGrid horizontal={false} stroke={PALETTE.grid} />
                <XAxis
                  type="number"
                  domain={[80, 100]}
                  tick={chartAxis.tick}
                  axisLine={chartAxis.axisLine}
                  tickLine={false}
                  unit="%"
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={128}
                  tick={{ fill: PALETTE.ink, fontSize: 11, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  {...chartTooltipStyle}
                  formatter={(v) => [`${v}%`, "Accuracy"]}
                />
                <Bar dataKey="accuracy" radius={[0, 4, 4, 0]} barSize={16}>
                  {accuracyData.map((d) => (
                    <Cell key={d.name} fill={d.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-[10.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-success" /> &gt; 95%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-warn" /> 90–95%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="h-2 w-2 rounded-full bg-danger" /> &lt; 90%
            </span>
          </div>
        </SectionCard>

        <SectionCard
          title="Regression Hardness Estimation"
          subtitle="SVR RBF and KNN regressors estimating CaCO₃ hardness"
          bodyClass="space-y-4 p-5"
          right={
            regression ? (
              <span
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.06em] ${regimeTone.bg} ${regimeTone.text}`}
              >
                {regression.regime}
              </span>
            ) : null
          }
        >
          {regression ? (
            <>
              {[
                {
                  label: "SVR (RBF kernel)",
                  value: regression.svr_predicted_hardness,
                  color: PALETTE.teal,
                },
                {
                  label: "KNN Regressor",
                  value: regression.knn_predicted_hardness,
                  color: PALETTE.aqua,
                },
              ].map((row) => (
                <div key={row.label}>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[12px] font-semibold text-ink">{row.label}</span>
                    <span className="num text-sm font-extrabold text-navy">
                      {fmt(row.value, 1)}
                      <span className="ml-1 text-[10px] font-semibold text-muted">mg/L</span>
                    </span>
                  </div>
                  <div className="relative mt-2">
                    <ProgressBar
                      value={Math.min(100, (row.value / hardnessScale) * 100)}
                      color={row.value > (regression.bis_limit ?? 300) ? PALETTE.danger : row.color}
                      height={10}
                    />
                    <span
                      className="absolute -top-1 h-[18px] w-[2px] rounded bg-navy"
                      style={{ left: `${bisMark}%` }}
                      title="BIS limit 300 mg/L"
                    />
                  </div>
                </div>
              ))}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div className="rounded-lg bg-mist px-4 py-3">
                  <p className="label">Excess hardness</p>
                  <p className="num mt-1 text-lg font-extrabold text-ink">
                    {fmt(regression.excess_hardness, 1)}
                    <span className="ml-1 text-[10px] font-semibold text-muted">mg/L</span>
                  </p>
                </div>
                <div className="rounded-lg bg-mist px-4 py-3">
                  <p className="label">Lime dose</p>
                  <p className="num mt-1 text-lg font-extrabold text-ink">
                    {fmt(regression.lime_dose_g_per_kL, 1)}
                    <span className="ml-1 text-[10px] font-semibold text-muted">g/kL</span>
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-teal/20 bg-teal/[0.04] px-4 py-3">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-teal">
                  <FlaskConical size={13} /> Softening requirement
                </div>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink">
                  Required: <strong>{fmt(regression.lime_dose_g_per_kL, 1)} kg per kL</strong> ·
                  <strong> {fmt(regression.lime_kg_per_day_1mld, 1)} kg/day</strong> for a 1 MLD
                  plant
                </p>
              </div>
              <p className="text-[10.5px] leading-relaxed text-muted">
                Vertical marker indicates the BIS 10500:2012 permissible hardness limit of{" "}
                {fmt(regression.bis_limit, 0)} mg/L.
              </p>
            </>
          ) : (
            <EmptyState
              icon={Gauge}
              title="Awaiting regression output"
              message="Run the analysis to estimate hardness with both regressors."
            />
          )}
        </SectionCard>
      </div>

      {/* PCA */}
      <SectionCard
        title="PCA Ordination & K-Means Aquifer Facies"
        subtitle="1,200-well geochemical background projected onto the first two principal components"
        bodyClass="p-5"
        right={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-navy/[0.06] px-2.5 py-1 text-[10px] font-bold text-navy">
            <Layers size={12} /> K = 3
          </span>
        }
      >
        {bgLoading ? (
          <LoadingBlock label="Loading 1,200 PCA background points…" rows={4} />
        ) : bgError ? (
          <ErrorState
            title="PCA background unavailable"
            message={`${bgError} This plot needs GET /api/pca-background.`}
            onRetry={loadBackground}
          />
        ) : (
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <div className="h-[380px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 10, right: 20, bottom: 26, left: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={PALETTE.grid} />
                    <XAxis
                      type="number"
                      dataKey="pc1"
                      name="PC1"
                      tick={chartAxis.tick}
                      axisLine={chartAxis.axisLine}
                      tickLine={false}
                      label={{
                        value: `PC1 (${fmt(variance.pc1, 2)}% variance)`,
                        position: "insideBottom",
                        offset: -14,
                        fill: PALETTE.muted,
                        fontSize: 11,
                      }}
                    />
                    <YAxis
                      type="number"
                      dataKey="pc2"
                      name="PC2"
                      tick={chartAxis.tick}
                      axisLine={chartAxis.axisLine}
                      tickLine={false}
                      width={44}
                      label={{
                        value: `PC2 (${fmt(variance.pc2, 2)}% variance)`,
                        angle: -90,
                        position: "insideLeft",
                        offset: 12,
                        fill: PALETTE.muted,
                        fontSize: 11,
                      }}
                    />
                    <ZAxis range={[24, 24]} />
                    <Tooltip content={<PcaTooltip />} />
                    <Legend
                      verticalAlign="top"
                      height={28}
                      iconType="circle"
                      iconSize={8}
                      formatter={(v) => (
                        <span style={{ color: PALETTE.ink, fontSize: 11.5 }}>{v}</span>
                      )}
                    />
                    {[0, 1, 2].map((id) => {
                      const c = clusters[id] || CLUSTER_FALLBACK[id];
                      return (
                        <Scatter
                          key={id}
                          name={c.name}
                          data={grouped[id]}
                          fill={c.color}
                          shape={makeDot(c.color)}
                          isAnimationActive={false}
                        />
                      );
                    })}
                    {samplePoint.length ? (
                      <Scatter
                        name="Your sample"
                        data={samplePoint}
                        fill={PALETTE.navy}
                        shape={<StarMarker />}
                        isAnimationActive={false}
                      />
                    ) : null}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <p className="mt-1 text-center text-[10.5px] text-muted">
                Cumulative variance explained by PC1 + PC2:{" "}
                <strong className="text-ink">{fmt(variance.cumulative_2pc, 2)}%</strong>
                {samplePoint.length ? " · ★ marks the analysed sample" : ""}
              </p>
            </div>

            <div className="space-y-3">
              <div className="rounded-xl border border-[#E4EBF4] bg-mist/60 p-4">
                <p className="label">Cluster assignment</p>
                {clusterInfo ? (
                  <>
                    <div className="mt-1.5 flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: clusterInfo.color }}
                      />
                      <p className="text-[14px] font-extrabold text-navy">{clusterInfo.name}</p>
                    </div>
                    <p className="mt-2 text-[11.5px] leading-relaxed text-ink/80">
                      {clusterInfo.description}
                    </p>
                    <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">
                      Cluster ID {ordination?.cluster_id ?? "—"}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                    Run an analysis to project the sample into PCA space and resolve its aquifer
                    facies.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#E4EBF4] bg-white p-4">
                <p className="label">Aquifer facies legend</p>
                <ul className="mt-2 space-y-2.5">
                  {[0, 1, 2].map((id) => {
                    const c = clusters[id] || CLUSTER_FALLBACK[id];
                    return (
                      <li key={id} className="flex items-start gap-2">
                        <span
                          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: c.color }}
                        />
                        <div>
                          <p className="text-[11.5px] font-semibold leading-tight text-ink">
                            {c.name}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-[10.5px] leading-snug text-muted">
                            {c.description}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rounded-xl bg-navy px-4 py-3.5 text-white">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-white/60">
                  <Activity size={12} /> Pipeline
                </p>
                <p className="mt-1.5 text-[11px] leading-relaxed text-white/85">
                  StandardScaler → PCA (2 components) → KMeans (K=3, seeded) fitted on the CGWB
                  Maharashtra geochemical matrix.
                </p>
              </div>
            </div>
          </div>
        )}
      </SectionCard>

      <div className="flex flex-wrap items-center gap-2 rounded-card border border-[#E4EBF4] bg-white px-5 py-3.5 text-[11px] text-muted">
        <Beaker size={14} className="text-teal" />
        <span>
          All inference is executed by the FastAPI service; the browser only renders returned
          values. Classes: Decision Tree, SVM RBF, KNN-5, Logistic Regression, Gaussian NB.
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 font-semibold text-navy">
          <Crosshair size={13} className="text-teal" /> 12 models active
        </span>
        <Waves size={13} className="text-aqua" />
        <Star size={13} className="text-warn" />
      </div>
    </div>
  );
}
