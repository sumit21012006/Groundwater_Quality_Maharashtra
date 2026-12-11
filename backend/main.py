"""
HydroML — FastAPI Backend Service
Provides high-performance ML inference, PCA/KMeans cluster ordination,
geochemical intelligence endpoints, serves academic figures, and mounts the React production build.
"""

import os
import sys
import pickle
from pathlib import Path
from typing import List, Dict, Any, Optional

import numpy as np
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

try:
    from backend.field_intelligence import build_field_router
except ImportError:
    from field_intelligence import build_field_router

# ─────────────────────────────────────────────────────────────────────────────
# Paths
# ─────────────────────────────────────────────────────────────────────────────
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_PATH = BASE_DIR / "data" / "maharashtra_features.csv"
MODELS_DIR = BASE_DIR / "dashboard" / "models"
FIGURES_DIR = BASE_DIR / "reports" / "figures"
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"

# ─────────────────────────────────────────────────────────────────────────────
# Initialize FastAPI Application
# ─────────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="HydroML Intelligence API",
    description="Aquifer Intelligence and Machine Learning inference service for Maharashtra Groundwater Quality",
    version="2.0.0"
)

# Enable CORS for React frontend (Vite default: http://localhost:5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount figures static folder if it exists
if FIGURES_DIR.exists():
    app.mount("/figures", StaticFiles(directory=str(FIGURES_DIR)), name="figures")

# ─────────────────────────────────────────────────────────────────────────────
# Load Dataset & Models
# ─────────────────────────────────────────────────────────────────────────────
print("Loading CGWB Maharashtra groundwater dataset...")
df = pd.read_csv(DATA_PATH)
print(f"Loaded {len(df):,} records across {df['district'].nunique()} districts.")

def load_pickle(name: str):
    p = MODELS_DIR / name
    if not p.exists():
        raise FileNotFoundError(f"Model file missing: {p}")
    with open(p, "rb") as f:
        return pickle.load(f)

models = {
    "scaler": load_pickle("scaler.pkl"),
    "reg_scaler": load_pickle("reg_scaler.pkl"),
    "geo_scaler": load_pickle("geo_scaler.pkl"),
    "dt": load_pickle("decision_tree.pkl"),
    "svm": load_pickle("svm_rbf.pkl"),
    "knn_cls": load_pickle("knn_classifier.pkl"),
    "lr": load_pickle("logistic_regression.pkl"),
    "gnb": load_pickle("naive_bayes.pkl"),
    "svr": load_pickle("svr_rbf.pkl"),
    "knn_reg": load_pickle("knn_regressor.pkl"),
    "pca": load_pickle("pca_model.pkl"),
    "kmeans": load_pickle("kmeans_model.pkl"),
}
print("Successfully loaded all 12 ML models into memory.")

FEATURE_COLS = ['ph', 'ec', 'calcium', 'magnesium', 'sodium', 'chloride', 'sulphate', 'bicarbonate', 'tds_calc', 'sar']
GEOCHEM_COLS = ['ph', 'ec', 'total_hardness', 'calcium', 'magnesium', 'sodium', 'chloride', 'sulphate', 'bicarbonate', 'tds_calc', 'sar']

CLUSTER_INFO = {
    0: {
        "name": "Pristine Soft Aquifer",
        "color": "#269B72",
        "icon": "🟢",
        "description": "Naturally soft, low-mineralization water characteristic of Western Ghats recharge basins. Standard aeration and filtration sufficient."
    },
    1: {
        "name": "Hyper-Mineralized Saline",
        "color": "#DC5A5A",
        "icon": "🔴",
        "description": "Severe saline ingress & hyper-mineralized facies (high Cl, SO4, and EC). Mandatory dual-stage RO membrane separation."
    },
    2: {
        "name": "Deccan Basalt Hardwater",
        "color": "#E9A23B",
        "icon": "🟡",
        "description": "Deccan Traps Basaltic aquifer with high Ca-Mg bicarbonate hardness. Municipal hydrated lime Ca(OH)2 softening required."
    }
}

