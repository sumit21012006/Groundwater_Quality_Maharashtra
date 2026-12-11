import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Beaker,
  CheckCircle2,
  Droplets,
  Gauge,
  LocateFixed,
  Play,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ErrorState, ProgressBar, SectionCard, Spinner } from "../components/Ui.jsx";
import { postJSON } from "../lib/api.js";
import { fmt } from "../lib/format.js";
import { PALETTE } from "../lib/theme.js";

const QUICK_PRESETS = [
  { label: "Konkan Safe (180 mg/L)", tds: 180, ph: 7.2, district: "Ratnagiri" },
  { label: "Borderline Borewell (520 mg/L)", tds: 520, ph: 7.6, district: "Pune" },
  { label: "Hard Plateau (960 mg/L)", tds: 960, ph: 7.8, district: "Solapur" },
  { label: "Brackish / Saline (1,850 mg/L)", tds: 1850, ph: 8.1, district: "Jalna" },
];

export default function CitizenQuickCheck({ districts }) {
  const [tds, setTds] = useState(520);
  const [ph, setPh] = useState(7.6);
  const [district, setDistrict] = useState("Pune");
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsNote, setGpsNote] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runCheck = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await postJSON("/api/quick-check", payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runCheck({ tds: 520, ph: 7.6, district: "Pune" });
  }, [runCheck]);

  const handleSubmit = (e) => {
    e.preventDefault();
    runCheck({
      tds: Number(tds),
      ph: Number(ph),
      district,
      latitude: gpsCoords?.lat ?? null,
      longitude: gpsCoords?.lon ?? null,
    });
  };

  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsNote("GPS not supported in this browser — using district centroid.");
      return;
    }
    setGpsNote("Locating…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = Number(pos.coords.latitude.toFixed(4));
        const lo = Number(pos.coords.longitude.toFixed(4));
        if (la >= 15 && la <= 23 && lo >= 72 && lo <= 82) {
          setGpsCoords({ lat: la, lon: lo });
          setGpsNote(`Using GPS (${la}°N, ${lo}°E)`);
          runCheck({ tds: Number(tds), ph: Number(ph), district, latitude: la, longitude: lo });
        } else {
          setGpsCoords(null);
          setGpsNote("Outside Maharashtra GPS bounds — using selected district.");
        }
      },
      () => setGpsNote("Location permission denied — using selected district."),
      { timeout: 6000 }
    );
  };

  const verdict = result?.verdict;
  const est = result?.estimated_chemistry;
  const purifier = result?.purifier;
  const bench = result?.comparison_benchmark;
  const ord = result?.ordination;

  return (
    <div className="space-y-6">
      <div className="rounded-card border border-teal/25 bg-teal/[0.06] px-5 py-4 text-xs leading-relaxed text-navy">
        <strong>Citizen Pocket-TDS Mode vs. Lab Terminal:</strong> Ordinary households don&apos;t have
        a 10-ion lab report (Calcium, Magnesium, Chloride, Sulphate, SAR). Here,{" "}
        <strong>4-feature reduced models (TDS + pH + Location)</strong> and{" "}
        <strong>KNN geochemical imputation</strong> predict water safety, hardness, and whether you
        actually need an RO purifier.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Simple 3-input Citizen Form */}
        <SectionCard
          className="lg:col-span-5"
          title="Pocket TDS-Meter Inputs"
          subtitle="Enter just your ₹200 TDS meter reading and location"
          bodyClass="p-5 space-y-5"
        >
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setTds(p.tds);
                  setPh(p.ph);
                  setDistrict(p.district);
                  setGpsCoords(null);
                  setGpsNote("");
                  runCheck({ tds: p.tds, ph: p.ph, district: p.district });
                }}
                className="rounded-md border border-[#DCE5F0] bg-mist px-2.5 py-1 text-[11px] font-semibold text-navy hover:border-teal hover:text-teal"
              >
                {p.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="flex items-end justify-between">
                <label className="label" htmlFor="qc-tds">
                  Pocket TDS Reading (mg/L / ppm)
                </label>
                <span className="num text-base font-extrabold text-teal">{tds} mg/L</span>
              </div>
              <input
                id="qc-tds"
                type="range"
                min={50}
                max={3500}
                step={10}
                value={tds}
                onChange={(e) => setTds(Number(e.target.value))}
                className="mt-2 w-full"
              />
              <input
                type="number"
                min={10}
                max={10000}
                value={tds}
                onChange={(e) => setTds(Number(e.target.value))}
                className="input mt-2 num font-bold text-navy"
              />
            </div>

            <div>
              <div className="flex items-end justify-between">
                <label className="label" htmlFor="qc-ph">
                  pH Strip Reading (Optional, default 7.5)
                </label>
                <span className="num text-sm font-bold text-navy">{fmt(ph, 1)}</span>
              </div>
              <input
                id="qc-ph"
                type="range"
                min={5.5}
                max={9.5}
                step={0.1}
                value={ph}
                onChange={(e) => setPh(Number(e.target.value))}
                className="mt-2 w-full"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor="qc-dist">
                  District / Location
                </label>
                <button
                  type="button"
                  onClick={useGps}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal hover:underline"
                >
                  <LocateFixed size={12} /> Use GPS
                </button>
              </div>
              <select
                id="qc-dist"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setGpsCoords(null);
                }}
                className="input mt-1.5 font-medium"
              >
                {(districts || [])
                  .slice()
                  .sort((a, b) => a.district.localeCompare(b.district))
                  .map((d) => (
                    <option key={d.district} value={d.district}>
                      {d.district}
                    </option>
                  ))}
              </select>
              {gpsNote ? <p className="mt-1 text-[11px] text-muted">{gpsNote}</p> : null}
            </div>

            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? <Spinner size={15} /> : <Play size={15} />}
              Run Quick Water Safety Check
            </button>
          </form>
        </SectionCard>

        {/* Right: Results */}
        <div className="space-y-5 lg:col-span-7">
          {error ? <ErrorState message={error} /> : null}

          {result ? (
            <>
              <div
                className="card overflow-hidden border-l-4 p-5"
                style={{ borderLeftColor: verdict?.color || PALETTE.teal }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="label">4-Feature Citizen ML Consensus</p>
                    <h2
                      className="mt-1 text-xl font-extrabold"
                      style={{ color: verdict?.color || PALETTE.navy }}
                    >
                      {verdict?.label}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      Location: {result.inputs?.location_source} ·{" "}
                      <strong>
                        {verdict?.potable_votes}/{verdict?.total_models}
                      </strong>{" "}
                      models agree · SVM Confidence {fmt(verdict?.svm_confidence_pct, 1)}%
                    </p>
                  </div>
                  <span className="rounded-lg bg-mist px-3 py-1.5 text-xs font-bold text-navy">
                    SVR Est. Hardness: {fmt(est?.svr_hardness_mg_l, 0)} mg/L
                  </span>
                </div>

                {verdict?.needs_lab_escalation ? (
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-warn/35 bg-warn/10 p-3 text-xs text-[#7D5512]">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <div>
                      <strong>Borderline Lab Escalation Recommended:</strong>{" "}
                      {verdict.escalation_reason}
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-success/30 bg-success/10 p-3 text-xs text-[#196E4F]">
                    <CheckCircle2 size={16} className="mt-0.5 shrink-0" />
                    <span>{verdict?.escalation_reason}</span>
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
                  {[
                    { name: "Decision Tree (4F)", data: result.models?.decision_tree_4f },
                    { name: "SVM RBF (4F)", data: result.models?.svm_rbf_4f },
                    { name: "Logistic Reg (4F)", data: result.models?.logistic_reg_4f },
                  ].map((m) => (
                    <div key={m.name} className="rounded-lg bg-mist px-2 py-2.5">
                      <p className="text-[10.5px] font-semibold text-muted">{m.name}</p>
                      <p
                        className="mt-1 font-bold"
                        style={{
                          color: m.data?.vote === 1 ? PALETTE.success : PALETTE.danger,
                        }}
                      >
                        {m.data?.verdict}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Purifier + Water Conservation */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <SectionCard
                  title="Purifier & RO Water Savings"
                  subtitle="Avoid unnecessary RO brine wastage"
                  bodyClass="p-5 space-y-3"
                >
                  <div
                    className="rounded-xl px-4 py-3 text-white"
                    style={{ backgroundColor: purifier?.color || PALETTE.teal }}
                  >
                    <p className="text-sm font-extrabold">{purifier?.tech}</p>
                    <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider opacity-90">
                      {purifier?.tag}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-ink/85">{purifier?.reason}</p>
                  <div className="flex items-center justify-between rounded-lg bg-mist px-3.5 py-2.5 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-muted">
                      <Droplets size={14} className="text-teal" /> Annual Water Saved
                    </span>
                    <span className="num font-extrabold text-navy">
                      {fmt(purifier?.water_saved_liters_yr, 0)} L/yr
                    </span>
                  </div>
                  <p className="text-[11px] text-muted">{purifier?.ro_note}</p>
                </SectionCard>

                {/* KNN Imputed Chemistry */}
                <SectionCard
                  title="KNN-Imputed Geochemistry"
                  subtitle="Unmeasured ions estimated from local CGWB wells"
                  bodyClass="p-5 space-y-3"
                >
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-mist p-2.5">
                      <p className="text-[10.5px] text-muted">Est. Calcium</p>
                      <p className="num font-bold text-navy">{fmt(est?.imputed_calcium, 1)} mg/L</p>
                    </div>
                    <div className="rounded-lg bg-mist p-2.5">
                      <p className="text-[10.5px] text-muted">Est. Magnesium</p>
                      <p className="num font-bold text-navy">{fmt(est?.imputed_magnesium, 1)} mg/L</p>
                    </div>
                    <div className="rounded-lg bg-mist p-2.5">
                      <p className="text-[10.5px] text-muted">Est. Chloride</p>
                      <p className="num font-bold text-navy">{fmt(est?.imputed_chloride, 1)} mg/L</p>
                    </div>
                    <div className="rounded-lg bg-mist p-2.5">
                      <p className="text-[10.5px] text-muted">Est. SAR</p>
                      <p className="num font-bold text-navy">{fmt(est?.imputed_sar, 2)}</p>
                    </div>
                  </div>
                  {ord?.cluster_info ? (
                    <div className="flex items-start gap-2 rounded-lg border border-[#E4EBF4] px-3 py-2.5 text-xs">
                      <Sparkles size={14} className="mt-0.5 shrink-0 text-teal" />
                      <div>
                        <p className="font-bold text-navy">
                          Aquifer Facies: {ord.cluster_info.name}
                        </p>
                        <p className="text-[10.5px] text-muted">
                          PCA Projection: ({fmt(ord.pc1, 2)}, {fmt(ord.pc2, 2)})
                        </p>
                      </div>
                    </div>
                  ) : null}
                </SectionCard>
              </div>

              {/* Lab vs Field Model Trade-off */}
              <SectionCard
                title="ML Feature-Reduction Benchmark (10-Ion Lab vs. 4-Input Pocket TDS)"
                subtitle="Quantifies accuracy retained when citizens only have a TDS meter + location"
                bodyClass="p-5 space-y-3"
              >
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Beaker size={12} /> Full 10-Feature Lab SVM
                      </span>
                      <span className="num text-navy">{bench?.full_10f_svm_acc_pct}%</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar value={bench?.full_10f_svm_acc_pct} color={PALETTE.navy} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-muted">
                        <Gauge size={12} /> Quick 4-Feature SVM
                      </span>
                      <span className="num text-teal">{bench?.quick_4f_svm_acc_pct}%</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar value={bench?.quick_4f_svm_acc_pct} color={PALETTE.teal} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="inline-flex items-center gap-1 text-muted">
                        <ShieldCheck size={12} /> Quick 4-Feature DT
                      </span>
                      <span className="num text-success">{bench?.quick_4f_dt_acc_pct}%</span>
                    </div>
                    <div className="mt-1.5">
                      <ProgressBar value={bench?.quick_4f_dt_acc_pct} color={PALETTE.success} />
                    </div>
                  </div>
                </div>
                <p className="text-[11px] text-muted">
                  SVR Hardness Estimation from 4 field inputs achieves{" "}
                  <strong>R² = {fmt(bench?.quick_4f_hardness_r2, 3)}</strong> (MAE ±
                  {fmt(bench?.quick_4f_hardness_mae, 1)} mg/L), making pocket TDS screening reliable
                  outside the 420–700 mg/L borderline zone.
                </p>
              </SectionCard>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
