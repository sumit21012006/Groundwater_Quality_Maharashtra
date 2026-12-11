import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Droplets,
  LocateFixed,
  Play,
  Sprout,
  Wrench,
} from "lucide-react";
import { ErrorState, SectionCard, Spinner } from "../components/Ui.jsx";
import { postJSON } from "../lib/api.js";
import { fmt } from "../lib/format.js";
import { PALETTE } from "../lib/theme.js";

const CROPS = [
  "Sugarcane",
  "Cotton",
  "Soybean",
  "Grapes / Pomegranate",
  "Onion / Tomato",
  "Pearl Millet (Bajra) / Sorghum",
];

const FARM_PRESETS = [
  { label: "Konkan Orchard (EC 420)", ec: 420, ph: 7.1, district: "Ratnagiri", crop: "Grapes / Pomegranate" },
  { label: "Nashik Vineyard (EC 1,100)", ec: 1100, ph: 7.7, district: "Nashik", crop: "Grapes / Pomegranate" },
  { label: "Solapur Sugarcane (EC 1,850)", ec: 1850, ph: 7.9, district: "Solapur", crop: "Sugarcane" },
  { label: "Saline Black Soil (EC 3,200)", ec: 3200, ph: 8.3, district: "Buldhana", crop: "Cotton" },
];