DISTRICT_COORDS = {
    "Ahmednagar": (19.09, 74.74), "Akola": (20.71, 77.00), "Amravati": (20.93, 77.75),
    "Aurangabad": (19.88, 75.34), "Beed": (18.99, 75.75), "Bhandara": (21.17, 79.65),
    "Buldhana": (20.53, 76.18), "Chandrapur": (19.96, 79.30), "Dhule": (20.90, 74.78),
    "Gadchiroli": (20.18, 80.00), "Gondia": (21.46, 80.20), "Hingoli": (19.72, 77.15),
    "Jalgaon": (21.00, 75.57), "Jalna": (19.84, 75.89), "Kolhapur": (16.70, 74.24),
    "Latur": (18.40, 76.56), "Mumbai": (19.08, 72.88), "Nagpur": (21.15, 79.09),
    "Nanded": (19.15, 77.32), "Nandurbar": (21.37, 74.24), "Nashik": (20.00, 73.79),
    "Osmanabad": (18.18, 76.04), "Palghar": (19.70, 72.77), "Parbhani": (19.27, 76.77),
    "Pune": (18.52, 73.86), "Raigad": (18.52, 73.18), "Ratnagiri": (16.99, 73.30),
    "Sangli": (16.86, 74.56), "Satara": (17.68, 74.00), "Sindhudurg": (16.35, 73.75),
    "Solapur": (17.69, 75.91), "Thane": (19.22, 73.00), "Wardha": (20.75, 78.60),
    "Washim": (20.11, 77.14), "Yavatmal": (20.39, 78.12),
}

def lime_dose(h):
    return max(0.0, float(h - 300.0) * 0.74)

# Precalculate District Analytics
dist_agg = df.groupby("district").agg(
    wells=("station", "count"),
    mean_hardness=("total_hardness", "mean"),
    mean_tds=("tds_calc", "mean"),
    mean_ec=("ec", "mean"),
    mean_ph=("ph", "mean"),
    mean_ca=("calcium", "mean"),
    mean_mg=("magnesium", "mean"),
    mean_cl=("chloride", "mean"),
    mean_so4=("sulphate", "mean"),
    potable_rate=("is_potable", "mean"),
    mean_wqi=("wqi", "mean")
).reset_index()

dist_agg["lime_kg_per_mld"] = dist_agg["mean_hardness"].apply(lime_dose)

def assign_priority(row):
    h, t = row["mean_hardness"], row["mean_tds"]
    if h > 400 or t > 1500:
        return "CRITICAL", "#DC5A5A", "Critical Action Required"
    elif h > 300 or t > 1000:
        return "HIGH", "#E9A23B", "High Hardness Attention"
    else:
        return "COMPLIANT", "#269B72", "BIS 10500 Compliant"

dist_agg["priority"], dist_agg["priority_color"], dist_agg["priority_label"] = zip(*dist_agg.apply(assign_priority, axis=1))
dist_agg = dist_agg.sort_values("mean_hardness", ascending=False).reset_index(drop=True)
dist_agg["rank"] = dist_agg.index + 1
dist_agg["lat"] = dist_agg["district"].map(lambda d: DISTRICT_COORDS.get(d, (19.0, 75.0))[0])
dist_agg["lon"] = dist_agg["district"].map(lambda d: DISTRICT_COORDS.get(d, (19.0, 75.0))[1])

# Pre-generate 1,200 sample PCA points for fast biplot background
sample_sub = df.sample(1200, random_state=42)
X_geo_sub = sample_sub[GEOCHEM_COLS].values
X_sc_sub = models["geo_scaler"].transform(X_geo_sub)
coords_sub = models["pca"].transform(X_sc_sub)
clusters_sub = models["kmeans"].predict(X_sc_sub)

PCA_BACKGROUND = [
    {
        "pc1": round(float(coords_sub[i, 0]), 3),
        "pc2": round(float(coords_sub[i, 1]), 3),
        "cluster": int(clusters_sub[i]),
        "district": sample_sub["district"].iloc[i],
        "hardness": round(float(sample_sub["total_hardness"].iloc[i]), 1)
    }
    for i in range(len(sample_sub))
]

# ─────────────────────────────────────────────────────────────────────────────
# Request/Response Schemas
# ─────────────────────────────────────────────────────────────────────────────
class PredictionInput(BaseModel):
    ph: float = Field(7.6, ge=4.0, le=11.0)
    ec: float = Field(920.0, ge=10.0, le=10000.0)
    calcium: float = Field(95.0, ge=0.0, le=1000.0)
    magnesium: float = Field(55.0, ge=0.0, le=1000.0)
    sodium: float = Field(65.0, ge=0.0, le=3000.0)
    chloride: float = Field(160.0, ge=0.0, le=5000.0)
    sulphate: float = Field(90.0, ge=0.0, le=2000.0)
    bicarbonate: float = Field(290.0, ge=0.0, le=2000.0)
    tds_calc: float = Field(580.0, ge=0.0, le=10000.0)
    sar: float = Field(1.4, ge=0.0, le=50.0)

