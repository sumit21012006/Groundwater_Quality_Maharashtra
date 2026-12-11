"""
HydroML — Field, Spatial & Agricultural Intelligence Router
Adds hyperlocal village/GPS well lookup, pocket-TDS citizen quick-check,
and farmer irrigation/SAR ML advisory without altering existing endpoints.
"""

import json
import math
import pickle
from pathlib import Path
from typing import Dict, List, Optional

import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel, Field

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_FEAT = BASE_DIR / "data" / "maharashtra_features.csv"
DATA_RAW = BASE_DIR / "data" / "cgwb_maharashtra_groundwater_1961_2025.csv"
MODELS_DIR = BASE_DIR / "dashboard" / "models"


def _load_pkl(name: str):
    p = MODELS_DIR / name
    if not p.exists():
        raise FileNotFoundError(f"Field model missing: {p}")
    with open(p, "rb") as f:
        return pickle.load(f)


def haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(min(1.0, math.sqrt(a)))


def classify_ussl_ec(ec: float) -> str:
    if ec < 250:
        return "C1 (Low Salinity)"
    if ec < 750:
        return "C2 (Medium Salinity)"
    if ec < 2250:
        return "C3 (High Salinity)"
    return "C4 (Very High Salinity)"


def classify_ussl_sar(sar: float) -> str:
    if sar < 10:
        return "S1 (Low Sodium)"
    if sar < 18:
        return "S2 (Medium Sodium)"
    if sar < 26:
        return "S3 (High Sodium)"
    return "S4 (Very High Sodium)"


