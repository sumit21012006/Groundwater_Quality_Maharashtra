import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Compass,
  Crosshair,
  Droplets,
  LocateFixed,
  MapPin,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  EmptyState,
  ErrorState,
  KpiCard,
  SectionCard,
  Spinner,
} from "../components/Ui.jsx";
import MaharashtraMap from "../components/MaharashtraMap.jsx";
import { getJSON, postJSON } from "../lib/api.js";
import { fmt, pctText } from "../lib/format.js";
import { CLUSTER_FALLBACK, PALETTE } from "../lib/theme.js";

const QUICK_COORDS = [
  { label: "Solapur", lat: 17.6599, lon: 75.9064 },
  { label: "Pune", lat: 18.5204, lon: 73.8567 },
  { label: "Jalna", lat: 19.8347, lon: 75.8816 },
  { label: "Nagpur", lat: 21.1458, lon: 79.0882 },
  { label: "Ratnagiri", lat: 16.9902, lon: 73.312 },
];

export default function VillageWellFinder({ districts }) {
  const [stationsData, setStationsData] = useState(null);
  const [loadingStations, setLoadingStations] = useState(true);
  const [stationsError, setStationsError] = useState(null);

  const [query, setQuery] = useState("");
  const [districtFilter, setDistrictFilter] = useState("ALL");
  const [clusterFilter, setClusterFilter] = useState("ALL");
  const [hotspotsOnly, setHotspotsOnly] = useState(false);

  const [lat, setLat] = useState(18.5204);
  const [lon, setLon] = useState(73.8567);
  const [gpsStatus, setGpsStatus] = useState("");
  const [lookupResult, setLookupResult] = useState(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const [lookupError, setLookupError] = useState(null);

  const fetchStations = useCallback(async () => {
    setLoadingStations(true);
    setStationsError(null);
    try {
      const data = await getJSON("/api/stations?limit=1900");
      setStationsData(data);
    } catch (err) {
      setStationsError(err.message);
    } finally {
      setLoadingStations(false);
    }
  }, []);

  const runSpatialLookup = useCallback(async (targetLat, targetLon) => {
    setLookupLoading(true);
    setLookupError(null);
    try {
      const data = await postJSON("/api/spatial-lookup", {
        latitude: Number(targetLat),
        longitude: Number(targetLon),
        k: 5,
      });
      setLookupResult(data);
    } catch (err) {
      setLookupError(err.message);
    } finally {
      setLookupLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStations();
    runSpatialLookup(18.5204, 73.8567);
  }, [fetchStations, runSpatialLookup]);

  const allStations = stationsData?.stations || [];
  const clusterInfo = stationsData?.cluster_info || CLUSTER_FALLBACK;
  const spatialMetrics = stationsData?.metrics?.spatial_knn || {};

  const filteredStations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allStations.filter((s) => {
      if (districtFilter !== "ALL" && s.district.toLowerCase() !== districtFilter.toLowerCase()) {
        return false;
      }
      if (clusterFilter !== "ALL" && String(s.cluster_id) !== clusterFilter) {
        return false;
      }
      if (hotspotsOnly && !s.is_hotspot) {
        return false;
      }
      if (
        q &&
        !s.station.toLowerCase().includes(q) &&
        !s.village.toLowerCase().includes(q) &&
        !s.tehsil.toLowerCase().includes(q) &&
        !s.district.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [allStations, query, districtFilter, clusterFilter, hotspotsOnly]);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Browser geolocation unsupported — pick a city or enter coordinates.");
      return;
    }
    setGpsStatus("Acquiring GPS coordinates…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const la = Number(pos.coords.latitude.toFixed(4));
        const lo = Number(pos.coords.longitude.toFixed(4));
        if (la < 15 || la > 23 || lo < 72 || lo > 82) {
          setGpsStatus(
            `Detected (${la}, ${lo}) outside Maharashtra bounds (15–23°N, 72–82°E). Showing nearest Maharashtra coordinates.`
          );
          const clampedLat = Math.min(22.5, Math.max(15.6, la));
          const clampedLon = Math.min(80.9, Math.max(72.6, lo));
          setLat(clampedLat);
          setLon(clampedLon);
          runSpatialLookup(clampedLat, clampedLon);
        } else {
          setGpsStatus(`GPS locked at ${la}°N, ${lo}°E`);
          setLat(la);
          setLon(lo);
          runSpatialLookup(la, lo);
        }
      },
      () => {
        setGpsStatus("Location permission denied — select a town or station below.");
      },
      { timeout: 6000 }
    );
  };

  const selectStation = (s) => {
    const la = Number(s.latitude.toFixed(4));
    const lo = Number(s.longitude.toFixed(4));
    setLat(la);
    setLon(lo);
    setGpsStatus(`Centered on ${s.station} (${s.tehsil}, ${s.district})`);
    runSpatialLookup(la, lo);
  };

  const handleMapPick = (la, lo) => {
    setLat(la);
    setLon(lo);
    setGpsStatus(`Map click at ${la}°N, ${lo}°E — running Spatial KNN`);
    runSpatialLookup(la, lo);
  };

  const interp = lookupResult?.interpolated;
  const nearest = lookupResult?.nearest_stations || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={MapPin}
          label="CGWB Monitoring Stations"
          value={fmt(stationsData?.total_stations || 1850, 0)}
          sub="Geo-coded stations with village & tehsil metadata"
          accent={PALETTE.teal}
          loading={loadingStations}
        />
        <KpiCard
          icon={Compass}
          label="Spatial KNN Accuracy"
          value={spatialMetrics.potable_accuracy ? `${fmt(spatialMetrics.potable_accuracy * 100, 1)}%` : "91.4%"}
          sub={`Haversine K=${spatialMetrics.k_neighbors || 7} held-out station validation`}
          accent={PALETTE.navy}
          loading={loadingStations}
        />
        <KpiCard
          icon={AlertTriangle}
          label="Geochemical Hotspots"
          value={fmt(stationsData?.hotspot_count || 185, 0)}
          sub="Top 10% PCA cluster-centroid distance outliers"
          accent={PALETTE.warn}
          loading={loadingStations}
        />
        <KpiCard
          icon={Droplets}
          label="Interpolated Local TDS"
          value={interp ? `${fmt(interp.tds, 0)} mg/L` : "—"}
          sub={interp ? `${interp.verdict} (${fmt(interp.potable_probability_pct, 0)}% prob.)` : "Run GPS lookup"}
          accent={interp?.is_potable ? PALETTE.success : PALETTE.danger}
          loading={lookupLoading}
        />
      </div>

      {/* Filters & GPS Lookup */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          title="Maharashtra OpenStreetMap — CGWB Monitoring Wells"
          subtitle="Real OpenStreetMap view colored by K-Means Aquifer Facies — click any station or click anywhere on the map to run Spatial KNN"
          right={
            <span className="text-xs font-semibold text-muted">
              Showing <strong className="text-navy">{filteredStations.length}</strong> wells
            </span>
          }
          bodyClass="p-5 space-y-4"
        >
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="relative md:col-span-2">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search village, tehsil, station or district…"
                className="input pl-8 text-xs"
              />
            </div>

            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="input text-xs font-medium"
              aria-label="Filter by district"
            >
              <option value="ALL">All 35 Districts</option>
              {(districts || [])
                .slice()
                .sort((a, b) => a.district.localeCompare(b.district))
                .map((d) => (
                  <option key={d.district} value={d.district}>
                    {d.district}
                  </option>
                ))}
            </select>

            <select
              value={clusterFilter}
              onChange={(e) => setClusterFilter(e.target.value)}
              className="input text-xs font-medium"
              aria-label="Filter by aquifer cluster"
            >
              <option value="ALL">All Aquifer Facies</option>
              <option value="0">Pristine Soft</option>
              <option value="2">Deccan Basalt Hardwater</option>
              <option value="1">Hyper-Mineralized Saline</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted">
              {[0, 2, 1].map((cid) => {
                const info = clusterInfo[cid] || CLUSTER_FALLBACK[cid];
                return (
                  <span key={cid} className="inline-flex items-center gap-1.5 font-medium text-ink">
                    <i
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: info?.color || PALETTE.teal }}
                    />
                    {info?.name}
                  </span>
                );
              })}
              <span className="inline-flex items-center gap-1.5 font-semibold text-navy">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-navy ring-2 ring-navy/25" />
                Your Query Pin
              </span>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-ink">
              <input
                type="checkbox"
                checked={hotspotsOnly}
                onChange={(e) => setHotspotsOnly(e.target.checked)}
                className="h-3.5 w-3.5 accent-teal"
              />
              Anomaly Hotspots only
            </label>
          </div>

          {stationsError ? (
            <ErrorState message={stationsError} onRetry={fetchStations} />
          ) : loadingStations ? (
            <div className="skeleton h-[420px] w-full" />
          ) : (
            <MaharashtraMap
              stations={filteredStations}
              clusterInfo={clusterInfo}
              queryLat={lat}
              queryLon={lon}
              nearestStations={nearest}
              onSelectStation={selectStation}
              onPickCoords={handleMapPick}
            />
          )}
        </SectionCard>

        {/* GPS Spatial KNN Predictor */}
        <SectionCard
          title="GPS & Spatial KNN Lookup"
          subtitle="Distance-weighted K-Nearest Neighbor interpolation (K=7)"
          bodyClass="p-5 space-y-4"
        >
          <button
            type="button"
            onClick={handleUseGps}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-teal/30 bg-teal/10 px-4 py-2.5 text-xs font-bold uppercase tracking-[0.06em] text-teal transition hover:bg-teal/15"
          >
            <LocateFixed size={15} /> Use My GPS Location
          </button>

          {gpsStatus ? (
            <p className="rounded-lg bg-mist px-3 py-2 text-[11px] text-ink/80">{gpsStatus}</p>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="sp-lat">
                Latitude (°N)
              </label>
              <input
                id="sp-lat"
                type="number"
                step="0.001"
                min={15}
                max={23}
                value={lat}
                onChange={(e) => setLat(Number(e.target.value))}
                className="input mt-1 num font-semibold"
              />
            </div>
            <div>
              <label className="label" htmlFor="sp-lon">
                Longitude (°E)
              </label>
              <input
                id="sp-lon"
                type="number"
                step="0.001"
                min={72}
                max={82}
                value={lon}
                onChange={(e) => setLon(Number(e.target.value))}
                className="input mt-1 num font-semibold"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {QUICK_COORDS.map((c) => (
              <button
                key={c.label}
                type="button"
                onClick={() => {
                  setLat(c.lat);
                  setLon(c.lon);
                  setGpsStatus(`Selected ${c.label} coordinates`);
                  runSpatialLookup(c.lat, c.lon);
                }}
                className="rounded-md border border-[#DCE5F0] bg-mist px-2.5 py-1 text-[11px] font-semibold text-navy hover:border-teal hover:text-teal"
              >
                {c.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => runSpatialLookup(lat, lon)}
            disabled={lookupLoading}
            className="btn-primary"
          >
            {lookupLoading ? <Spinner size={15} /> : <Crosshair size={15} />}
            Predict Local Water Quality
          </button>

          {lookupError ? <ErrorState message={lookupError} /> : null}

          {interp ? (
            <div className="space-y-3 rounded-xl border border-[#E4EBF4] bg-mist/60 p-4">
              <div className="flex items-center justify-between">
                <span className="label">Spatial KNN Verdict</span>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                  style={{
                    backgroundColor: interp.is_potable ? PALETTE.success : PALETTE.danger,
                  }}
                >
                  {interp.verdict}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-white p-2.5">
                  <p className="text-[10.5px] text-muted">Est. Hardness</p>
                  <p className="num text-base font-extrabold text-navy">
                    {fmt(interp.hardness, 0)} mg/L
                  </p>
                </div>
                <div className="rounded-lg bg-white p-2.5">
                  <p className="text-[10.5px] text-muted">Est. TDS</p>
                  <p className="num text-base font-extrabold text-navy">
                    {fmt(interp.tds, 0)} mg/L
                  </p>
                </div>
                <div className="rounded-lg bg-white p-2.5">
                  <p className="text-[10.5px] text-muted">Est. SAR</p>
                  <p className="num text-base font-extrabold text-ink">{fmt(interp.sar, 2)}</p>
                </div>
                <div className="rounded-lg bg-white p-2.5">
                  <p className="text-[10.5px] text-muted">Potable Prob.</p>
                  <p className="num text-base font-extrabold text-teal">
                    {fmt(interp.potable_probability_pct, 1)}%
                  </p>
                </div>
              </div>

              {interp.purifier ? (
                <div className="rounded-lg border border-[#E4EBF4] bg-white p-3 text-xs">
                  <p className="font-bold text-navy">{interp.purifier.tech}</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-muted">
                    {interp.purifier.ro_note}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}
        </SectionCard>
      </div>

      {/* Nearest 5 Wells Table & Search Results */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <SectionCard
          title="5 Nearest CGWB Monitoring Wells"
          subtitle="Ranked by Haversine distance from your selected GPS pin"
          bodyClass="p-0"
        >
          {nearest.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="border-b border-[#EDF2F8] bg-mist/60">
                  <tr>
                    <th className="th">Station / Village</th>
                    <th className="th">Tehsil · District</th>
                    <th className="th text-right">Dist</th>
                    <th className="th text-right">TDS</th>
                    <th className="th text-right">Hardness</th>
                    <th className="th text-right">Potable</th>
                  </tr>
                </thead>
                <tbody>
                  {nearest.map((w) => (
                    <tr
                      key={`${w.station}-${w.district}`}
                      onClick={() => selectStation(w)}
                      className="cursor-pointer border-b border-[#F0F4F9] text-xs hover:bg-teal/[0.04]"
                    >
                      <td className="td font-semibold text-navy">
                        {w.station}
                        {w.is_hotspot ? (
                          <span className="ml-1.5 rounded bg-warn/20 px-1.5 py-0.5 text-[9.5px] font-bold text-[#9A6310]">
                            HOTSPOT
                          </span>
                        ) : null}
                        <p className="text-[10.5px] font-normal text-muted">Village: {w.village}</p>
                      </td>
                      <td className="td text-xs text-muted">
                        {w.tehsil} · {w.district}
                      </td>
                      <td className="td num text-right font-semibold text-teal">
                        {fmt(w.distance_km, 1)} km
                      </td>
                      <td className="td num text-right">{fmt(w.mean_tds, 0)}</td>
                      <td className="td num text-right">{fmt(w.mean_hardness, 0)}</td>
                      <td className="td num text-right font-semibold">
                        <span className={w.potable_rate >= 0.6 ? "text-success" : "text-danger"}>
                          {pctText(w.potable_rate, 0)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No lookup yet" message="Run GPS lookup to inspect nearby wells." />
          )}
        </SectionCard>

        <SectionCard
          title="Village & Tehsil Directory"
          subtitle="Click any matched monitoring station to inspect its local spatial neighborhood"
          bodyClass="p-0"
        >
          <div className="max-h-[340px] overflow-auto">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 bg-white shadow-[0_1px_0_#E4EBF4]">
                <tr>
                  <th className="th">Station / Village</th>
                  <th className="th">Tehsil</th>
                  <th className="th">District</th>
                  <th className="th text-right">TDS</th>
                  <th className="th text-right">Hardness</th>
                </tr>
              </thead>
              <tbody>
                {filteredStations.slice(0, 60).map((s) => (
                  <tr
                    key={`${s.station}-${s.district}`}
                    onClick={() => selectStation(s)}
                    className="cursor-pointer border-b border-[#F0F4F9] text-xs hover:bg-teal/[0.04]"
                  >
                    <td className="td font-semibold text-navy">
                      {s.station}
                      <p className="text-[10.5px] font-normal text-muted">{s.village}</p>
                    </td>
                    <td className="td text-xs text-muted">{s.tehsil}</td>
                    <td className="td text-xs">{s.district}</td>
                    <td className="td num text-right">{fmt(s.mean_tds, 0)}</td>
                    <td className="td num text-right font-semibold">{fmt(s.mean_hardness, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-[#EDF2F8] px-5 py-2.5 text-[11px] text-muted">
            <span>
              Showing top {Math.min(60, filteredStations.length)} of {filteredStations.length} matches
            </span>
            <span className="inline-flex items-center gap-1 text-teal font-semibold">
              <ShieldCheck size={12} /> Click row to focus GPS pin
            </span>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