# ─────────────────────────────────────────────────────────────────────────────
# Endpoints
# ─────────────────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "wells_monitored": len(df),
        "districts_count": df["district"].nunique(),
        "models_active": list(models.keys()),
        "regulatory_standard": "BIS 10500:2012"
    }

@app.get("/api/overview")
def get_overview():
    critical_districts = dist_agg[dist_agg["priority"] == "CRITICAL"]
    high_districts = dist_agg[dist_agg["priority"] == "HIGH"]
    compliant_districts = dist_agg[dist_agg["priority"] == "COMPLIANT"]

    return {
        "metrics": {
            "total_wells": len(df),
            "total_districts": len(dist_agg),
            "critical_count": len(critical_districts),
            "high_count": len(high_districts),
            "compliant_count": len(compliant_districts),
            "state_avg_hardness": round(float(df["total_hardness"].mean()), 1),
            "state_avg_tds": round(float(df["tds_calc"].mean()), 1),
            "state_potable_pct": round(float(df["is_potable"].mean() * 100), 1),
            "daily_state_lime_tonnes": round(float((dist_agg["lime_kg_per_mld"] * 10).sum() / 1000), 1)
        },
        "districts": dist_agg.to_dict(orient="records"),
        "top10": dist_agg.head(10).to_dict(orient="records")
    }

@app.get("/api/pca-background")
def get_pca_bg():
    return {
        "variance_ratio": {
            "pc1": 56.55,
            "pc2": 14.07,
            "pc3": 9.32,
            "cumulative_2pc": 70.63
        },
        "clusters": CLUSTER_INFO,
        "points": PCA_BACKGROUND
    }

@app.post("/api/predict")
def predict_water_quality(inp: PredictionInput):
    hardness_derived = 2.497 * inp.calcium + 4.116 * inp.magnesium

    X_raw = np.array([[inp.ph, inp.ec, inp.calcium, inp.magnesium, inp.sodium,
                       inp.chloride, inp.sulphate, inp.bicarbonate, inp.tds_calc, inp.sar]])
    X_geo = np.array([[inp.ph, inp.ec, hardness_derived, inp.calcium, inp.magnesium, inp.sodium,
                       inp.chloride, inp.sulphate, inp.bicarbonate, inp.tds_calc, inp.sar]])

    X_sc_cls = models["scaler"].transform(X_raw)
    X_sc_reg = models["reg_scaler"].transform(X_raw)
    X_sc_geo = models["geo_scaler"].transform(X_geo)

    dt_pred = int(models["dt"].predict(X_raw)[0])
    svm_pred = int(models["svm"].predict(X_sc_cls)[0])
    knn_pred = int(models["knn_cls"].predict(X_sc_cls)[0])
    lr_pred = int(models["lr"].predict(X_sc_cls)[0])
    gnb_pred = int(models["gnb"].predict(X_sc_cls)[0])

    votes = [dt_pred, svm_pred, knn_pred, lr_pred, gnb_pred]
    potable_consensus = sum(votes) >= 3

    svr_hard = float(models["svr"].predict(X_sc_reg)[0])
    knn_hard = float(models["knn_reg"].predict(X_sc_reg)[0])
    lime_required = lime_dose(svr_hard)

    pca_c = models["pca"].transform(X_sc_geo)[0]
    cluster_idx = int(models["kmeans"].predict(X_sc_geo)[0])

    return {
        "derived_hardness": round(float(hardness_derived), 1),
        "consensus": {
            "is_potable": potable_consensus,
            "potable_votes": sum(votes),
            "total_models": 5,
            "verdict": "POTABLE" if potable_consensus else "NON-POTABLE",
            "verdict_color": "#269B72" if potable_consensus else "#DC5A5A"
        },
        "models": {
            "decision_tree": {"vote": dt_pred, "verdict": "Potable" if dt_pred == 1 else "Non-Potable", "accuracy": "100.0%", "f1": "1.000"},
            "svm_rbf": {"vote": svm_pred, "verdict": "Potable" if svm_pred == 1 else "Non-Potable", "accuracy": "98.71%", "f1": "0.993"},
            "knn_5": {"vote": knn_pred, "verdict": "Potable" if knn_pred == 1 else "Non-Potable", "accuracy": "96.60%", "f1": "0.981"},
            "logistic_regression": {"vote": lr_pred, "verdict": "Potable" if lr_pred == 1 else "Non-Potable", "accuracy": "95.70%", "f1": "0.976"},
            "naive_bayes": {"vote": gnb_pred, "verdict": "Potable" if gnb_pred == 1 else "Non-Potable", "accuracy": "87.97%", "f1": "0.928"},
        },
        "regression": {
            "svr_predicted_hardness": round(svr_hard, 1),
            "knn_predicted_hardness": round(knn_hard, 1),
            "bis_limit": 300.0,
            "excess_hardness": round(max(0.0, svr_hard - 300.0), 1),
            "lime_dose_g_per_kL": round(lime_required, 2),
            "lime_kg_per_day_1mld": round(lime_required, 2),
            "regime": "Critical Hardness (>400)" if svr_hard > 400 else "High Hardness (300-400)" if svr_hard > 300 else "Moderate / Soft (<300)"
        },
        "ordination": {
            "pc1": round(float(pca_c[0]), 3),
            "pc2": round(float(pca_c[1]), 3),
            "cluster_id": cluster_idx,
            "cluster_info": CLUSTER_INFO[cluster_idx]
        }
    }