def build_field_router(
    df_feat: pd.DataFrame,
    shared_models: Dict,
    cluster_info: Dict,
    district_coords: Dict,
) -> APIRouter:
    router = APIRouter(prefix="/api", tags=["Field & Societal Intelligence"])

    # Load raw administrative columns (1-to-1 aligned with maharashtra_features.csv)
    raw_admin = pd.read_csv(DATA_RAW, usecols=["Tehsil", "Village"], low_memory=False)
    enriched = df_feat.copy()
    enriched["tehsil"] = raw_admin["Tehsil"].fillna("-").astype(str).str.strip()
    enriched["village"] = raw_admin["Village"].fillna("-").astype(str).str.strip()
    enriched["sample_dt"] = pd.to_datetime(enriched["sample_date"], dayfirst=True, errors="coerce")

    geochem_cols = [
        "ph", "ec", "total_hardness", "calcium", "magnesium", "sodium",
        "chloride", "sulphate", "bicarbonate", "tds_calc", "sar",
    ]
    X_geo_sc = shared_models["geo_scaler"].transform(enriched[geochem_cols].values)
    enriched["cluster_id"] = shared_models["kmeans"].predict(X_geo_sc)
    centroids = shared_models["kmeans"].cluster_centers_
    enriched["centroid_dist"] = np.linalg.norm(
        X_geo_sc - centroids[enriched["cluster_id"].values], axis=1
    )
    enriched["year"] = enriched["sample_dt"].dt.year.fillna(2016).astype(int)
    enriched["irrigation_label"] = np.where(
        (enriched["ec"] >= 2250) | (enriched["sar"] >= 10.0),
        "High Hazard (C4 / S2–S4)",
        np.where(
            enriched["ec"] >= 750,
            "Moderate Salinity (C3 / S1)",
            "Safe for All Crops (C1–C2 / S1)",
        ),
    )
    enriched["purifier_label"] = np.where(
        enriched["tds_calc"] > 1000,
        "RO + UV + Remineralizer",
        np.where(
            enriched["total_hardness"] > 380,
            "Ion-Exchange Softener + UV",
            "UV + Carbon (No RO Needed)",
        ),
    )

    # Aggregate 1,758 unique CGWB monitoring stations
    stations_df = (
        enriched.sort_values("sample_dt")
        .groupby(["station", "district"], as_index=False)
        .agg(
            tehsil=("tehsil", "last"),
            village=("village", "last"),
            latitude=("latitude", "mean"),
            longitude=("longitude", "mean"),
            records=("station", "count"),
            latest_year=("sample_dt", lambda s: int(s.dt.year.max()) if s.notna().any() else 2024),
            mean_hardness=("total_hardness", "mean"),
            mean_tds=("tds_calc", "mean"),
            mean_ec=("ec", "mean"),
            mean_ph=("ph", "mean"),
            mean_sar=("sar", "mean"),
            mean_wqi=("wqi", "mean"),
            potable_rate=("is_potable", "mean"),
            cluster_id=("cluster_id", lambda s: int(s.mode().iloc[0])),
            anomaly_score=("centroid_dist", "mean"),
        )
    )

    # Flag top 10% geochemical anomaly stations within their cluster as local hotspots
    anomaly_thresh = float(stations_df["anomaly_score"].quantile(0.90))
    stations_df["is_hotspot"] = stations_df["anomaly_score"] >= anomaly_thresh

    for col in ["mean_hardness", "mean_tds", "mean_ec", "mean_sar", "mean_wqi", "anomaly_score"]:
        stations_df[col] = stations_df[col].round(1)
    stations_df["mean_ph"] = stations_df["mean_ph"].round(2)
    stations_df["potable_rate"] = stations_df["potable_rate"].round(3)
    stations_df["latitude"] = stations_df["latitude"].round(5)
    stations_df["longitude"] = stations_df["longitude"].round(5)

    station_records = stations_df.to_dict(orient="records")
    station_lats = stations_df["latitude"].values
    station_lons = stations_df["longitude"].values

    # Load field, spatial & agricultural ML models
    field_models = {
        "sp_hard": _load_pkl("spatial_knn_hardness.pkl"),
        "sp_tds": _load_pkl("spatial_knn_tds.pkl"),
        "sp_ec": _load_pkl("spatial_knn_ec.pkl"),
        "sp_sar": _load_pkl("spatial_knn_sar.pkl"),
        "sp_pot": _load_pkl("spatial_knn_potable.pkl"),
        "quick_scaler": _load_pkl("quick_scaler.pkl"),
        "quick_dt": _load_pkl("quick_dt.pkl"),
        "quick_svm": _load_pkl("quick_svm.pkl"),
        "quick_lr": _load_pkl("quick_lr.pkl"),
        "quick_svr_hard": _load_pkl("quick_svr_hardness.pkl"),
        "quick_knn_ions": _load_pkl("quick_knn_ions.pkl"),
        "agri_scaler": _load_pkl("agri_scaler.pkl"),
        "agri_svm": _load_pkl("agri_cls_svm.pkl"),
        "agri_dt": _load_pkl("agri_cls_dt.pkl"),
        "agri_sar_knn": _load_pkl("agri_sar_knn.pkl"),
    }

    metrics_path = MODELS_DIR / "field_models_metrics.json"
    field_metrics = json.loads(metrics_path.read_text(encoding="utf-8")) if metrics_path.exists() else {}

    def resolve_coords(lat: Optional[float], lon: Optional[float], district: Optional[str]):
        if lat is not None and lon is not None:
            return float(lat), float(lon), "GPS / Custom Coordinates"
        if district:
            for k, v in district_coords.items():
                if k.lower() == district.strip().lower():
                    return float(v[0]), float(v[1]), f"{k} District Centroid"
        return 19.75, 75.71, "Maharashtra Centroid"

    def purifier_advice(tds: float, hardness: float):
        if tds > 1000:
            return {
                "tech": "RO + UV + Remineralizer",
                "tag": "MANDATORY RO SYSTEM",
                "color": "#DC5A5A",
                "reason": f"TDS ({tds:.0f} mg/L) exceeds 1,000 mg/L. Membrane separation needed to remove excess dissolved salts.",
                "water_saved_liters_yr": 0,
                "ro_note": "Install reject-water reuse (for mopping/gardening) to recover up to 60% of RO brine reject.",
            }
        if hardness > 380:
            return {
                "tech": "Ion-Exchange Softener + UV",
                "tag": "SOFTENER RECOMMENDED (NO RO NEEDED)",
                "color": "#E9A23B",
                "reason": f"Hardness ({hardness:.0f} mg/L) causes appliance scaling & kidney-stone load, while TDS ({tds:.0f} mg/L) does not require RO.",
                "water_saved_liters_yr": 18250,
                "ro_note": "Avoiding RO saves ~18,250 L/year of groundwater reject for a family of 4.",
            }
        return {
            "tech": "UV + Activated Carbon Filter",
            "tag": "NO RO NEEDED (SAVE WATER & MONEY)",
            "color": "#269B72",
            "reason": f"TDS ({tds:.0f} mg/L) and Hardness ({hardness:.0f} mg/L) are safe. Unnecessary RO wastes 60–75% water and strips minerals.",
            "water_saved_liters_yr": 21900,
            "ro_note": "Saves ~21,900 L/year of groundwater and ₹6,000–₹10,000 in purifier cost vs. buying an RO unit.",
        }

    # ── Schemas ───────────────────────────────────────────────────────────────
    class SpatialLookupInput(BaseModel):
        latitude: float = Field(..., ge=15.0, le=23.0)
        longitude: float = Field(..., ge=72.0, le=82.0)
        k: int = Field(5, ge=1, le=15)

    class QuickCheckInput(BaseModel):
        tds: float = Field(480.0, ge=10.0, le=10000.0)
        ph: float = Field(7.5, ge=4.0, le=11.0)
        latitude: Optional[float] = Field(None, ge=15.0, le=23.0)
        longitude: Optional[float] = Field(None, ge=72.0, le=82.0)
        district: Optional[str] = None

    class AgriAssessInput(BaseModel):
        ec: Optional[float] = Field(None, ge=10.0, le=15000.0)
        tds: Optional[float] = Field(None, ge=10.0, le=10000.0)
        ph: float = Field(7.6, ge=4.0, le=11.0)
        sar: Optional[float] = Field(None, ge=0.0, le=50.0)
        latitude: Optional[float] = Field(None, ge=15.0, le=23.0)
        longitude: Optional[float] = Field(None, ge=72.0, le=82.0)
        district: Optional[str] = None
        crop: str = Field("Sugarcane", description="Primary crop grown")

    # ── Endpoints ─────────────────────────────────────────────────────────────
    @router.get("/stations")
    def list_stations(
        district: Optional[str] = None,
        q: Optional[str] = None,
        cluster: Optional[int] = Query(None, ge=0, le=2),
        hotspots_only: bool = False,
        limit: int = Query(1800, ge=1, le=2000),
    ):
        filtered = station_records
        if district and district.lower() != "all":
            dl = district.strip().lower()
            filtered = [s for s in filtered if s["district"].lower() == dl]
        if cluster is not None:
            filtered = [s for s in filtered if s["cluster_id"] == cluster]
        if hotspots_only:
            filtered = [s for s in filtered if s["is_hotspot"]]
        if q and q.strip():
            ql = q.strip().lower()
            filtered = [
                s for s in filtered
                if ql in s["station"].lower()
                or ql in s["village"].lower()
                or ql in s["tehsil"].lower()
                or ql in s["district"].lower()
            ]

        return {
            "total_stations": len(station_records),
            "filtered_count": len(filtered),
            "hotspot_count": sum(1 for s in filtered if s["is_hotspot"]),
            "stations": filtered[:limit],
            "cluster_info": cluster_info,
            "metrics": field_metrics,
        }

    @router.post("/spatial-lookup")
    def spatial_lookup(inp: SpatialLookupInput):
        dists = [
            (i, haversine_km(inp.latitude, inp.longitude, float(station_lats[i]), float(station_lons[i])))
            for i in range(len(station_records))
        ]
        dists.sort(key=lambda x: x[1])
        nearest = [
            {**station_records[idx], "distance_km": round(dist_km, 2)}
            for idx, dist_km in dists[: inp.k]
        ]

        coord_rad = np.radians([[inp.latitude, inp.longitude]])
        pred_hard = float(field_models["sp_hard"].predict(coord_rad)[0])
        pred_tds = float(field_models["sp_tds"].predict(coord_rad)[0])
        pred_ec = float(field_models["sp_ec"].predict(coord_rad)[0])
        pred_sar = float(field_models["sp_sar"].predict(coord_rad)[0])
        pred_pot = int(field_models["sp_pot"].predict(coord_rad)[0])
        pot_prob = float(field_models["sp_pot"].predict_proba(coord_rad)[0][1])

        nearest_cluster_id = nearest[0]["cluster_id"] if nearest else 0

        return {
            "query": {"latitude": inp.latitude, "longitude": inp.longitude},
            "interpolated": {
                "hardness": round(pred_hard, 1),
                "tds": round(pred_tds, 1),
                "ec": round(pred_ec, 1),
                "sar": round(pred_sar, 2),
                "is_potable": bool(pred_pot == 1),
                "potable_probability_pct": round(pot_prob * 100, 1),
                "verdict": "LIKELY POTABLE" if pred_pot == 1 else "POTABILITY RISK",
                "cluster_id": nearest_cluster_id,
                "cluster_info": cluster_info.get(nearest_cluster_id),
                "purifier": purifier_advice(pred_tds, pred_hard),
                "ussl_salinity": classify_ussl_ec(pred_ec),
                "ussl_sodicity": classify_ussl_sar(pred_sar),
            },
            "nearest_stations": nearest,
            "model_metrics": field_metrics.get("spatial_knn", {}),
        }

    @router.post("/quick-check")
    def citizen_quick_check(inp: QuickCheckInput):
        lat, lon, loc_label = resolve_coords(inp.latitude, inp.longitude, inp.district)
        X_q = np.array([[inp.tds, inp.ph, lat, lon]])
        X_q_sc = field_models["quick_scaler"].transform(X_q)

        dt_v = int(field_models["quick_dt"].predict(X_q)[0])
        svm_v = int(field_models["quick_svm"].predict(X_q_sc)[0])
        svm_prob = float(field_models["quick_svm"].predict_proba(X_q_sc)[0][1])
        lr_v = int(field_models["quick_lr"].predict(X_q_sc)[0])

        votes = [dt_v, svm_v, lr_v]
        potable = sum(votes) >= 2

        est_hard = float(field_models["quick_svr_hard"].predict(X_q_sc)[0])
        imputed_ions = field_models["quick_knn_ions"].predict(X_q_sc)[0]
        # ION_TARGET_COLS = ["ec", "calcium", "magnesium", "sodium", "chloride", "sulphate", "bicarbonate", "sar"]
        est_ec, est_ca, est_mg, est_na, est_cl, est_so4, est_hco3, est_sar = [
            float(v) for v in imputed_ions
        ]

        # Project onto existing 11-feature PCA + KMeans space using ML-imputed ions
        X_geo = np.array([[
            inp.ph, est_ec, est_hard, est_ca, est_mg, est_na,
            est_cl, est_so4, est_hco3, inp.tds, est_sar,
        ]])
        X_geo_sc = shared_models["geo_scaler"].transform(X_geo)
        pca_xy = shared_models["pca"].transform(X_geo_sc)[0]
        cluster_id = int(shared_models["kmeans"].predict(X_geo_sc)[0])

        # Borderline uncertainty detection
        split_vote = sum(votes) in (1, 2)
        borderline_tds = 420.0 <= inp.tds <= 700.0
        borderline_hard = 260.0 <= est_hard <= 340.0
        needs_lab = split_vote or borderline_tds or borderline_hard

        return {
            "inputs": {
                "tds": inp.tds,
                "ph": inp.ph,
                "latitude": round(lat, 4),
                "longitude": round(lon, 4),
                "location_source": loc_label,
            },
            "verdict": {
                "is_potable": potable,
                "label": "SAFE / POTABLE (FIELD ESTIMATE)" if potable else "NON-POTABLE / TREATMENT NEEDED",
                "color": "#269B72" if potable else "#DC5A5A",
                "potable_votes": sum(votes),
                "total_models": 3,
                "svm_confidence_pct": round(svm_prob * 100 if potable else (1 - svm_prob) * 100, 1),
                "needs_lab_escalation": needs_lab,
                "escalation_reason": (
                    "Values sit near the BIS borderline or classifiers split — confirm Calcium, Magnesium & Chloride at a taluka water lab."
                    if needs_lab
                    else "Strong consensus across all 3 reduced-feature models."
                ),
            },
            "models": {
                "decision_tree_4f": {"vote": dt_v, "verdict": "Potable" if dt_v == 1 else "Non-Potable"},
                "svm_rbf_4f": {"vote": svm_v, "verdict": "Potable" if svm_v == 1 else "Non-Potable"},
                "logistic_reg_4f": {"vote": lr_v, "verdict": "Potable" if lr_v == 1 else "Non-Potable"},
            },
            "estimated_chemistry": {
                "svr_hardness_mg_l": round(est_hard, 1),
                "imputed_ec_us_cm": round(est_ec, 0),
                "imputed_calcium": round(est_ca, 1),
                "imputed_magnesium": round(est_mg, 1),
                "imputed_chloride": round(est_cl, 1),
                "imputed_sar": round(est_sar, 2),
            },
            "purifier": purifier_advice(inp.tds, est_hard),
            "ordination": {
                "pc1": round(float(pca_xy[0]), 3),
                "pc2": round(float(pca_xy[1]), 3),
                "cluster_id": cluster_id,
                "cluster_info": cluster_info.get(cluster_id),
            },
            "comparison_benchmark": {
                "full_10f_svm_acc_pct": 98.71,
                "quick_4f_svm_acc_pct": round(field_metrics.get("quick_check", {}).get("svm_accuracy", 0.9115) * 100, 2),
                "quick_4f_dt_acc_pct": round(field_metrics.get("quick_check", {}).get("dt_accuracy", 0.9142) * 100, 2),
                "quick_4f_hardness_r2": field_metrics.get("quick_check", {}).get("svr_hardness_r2", 0.6923),
                "quick_4f_hardness_mae": field_metrics.get("quick_check", {}).get("svr_hardness_mae", 63.45),
            },
        }

    @router.post("/agriculture-assess")
    def agriculture_assess(inp: AgriAssessInput):
        if inp.ec is None and inp.tds is None:
            raise HTTPException(status_code=422, detail="Provide either EC (µS/cm) or TDS (mg/L).")

        ec_val = float(inp.ec) if inp.ec is not None else float(inp.tds) / 0.64
        tds_val = float(inp.tds) if inp.tds is not None else ec_val * 0.64
        lat, lon, loc_label = resolve_coords(inp.latitude, inp.longitude, inp.district)

        X_ag = np.array([[ec_val, inp.ph, lat, lon]])
        X_ag_sc = field_models["agri_scaler"].transform(X_ag)

        # ML-predict SAR if farmer did not supply lab Sodium/Ca/Mg
        if inp.sar is None:
            sar_val = float(field_models["agri_sar_knn"].predict(X_ag_sc)[0])
            sar_source = "ML-Estimated (KNN Field Model)"
        else:
            sar_val = float(inp.sar)
            sar_source = "Lab-Measured Input"

        # Irrigation suitability tier (0=Safe, 1=Moderate, 2=High Hazard)
        tier_svm = int(field_models["agri_svm"].predict(X_ag_sc)[0])
        tier_dt = int(field_models["agri_dt"].predict(X_ag)[0])
        tier_probs = field_models["agri_svm"].predict_proba(X_ag_sc)[0]

        # Hardness estimation for drip-irrigation emitter scaling
        X_q_sc = field_models["quick_scaler"].transform(np.array([[tds_val, inp.ph, lat, lon]]))
        est_hard = float(field_models["quick_svr_hard"].predict(X_q_sc)[0])

        tier_meta = {
            0: {
                "label": "SAFE FOR ALL CROPS (C1–C2 / S1)",
                "color": "#269B72",
                "summary": "Low salinity and low sodium hazard. Suitable for sensitive horticulture, vegetables, pulses, and drip systems.",
            },
            1: {
                "label": "MODERATE SALINITY — CROP & DRIP CARE (C3 / S1)",
                "color": "#E9A23B",
                "summary": "High salinity risk for salt-sensitive crops. Ensure good soil drainage, periodic leaching, and routine drip-line flushing.",
            },
            2: {
                "label": "HIGH SALINITY / SODICITY HAZARD (C4 / S2–S4)",
                "color": "#DC5A5A",
                "summary": "Severe risk of root-zone salt burn and clay soil crusting. Avoid sensitive crops and apply soil amendments + leaching.",
            },
        }[tier_svm]

        # Drip clogging risk based on SVR Hardness + pH
        if est_hard > 350 or (est_hard > 250 and inp.ph >= 7.8):
            drip_risk = {
                "level": "HIGH CLOGGING RISK",
                "color": "#DC5A5A",
                "schedule": "Flush laterals every 7–10 days + periodic dilute acid (phosphoric/citric) injection recommended.",
            }
        elif est_hard > 200:
            drip_risk = {
                "level": "MODERATE SCALING RISK",
                "color": "#E9A23B",
                "schedule": "Flush drip lines every 15–20 days; inspect emitters before summer peak.",
            }
        else:
            drip_risk = {
                "level": "LOW SCALING RISK",
                "color": "#269B72",
                "schedule": "Standard seasonal flushing sufficient; low CaCO₃ precipitation.",
            }

        # Crop matrix tailored to Maharashtra agriculture
        crops = [
            {"name": "Cotton / Pearl Millet (Bajra) / Sorghum", "ec_max": 3000, "tolerance": "Salt-Tolerant"},
            {"name": "Wheat / Mustard / Pomegranate", "ec_max": 2000, "tolerance": "Moderately Tolerant"},
            {"name": "Sugarcane / Soybean / Maize", "ec_max": 1300, "tolerance": "Moderately Sensitive"},
            {"name": "Grapes / Onion / Tomato / Pulses", "ec_max": 850, "tolerance": "Salt-Sensitive"},
        ]
        crop_guidance = []
        for c in crops:
            if ec_val <= c["ec_max"] * 0.85 and sar_val < 10:
                status = "Suitable"
            elif ec_val <= c["ec_max"] * 1.25 and sar_val < 12:
                status = "Manageable (Leaching Needed)"
            else:
                status = "Yield Loss Risk"
            crop_guidance.append({**c, "status": status})

        # Gypsum guidance (tonnes/hectare advisory when sodicity/alkalinity elevated)
        gypsum_needed = sar_val >= 6.0 or (inp.ph >= 8.3 and ec_val >= 1500)
        gypsum_advice = (
            f"Apply ~{round(max(1.0, (sar_val - 4.0) * 0.45), 1)} tonnes/ha agricultural Gypsum (CaSO₄·2H₂O) before monsoon & incorporate organic compost to displace Na⁺."
            if gypsum_needed
            else "No chemical gypsum required currently; maintain farmyard manure (FYM) to preserve soil porosity."
        )

        return {
            "inputs": {
                "ec_us_cm": round(ec_val, 0),
                "tds_mg_l": round(tds_val, 0),
                "ph": inp.ph,
                "sar": round(sar_val, 2),
                "sar_source": sar_source,
                "location_source": loc_label,
                "selected_crop": inp.crop,
            },
            "ussl": {
                "salinity_class": classify_ussl_ec(ec_val),
                "sodicity_class": classify_ussl_sar(sar_val),
                "tier_id": tier_svm,
                "dt_agreement": tier_svm == tier_dt,
                "confidence_pct": round(float(tier_probs[tier_svm]) * 100, 1),
                **tier_meta,
            },
            "drip_irrigation": {
                "estimated_hardness_mg_l": round(est_hard, 1),
                **drip_risk,
            },
            "soil_amendment": {
                "gypsum_recommended": gypsum_needed,
                "advice": gypsum_advice,
            },
            "crop_guidance": crop_guidance,
            "model_metrics": field_metrics.get("agriculture", {}),
        }

    @router.get("/bi-analytics")
    def bi_analytics(
        district: Optional[str] = None,
        cluster: Optional[int] = Query(None, ge=0, le=2),
        year_from: int = Query(2000, ge=2000, le=2025),
        year_to: int = Query(2024, ge=2000, le=2025),
    ):
        sub = enriched[(enriched["year"] >= year_from) & (enriched["year"] <= year_to)]
        if district and district.lower() != "all":
            sub = sub[sub["district"].str.lower() == district.strip().lower()]
        if cluster is not None:
            sub = sub[sub["cluster_id"] == cluster]

        if sub.empty:
            return {
                "kpis": {
                    "total_samples": 0,
                    "unique_stations": 0,
                    "avg_hardness": 0.0,
                    "avg_tds": 0.0,
                    "avg_wqi": 0.0,
                    "potable_pct": 0.0,
                },
                "yearly_trend": [],
                "wqi_breakdown": [],
                "cluster_breakdown": [],
                "irrigation_breakdown": [],
                "purifier_breakdown": [],
                "district_comparison": [],
                "station_table": [],
            }

        kpis = {
            "total_samples": int(len(sub)),
            "unique_stations": int(sub["station"].nunique()),
            "avg_hardness": round(float(sub["total_hardness"].mean()), 1),
            "avg_tds": round(float(sub["tds_calc"].mean()), 1),
            "avg_wqi": round(float(sub["wqi"].mean()), 1),
            "potable_pct": round(float(sub["is_potable"].mean() * 100), 1),
        }

        yr_df = (
            sub.groupby("year", as_index=False)
            .agg(
                samples=("station", "count"),
                avg_hardness=("total_hardness", "mean"),
                avg_tds=("tds_calc", "mean"),
                avg_ec=("ec", "mean"),
                potable_pct=("is_potable", lambda s: float(s.mean() * 100)),
            )
            .sort_values("year")
        )
        yearly_trend = [
            {
                "year": int(r["year"]),
                "samples": int(r["samples"]),
                "avg_hardness": round(float(r["avg_hardness"]), 1),
                "avg_tds": round(float(r["avg_tds"]), 1),
                "avg_ec": round(float(r["avg_ec"]), 0),
                "potable_pct": round(float(r["potable_pct"]), 1),
            }
            for _, r in yr_df.iterrows()
        ]

        wqi_order = ["Excellent", "Good", "Poor", "Very Poor", "Unsuitable"]
        wqi_colors = {
            "Excellent": "#269B72",
            "Good": "#087E8B",
            "Poor": "#E9A23B",
            "Very Poor": "#E07A3F",
            "Unsuitable": "#DC5A5A",
        }
        wqi_counts = sub["wqi_class"].value_counts().to_dict()
        total_n = len(sub)
        wqi_breakdown = [
            {
                "name": grade,
                "count": int(wqi_counts.get(grade, 0)),
                "pct": round(wqi_counts.get(grade, 0) * 100.0 / total_n, 1),
                "color": wqi_colors[grade],
            }
            for grade in wqi_order
            if wqi_counts.get(grade, 0) > 0
        ]

        cl_counts = sub["cluster_id"].value_counts().to_dict()
        cluster_breakdown = [
            {
                "cluster_id": int(cid),
                "name": cluster_info[cid]["name"],
                "count": int(cl_counts.get(cid, 0)),
                "pct": round(cl_counts.get(cid, 0) * 100.0 / total_n, 1),
                "color": cluster_info[cid]["color"],
            }
            for cid in (0, 2, 1)
        ]

        irr_colors = {
            "Safe for All Crops (C1–C2 / S1)": "#269B72",
            "Moderate Salinity (C3 / S1)": "#E9A23B",
            "High Hazard (C4 / S2–S4)": "#DC5A5A",
        }
        irr_counts = sub["irrigation_label"].value_counts().to_dict()
        irrigation_breakdown = [
            {
                "name": k,
                "count": int(v),
                "pct": round(v * 100.0 / total_n, 1),
                "color": irr_colors.get(k, "#087E8B"),
            }
            for k, v in irr_counts.items()
        ]

        pur_colors = {
            "UV + Carbon (No RO Needed)": "#269B72",
            "Ion-Exchange Softener + UV": "#E9A23B",
            "RO + UV + Remineralizer": "#DC5A5A",
        }
        pur_counts = sub["purifier_label"].value_counts().to_dict()
        purifier_breakdown = [
            {
                "name": k,
                "count": int(v),
                "pct": round(v * 100.0 / total_n, 1),
                "color": pur_colors.get(k, "#087E8B"),
            }
            for k, v in pur_counts.items()
        ]

        dist_df = (
            sub.groupby("district", as_index=False)
            .agg(
                samples=("station", "count"),
                avg_hardness=("total_hardness", "mean"),
                avg_tds=("tds_calc", "mean"),
                potable_pct=("is_potable", lambda s: float(s.mean() * 100)),
            )
            .sort_values("avg_hardness", ascending=False)
        )
        district_comparison = [
            {
                "district": r["district"],
                "samples": int(r["samples"]),
                "avg_hardness": round(float(r["avg_hardness"]), 1),
                "avg_tds": round(float(r["avg_tds"]), 1),
                "potable_pct": round(float(r["potable_pct"]), 1),
            }
            for _, r in dist_df.head(15).iterrows()
        ]

        st_df = (
            sub.groupby(["station", "district"], as_index=False)
            .agg(
                tehsil=("tehsil", "last"),
                village=("village", "last"),
                samples=("station", "count"),
                avg_hardness=("total_hardness", "mean"),
                avg_tds=("tds_calc", "mean"),
                avg_sar=("sar", "mean"),
                potable_pct=("is_potable", lambda s: float(s.mean() * 100)),
                cluster_id=("cluster_id", lambda s: int(s.mode().iloc[0])),
            )
            .sort_values("avg_hardness", ascending=False)
        )
        station_table = [
            {
                "station": r["station"],
                "district": r["district"],
                "tehsil": r["tehsil"],
                "village": r["village"],
                "samples": int(r["samples"]),
                "avg_hardness": round(float(r["avg_hardness"]), 1),
                "avg_tds": round(float(r["avg_tds"]), 1),
                "avg_sar": round(float(r["avg_sar"]), 2),
                "potable_pct": round(float(r["potable_pct"]), 1),
                "cluster_name": cluster_info[int(r["cluster_id"])]["name"],
            }
            for _, r in st_df.head(60).iterrows()
        ]

        return {
            "kpis": kpis,
            "yearly_trend": yearly_trend,
            "wqi_breakdown": wqi_breakdown,
            "cluster_breakdown": cluster_breakdown,
            "irrigation_breakdown": irrigation_breakdown,
            "purifier_breakdown": purifier_breakdown,
            "district_comparison": district_comparison,
            "station_table": station_table,
        }

    return router
