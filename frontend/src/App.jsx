import { useCallback, useEffect, useState } from "react";
import Sidebar, { NAV_ITEMS } from "./components/Sidebar.jsx";
import TopBar from "./components/TopBar.jsx";
import OfflineBanner from "./components/OfflineBanner.jsx";
import CommandCenter from "./pages/CommandCenter.jsx";
import DistrictIntelligence from "./pages/DistrictIntelligence.jsx";
import MLTerminal from "./pages/MLTerminal.jsx";
import DiagnosticsGallery from "./pages/DiagnosticsGallery.jsx";
import VillageWellFinder from "./pages/VillageWellFinder.jsx";
import CitizenQuickCheck from "./pages/CitizenQuickCheck.jsx";
import FarmerAdvisor from "./pages/FarmerAdvisor.jsx";
import HistoricalBI from "./pages/HistoricalBI.jsx";
import { getJSON } from "./lib/api.js";
import { clockTime } from "./lib/format.js";

const PAGE_META = {
  overview: {
    title: "Government Command Center",
    subtitle: "Maharashtra Groundwater Monitoring — 35 Districts",
    crumb: "Command Center",
  },
  bi: {
    title: "Historical BI Analytics Dashboard (2000–2024)",
    subtitle: "Interactive year, district & aquifer slicers across 18,249 CGWB samples",
    crumb: "Historical BI Dashboard",
  },
  district: {
    title: "District Intelligence",
    subtitle: "Hydrochemical profiling, BIS compliance and purifier advisory",
    crumb: "District Intelligence",
  },
  ml: {
    title: "ML Testing Terminal",
    subtitle: "Live 5-model consensus, hardness regression and PCA ordination",
    crumb: "ML Testing Terminal",
  },
  gallery: {
    title: "ML Diagnostics Gallery",
    subtitle: "Evaluation figures exported from the analysis notebook",
    crumb: "Diagnostics Gallery",
  },
  village: {
    title: "Village & Nearest Well Finder",
    subtitle: "Hyperlocal Spatial KNN interpolation across 1,850 geo-coded CGWB stations",
    crumb: "Village & Well Finder",
  },
  quick: {
    title: "Citizen Pocket-TDS Quick Check",
    subtitle: "4-feature reduced ML screening & RO water-savings calculator (no lab report needed)",
    crumb: "Citizen Quick Check",
  },
  farmer: {
    title: "Farmer Irrigation & Soil Advisor",
    subtitle: "USSL Salinity–Sodicity ML classification, KNN SAR estimation & drip clogging check",
    crumb: "Farmer Irrigation Advisor",
  },
};

export default function App() {
  const [page, setPage] = useState("overview");
  const [district, setDistrict] = useState("");
  const [health, setHealth] = useState({ status: "checking", data: null });
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState(null);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [retrying, setRetrying] = useState(false);

  const checkHealth = useCallback(async () => {
    try {
      const data = await getJSON("/api/health");
      setHealth({ status: "online", data });
      return true;
    } catch {
      setHealth({ status: "offline", data: null });
      return false;
    }
  }, []);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const data = await getJSON("/api/overview");
      setOverview(data);
      setUpdatedAt(clockTime());
      setDistrict((prev) => prev || data?.districts?.[0]?.district || "");
    } catch (err) {
      setOverviewError(err.message);
      setOverview(null);
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    loadOverview();
    const id = setInterval(checkHealth, 20000);
    return () => clearInterval(id);
  }, [checkHealth, loadOverview]);

  // Recover automatically once the backend comes back online.
  useEffect(() => {
    if (health.status === "online" && !overview && !overviewLoading && !retrying) {
      loadOverview();
    }
  }, [health.status, overview, overviewLoading, retrying, loadOverview]);

  const retry = async () => {
    setRetrying(true);
    await checkHealth();
    await loadOverview();
    setRetrying(false);
  };

  const navigate = (id) => {
    setPage(id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openDistrict = (name) => {
    setDistrict(name);
    navigate("district");
  };

  const meta = PAGE_META[page] || PAGE_META.overview;
  const modelCount = health.data?.models_active?.length || 12;
  const wellCount =
    overview?.metrics?.total_wells || health.data?.wells_monitored || 18249;

  return (
    <div className="min-h-screen bg-mist">
      <Sidebar
        page={page}
        onNavigate={navigate}
        health={health}
        wellCount={wellCount}
      />

      <div className="ml-[240px] flex min-h-screen flex-col">
        <TopBar
          title={meta.title}
          subtitle={meta.subtitle}
          crumb={meta.crumb}
          updatedAt={updatedAt}
          modelCount={modelCount}
        />

        <main className="flex-1 px-8 py-6">
          {health.status === "offline" ? (
            <OfflineBanner onRetry={retry} retrying={retrying} />
          ) : null}

          {page === "overview" ? (
            <CommandCenter
              overview={overview}
              loading={overviewLoading}
              error={overviewError}
              onRetry={retry}
              onSelectDistrict={openDistrict}
            />
          ) : null}

          {page === "bi" ? (
            <HistoricalBI districts={overview?.districts || []} />
          ) : null}

          {page === "district" ? (
            <DistrictIntelligence
              districts={overview?.districts || []}
              selected={district}
              onSelect={setDistrict}
            />
          ) : null}

          {page === "ml" ? <MLTerminal /> : null}

          {page === "gallery" ? <DiagnosticsGallery /> : null}

          {page === "village" ? (
            <VillageWellFinder districts={overview?.districts || []} />
          ) : null}

          {page === "quick" ? (
            <CitizenQuickCheck districts={overview?.districts || []} />
          ) : null}

          {page === "farmer" ? (
            <FarmerAdvisor districts={overview?.districts || []} />
          ) : null}
        </main>

        <footer className="border-t border-[#E4EBF4] bg-white px-8 py-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-muted">
            <span>
              HydroML · Groundwater Quality Intelligence · Data: CGWB Maharashtra (
              {Number(wellCount).toLocaleString("en-IN")} wells)
            </span>
            <span className="inline-flex items-center gap-3">
              {NAV_ITEMS.length} modules · BIS 10500:2012
            </span>
          </div>
        </footer>
      </div>
    </div>
  );
}