export default function FarmerAdvisor({ districts }) {
  const [inputMode, setInputMode] = useState("ec");
  const [ec, setEc] = useState(1100);
  const [tds, setTds] = useState(704);
  const [ph, setPh] = useState(7.7);
  const [sarInput, setSarInput] = useState("");
  const [district, setDistrict] = useState("Nashik");
  const [crop, setCrop] = useState("Sugarcane");
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsNote, setGpsNote] = useState("");

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const runAssess = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    try {
      const data = await postJSON("/api/agriculture-assess", payload);
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    runAssess({ ec: 1100, ph: 7.7, district: "Nashik", crop: "Sugarcane" });
  }, [runAssess]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      ph: Number(ph),
      district,
      crop,
      latitude: gpsCoords?.lat ?? null,
      longitude: gpsCoords?.lon ?? null,
    };
    if (inputMode === "ec") payload.ec = Number(ec);
    else payload.tds = Number(tds);

    if (sarInput.trim() !== "") {
      payload.sar = Number(sarInput);
    }
    runAssess(payload);
  };

  const useGps = () => {
    if (!navigator.geolocation) {
      setGpsNote("GPS unavailable — using district centroid.");
      return;
    }
    setGpsNote("Acquiring farm GPS…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = Number(pos.coords.latitude.toFixed(4));
        const lo = Number(pos.coords.longitude.toFixed(4));
        if (la >= 15 && la <= 23 && lo >= 72 && lo <= 82) {
          setGpsCoords({ lat: la, lon: lo });
          setGpsNote(`Farm GPS: ${la}°N, ${lo}°E`);
        } else {
          setGpsCoords(null);
          setGpsNote("Outside Maharashtra bounds — using selected district.");
        }
      },
      () => setGpsNote("GPS permission denied — using selected district."),
      { timeout: 6000 }
    );
  };

  const ussl = result?.ussl;
  const drip = result?.drip_irrigation;
  const soil = result?.soil_amendment;
  const cropGuidance = result?.crop_guidance || [];
  const metrics = result?.model_metrics || {};

  return (
    <div className="space-y-6">
      <div className="rounded-card border border-success/25 bg-success/[0.06] px-5 py-4 text-xs leading-relaxed text-navy">
        <strong>Agricultural &amp; Rural Livelihoods ML Advisor:</strong> Translates borewell{" "}
        <strong>EC / TDS</strong>, <strong>pH</strong>, and <strong>KNN-estimated SAR</strong> into
        USSL salinity–sodicity hazard tiers, drip-irrigation emitter clogging risk, crop tolerances,
        and Gypsum (CaSO₄) soil recommendations.
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Farmer Input Form */}
        <SectionCard
          className="lg:col-span-5"
          title="Farm Borewell Parameters"
          subtitle="Works with either a lab EC meter or a pocket TDS meter"
          bodyClass="p-5 space-y-4"
        >
          <div className="flex flex-wrap gap-1.5">
            {FARM_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setInputMode("ec");
                  setEc(p.ec);
                  setTds(Math.round(p.ec * 0.64));
                  setPh(p.ph);
                  setDistrict(p.district);
                  setCrop(p.crop);
                  setSarInput("");
                  setGpsCoords(null);
                  runAssess({ ec: p.ec, ph: p.ph, district: p.district, crop: p.crop });
                }}
                className="rounded-md border border-[#DCE5F0] bg-mist px-2.5 py-1 text-[11px] font-semibold text-navy hover:border-teal hover:text-teal"
              >
                {p.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-lg bg-mist p-1">
              <button
                type="button"
                onClick={() => setInputMode("ec")}
                className={`rounded-md py-1.5 text-xs font-bold transition ${
                  inputMode === "ec" ? "bg-white text-navy shadow-sm" : "text-muted"
                }`}
              >
                EC (µS/cm)
              </button>
              <button
                type="button"
                onClick={() => setInputMode("tds")}
                className={`rounded-md py-1.5 text-xs font-bold transition ${
                  inputMode === "tds" ? "bg-white text-navy shadow-sm" : "text-muted"
                }`}
              >
                Pocket TDS (mg/L)
              </button>
            </div>

            {inputMode === "ec" ? (
              <div>
                <div className="flex items-end justify-between">
                  <label className="label" htmlFor="ag-ec">
                    Electrical Conductivity (EC)
                  </label>
                  <span className="num text-sm font-bold text-teal">{ec} µS/cm</span>
                </div>
                <input
                  id="ag-ec"
                  type="range"
                  min={100}
                  max={6000}
                  step={25}
                  value={ec}
                  onChange={(e) => setEc(Number(e.target.value))}
                  className="mt-2 w-full"
                />
                <input
                  type="number"
                  min={10}
                  max={15000}
                  value={ec}
                  onChange={(e) => setEc(Number(e.target.value))}
                  className="input mt-2 num font-bold text-navy"
                />
              </div>
            ) : (
              <div>
                <div className="flex items-end justify-between">
                  <label className="label" htmlFor="ag-tds">
                    Pocket TDS Reading
                  </label>
                  <span className="num text-sm font-bold text-teal">{tds} mg/L</span>
                </div>
                <input
                  id="ag-tds"
                  type="range"
                  min={50}
                  max={4000}
                  step={20}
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
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label" htmlFor="ag-ph">
                  Soil / Water pH
                </label>
                <input
                  id="ag-ph"
                  type="number"
                  step="0.1"
                  min={4}
                  max={11}
                  value={ph}
                  onChange={(e) => setPh(Number(e.target.value))}
                  className="input mt-1 num font-semibold"
                />
              </div>
              <div>
                <label className="label" htmlFor="ag-sar">
                  Lab SAR (Blank = ML Est.)
                </label>
                <input
                  id="ag-sar"
                  type="number"
                  step="0.1"
                  min={0}
                  max={50}
                  placeholder="Auto via KNN"
                  value={sarInput}
                  onChange={(e) => setSarInput(e.target.value)}
                  className="input mt-1 num"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="label" htmlFor="ag-dist">
                  District / Farm Location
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
                id="ag-dist"
                value={district}
                onChange={(e) => {
                  setDistrict(e.target.value);
                  setGpsCoords(null);
                }}
                className="input mt-1 font-medium"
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

            <div>
              <label className="label" htmlFor="ag-crop">
                Primary Crop
              </label>
              <select
                id="ag-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="input mt-1 font-medium"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button type="submit" disabled={loading} className="btn-primary">
              {loading ? <Spinner size={15} /> : <Play size={15} />}
              Assess Irrigation &amp; Soil Risk
            </button>
          </form>
        </SectionCard>

        {/* Right: Results */}
        <div className="space-y-5 lg:col-span-7">
          {error ? <ErrorState message={error} /> : null}

          {result ? (
            <>
              <div
                className="card border-l-4 p-5"
                style={{ borderLeftColor: ussl?.color || PALETTE.teal }}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="label">SVM + Decision Tree USSL Irrigation Verdict</p>
                    <h2
                      className="mt-1 text-xl font-extrabold"
                      style={{ color: ussl?.color || PALETTE.navy }}
                    >
                      {ussl?.label}
                    </h2>
                    <p className="mt-1 text-xs text-muted">
                      {result.inputs?.location_source} · Confidence{" "}
                      <strong>{fmt(ussl?.confidence_pct, 1)}%</strong> ·{" "}
                      {ussl?.dt_agreement ? "SVM & Decision Tree agree" : "Models differ on boundary"}
                    </p>
                  </div>
                  <span className="rounded-lg bg-mist px-3 py-1.5 text-xs font-bold text-navy">
                    USSL SVM Acc: {fmt((metrics.svm_tier_accuracy || 0.9948) * 100, 2)}%
                  </span>
                </div>

                <p className="mt-3 text-xs leading-relaxed text-ink/85">{ussl?.summary}</p>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-lg bg-mist p-3">
                    <p className="text-[10.5px] font-semibold text-muted">Salinity Hazard (EC)</p>
                    <p className="num mt-0.5 text-base font-extrabold text-navy">
                      {fmt(result.inputs?.ec_us_cm, 0)} µS/cm
                    </p>
                    <p className="mt-0.5 text-[11px] font-semibold text-teal">
                      {ussl?.salinity_class}
                    </p>
                  </div>
                  <div className="rounded-lg bg-mist p-3">
                    <p className="text-[10.5px] font-semibold text-muted">Sodium Hazard (SAR)</p>
                    <p className="num mt-0.5 text-base font-extrabold text-navy">
                      {fmt(result.inputs?.sar, 2)}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">{result.inputs?.sar_source}</p>
                  </div>
                  <div className="rounded-lg bg-mist p-3">
                    <p className="text-[10.5px] font-semibold text-muted">Sodicity Grade</p>
                    <p className="mt-0.5 text-sm font-extrabold text-navy">
                      {ussl?.sodicity_class}
                    </p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      KNN SAR MAE ±{fmt(metrics.knn_sar_mae || 0.546, 2)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Drip Scaling + Gypsum */}
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                <SectionCard
                  title="Drip-Irrigation Clogging Risk"
                  subtitle="CaCO₃ emitter scaling via SVR hardness estimate"
                  bodyClass="p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="rounded-full px-3 py-1 text-[10.5px] font-bold text-white"
                      style={{ backgroundColor: drip?.color || PALETTE.teal }}
                    >
                      {drip?.level}
                    </span>
                    <span className="num inline-flex items-center gap-1 text-xs font-bold text-navy">
                      <Droplets size={13} className="text-teal" /> Est. Hardness{" "}
                      {fmt(drip?.estimated_hardness_mg_l, 0)} mg/L
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink/85">{drip?.schedule}</p>
                </SectionCard>

                <SectionCard
                  title="Soil Structure & Gypsum Advice"
                  subtitle="Preventing clay dispersion & soil crusting"
                  bodyClass="p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <Wrench
                      size={16}
                      className={soil?.gypsum_recommended ? "text-warn" : "text-success"}
                    />
                    <span className="text-xs font-bold text-navy">
                      {soil?.gypsum_recommended
                        ? "Gypsum (CaSO₄) Amendment Recommended"
                        : "Soil Permeability Healthy"}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-ink/85">{soil?.advice}</p>
                </SectionCard>
              </div>

              {/* Crop Suitability Table */}
              <SectionCard
                title="Maharashtra Crop Suitability Matrix"
                subtitle={`Evaluated for EC ${fmt(result.inputs?.ec_us_cm, 0)} µS/cm and SAR ${fmt(
                  result.inputs?.sar,
                  2
                )}`}
                bodyClass="p-0"
              >
                <table className="w-full border-collapse">
                  <thead className="border-b border-[#EDF2F8] bg-mist/60">
                    <tr>
                      <th className="th">Crop Group</th>
                      <th className="th">Tolerance Class</th>
                      <th className="th text-right">Safe EC Limit</th>
                      <th className="th text-right">Suitability</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cropGuidance.map((c) => {
                      const ok = c.status === "Suitable";
                      const mid = c.status.startsWith("Manageable");
                      return (
                        <tr key={c.name} className="border-b border-[#F0F4F9] text-xs">
                          <td className="td font-semibold text-navy">
                            <span className="inline-flex items-center gap-1.5">
                              <Sprout size={13} className="text-teal" />
                              {c.name}
                            </span>
                          </td>
                          <td className="td text-muted">{c.tolerance}</td>
                          <td className="td num text-right">{fmt(c.ec_max, 0)} µS/cm</td>
                          <td className="td text-right">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                ok
                                  ? "bg-success/15 text-success"
                                  : mid
                                  ? "bg-warn/15 text-[#9A6310]"
                                  : "bg-danger/15 text-danger"
                              }`}
                            >
                              {ok ? (
                                <CheckCircle2 size={11} />
                              ) : (
                                <AlertTriangle size={11} />
                              )}
                              {c.status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </SectionCard>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