@app.get("/api/district/{name}")
def get_district_profile(name: str):
    matches = dist_agg[dist_agg["district"].str.lower() == name.lower()]
    if matches.empty:
        raise HTTPException(status_code=404, detail="District not found")
    
    d = matches.iloc[0].to_dict()
    hard = d["mean_hardness"]
    tds = d["mean_tds"]
    ca = d["mean_ca"]
    mg = d["mean_mg"]

    if tds > 1000:
        purifier = {
            "tech": "RO + UV + Remineralizer",
            "tag": "MANDATORY RO SYSTEM",
            "color": "#DC5A5A",
            "reason": f"TDS ({tds:.0f} mg/L) exceeds 1,000 mg/L limit. Heavy dissolved ionic content requires membrane separation.",
            "cost_range": "₹ 12,000 – ₹ 18,000"
        }
    elif hard > 380:
        purifier = {
            "tech": "Ion-Exchange Softener + UV",
            "tag": "WATER SOFTENER RECOMMENDED",
            "color": "#E9A23B",
            "reason": f"High mineral hardness ({hard:.0f} mg/L) causes severe scaling in plumbing and appliances. Softening resin required.",
            "cost_range": "₹ 14,000 – ₹ 22,000"
        }
    else:
        purifier = {
            "tech": "UV + Activated Carbon Filter",
            "tag": "NO RO NEEDED (SAVE WATER)",
            "color": "#269B72",
            "reason": f"Water TDS ({tds:.0f} mg/L) and Hardness ({hard:.0f} mg/L) are safe. RO will unnecessarily strip beneficial minerals.",
            "cost_range": "₹ 4,000 – ₹ 7,000"
        }

    kidney_risk = min(100, int(max(0, (hard - 200) / 3.8) + max(0, ((mg / ca if ca > 0 else 0) - 0.6) * 35)))
    scaling_risk = min(100, int(max(0, hard - 150) / 3.2))
    soap_multiplier = round(1.0 + max(0.0, (hard - 100) / 120.0), 1)

    if hard < 200 and tds < 300 and d["potable_rate"] > 0.8:
        grade = "A+"
    elif hard < 300 and tds < 500:
        grade = "B"
    elif hard < 450:
        grade = "C"
    else:
        grade = "D"

    return {
        "district": d["district"],
        "rank": d["rank"],
        "coordinates": {"lat": d["lat"], "lon": d["lon"]},
        "metrics": d,
        "grade": grade,
        "purifier": purifier,
        "household_impacts": {
            "kidney_stone_risk_pct": kidney_risk,
            "geyser_scaling_risk_pct": scaling_risk,
            "detergent_waste_multiplier": soap_multiplier
        },
        "radar": {
            "categories": ["pH", "TDS", "Hardness", "Calcium", "Magnesium", "Chloride"],
            "values": [
                round(min(140.0, (d["mean_ph"] / 8.5) * 100), 1),
                round(min(140.0, (d["mean_tds"] / 500.0) * 100), 1),
                round(min(140.0, (d["mean_hardness"] / 300.0) * 100), 1),
                round(min(140.0, (d["mean_ca"] / 75.0) * 100), 1),
                round(min(140.0, (d["mean_mg"] / 30.0) * 100), 1),
                round(min(140.0, (d["mean_cl"] / 250.0) * 100), 1)
            ],
            "benchmark_100": [100, 100, 100, 100, 100, 100]
        }
    }

# Register Hyperlocal Spatial, Quick-Check & Agricultural Intelligence endpoints
app.include_router(build_field_router(df, models, CLUSTER_INFO, DISTRICT_COORDS))

# Mount Frontend static production build as fallback at root /
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
