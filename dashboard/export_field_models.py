"""
HydroML — Field, Spatial & Agricultural ML Model Export Script
Trains and saves lightweight ML models for:
  1. Hyperlocal Spatial KNN Interpolation (latitude, longitude -> local water quality)
  2. Pocket TDS-Meter Citizen Quick-Check (4 inputs: tds_calc, ph, lat, lon)
  3. Farmer Irrigation & SAR Prediction (USSL EC x SAR hazard classification + SVR SAR estimation)

Strictly uses coursework algorithms (Decision Tree, SVM/SVR, KNN, Logistic Regression).
No Random Forest used. Leaves all original 12 lab models untouched.
"""

import json
import os
import pickle
import sys
import warnings
from pathlib import Path

os.environ["LOKY_MAX_CPU_COUNT"] = "4"
warnings.filterwarnings("ignore")

if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")

import numpy as np
import pandas as pd
from sklearn.metrics import accuracy_score, f1_score, mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC, SVR
from sklearn.tree import DecisionTreeClassifier

BASE = Path(__file__).resolve().parent.parent
DATA_FEAT = BASE / "data" / "maharashtra_features.csv"
DATA_RAW = BASE / "data" / "cgwb_maharashtra_groundwater_1961_2025.csv"
MODELS = Path(__file__).resolve().parent / "models"
MODELS.mkdir(exist_ok=True)


def save_pkl(obj, name: str):
    with open(MODELS / name, "wb") as f:
        pickle.dump(obj, f)


def classify_irrigation_tier(ec: float, sar: float) -> int:
    """
    USSL Salinity x Sodicity simplified 3-tier classification:
      0 -> Safe / Low-Moderate Salinity (EC < 750 and SAR < 10) [C1-S1 / C2-S1]
      1 -> Moderate / Restricted Salinity (750 <= EC < 2250 and SAR < 10) [C3-S1]
      2 -> High Salinity / Sodicity Hazard (EC >= 2250 or SAR >= 10) [C4 / S2-S4]
    """
    if ec >= 2250 or sar >= 10.0:
        return 2
    if ec >= 750:
        return 1
    return 0


def main():
    print("Loading datasets...")
    df = pd.read_csv(DATA_FEAT)
    raw = pd.read_csv(DATA_RAW, usecols=["Tehsil", "Village"], low_memory=False)
    df["tehsil"] = raw["Tehsil"].fillna("-").astype(str).str.strip()
    df["village"] = raw["Village"].fillna("-").astype(str).str.strip()

    # Load existing PCA + KMeans to compute station-level cluster and anomaly scores
    with open(MODELS / "geo_scaler.pkl", "rb") as f:
        geo_scaler = pickle.load(f)
    with open(MODELS / "pca_model.pkl", "rb") as f:
        pca_model = pickle.load(f)
    with open(MODELS / "kmeans_model.pkl", "rb") as f:
        kmeans_model = pickle.load(f)

    geochem_cols = [
        "ph", "ec", "total_hardness", "calcium", "magnesium", "sodium",
        "chloride", "sulphate", "bicarbonate", "tds_calc", "sar",
    ]
    X_geo_sc = geo_scaler.transform(df[geochem_cols].values)
    df["cluster_id"] = kmeans_model.predict(X_geo_sc)
    pca_coords = pca_model.transform(X_geo_sc)
    df["pc1"] = pca_coords[:, 0]
    df["pc2"] = pca_coords[:, 1]

    # Distance to assigned cluster centroid in scaled geochem space (hotspot/anomaly score)
    centroids = kmeans_model.cluster_centers_
    dists = np.linalg.norm(X_geo_sc - centroids[df["cluster_id"].values], axis=1)
    df["centroid_dist"] = dists

    metrics = {}

    # -------------------------------------------------------------------------
    # 1. Hyperlocal Spatial KNN Models (fit on unique monitoring stations)
    # -------------------------------------------------------------------------
    print("\n[1/3] Training Spatial KNN models across unique monitoring stations...")
    df["sample_dt"] = pd.to_datetime(df["sample_date"], dayfirst=True, errors="coerce")
    stations = (
        df.sort_values("sample_dt")
        .groupby(["station", "district"], as_index=False)
        .agg(
            tehsil=("tehsil", "last"),
            village=("village", "last"),
            latitude=("latitude", "mean"),
            longitude=("longitude", "mean"),
            records=("station", "count"),
            latest_date=("sample_dt", "max"),
            mean_hardness=("total_hardness", "mean"),
            mean_tds=("tds_calc", "mean"),
            mean_ec=("ec", "mean"),
            mean_ph=("ph", "mean"),
            mean_sar=("sar", "mean"),
            mean_ca=("calcium", "mean"),
            mean_mg=("magnesium", "mean"),
            mean_na=("sodium", "mean"),
            mean_cl=("chloride", "mean"),
            mean_so4=("sulphate", "mean"),
            mean_hco3=("bicarbonate", "mean"),
            mean_wqi=("wqi", "mean"),
            potable_rate=("is_potable", "mean"),
            cluster_id=("cluster_id", lambda s: int(s.mode().iloc[0])),
            anomaly_score=("centroid_dist", "mean"),
        )
    )
    stations["potable_majority"] = (stations["potable_rate"] >= 0.5).astype(int)

    coords_rad = np.radians(stations[["latitude", "longitude"]].values)
    X_tr_sp, X_te_sp, idx_tr, idx_te = train_test_split(
        coords_rad, np.arange(len(stations)), test_size=0.2, random_state=42
    )

    sp_hard_eval = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine")
    sp_hard_eval.fit(X_tr_sp, stations["mean_hardness"].values[idx_tr])
    sp_hard_pred = sp_hard_eval.predict(X_te_sp)

    sp_tds_eval = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine")
    sp_tds_eval.fit(X_tr_sp, stations["mean_tds"].values[idx_tr])
    sp_tds_pred = sp_tds_eval.predict(X_te_sp)

    sp_pot_eval = KNeighborsClassifier(n_neighbors=7, weights="distance", metric="haversine")
    sp_pot_eval.fit(X_tr_sp, stations["potable_majority"].values[idx_tr])
    sp_pot_pred = sp_pot_eval.predict(X_te_sp)

    metrics["spatial_knn"] = {
        "unique_stations": int(len(stations)),
        "k_neighbors": 7,
        "hardness_mae": round(float(mean_absolute_error(stations["mean_hardness"].values[idx_te], sp_hard_pred)), 2),
        "tds_mae": round(float(mean_absolute_error(stations["mean_tds"].values[idx_te], sp_tds_pred)), 2),
        "potable_accuracy": round(float(accuracy_score(stations["potable_majority"].values[idx_te], sp_pot_pred)), 4),
    }
    print(f"  Spatial KNN Hardness MAE: {metrics['spatial_knn']['hardness_mae']} mg/L | Potable Acc: {metrics['spatial_knn']['potable_accuracy']:.4f}")

    # Fit production spatial models on ALL stations for maximum geographic coverage
    sp_hard = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine").fit(coords_rad, stations["mean_hardness"].values)
    sp_tds = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine").fit(coords_rad, stations["mean_tds"].values)
    sp_ec = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine").fit(coords_rad, stations["mean_ec"].values)
    sp_sar = KNeighborsRegressor(n_neighbors=7, weights="distance", metric="haversine").fit(coords_rad, stations["mean_sar"].values)
    sp_pot = KNeighborsClassifier(n_neighbors=7, weights="distance", metric="haversine").fit(coords_rad, stations["potable_majority"].values)

    save_pkl(sp_hard, "spatial_knn_hardness.pkl")
    save_pkl(sp_tds, "spatial_knn_tds.pkl")
    save_pkl(sp_ec, "spatial_knn_ec.pkl")
    save_pkl(sp_sar, "spatial_knn_sar.pkl")
    save_pkl(sp_pot, "spatial_knn_potable.pkl")

    # -------------------------------------------------------------------------
    # 2. Citizen Pocket-TDS Quick-Check Models (4 inputs: tds_calc, ph, lat, lon)
    # -------------------------------------------------------------------------
    print("\n[2/3] Training Citizen Quick-Check models (4 features: tds, ph, lat, lon)...")
    QUICK_COLS = ["tds_calc", "ph", "latitude", "longitude"]
    ION_TARGET_COLS = ["ec", "calcium", "magnesium", "sodium", "chloride", "sulphate", "bicarbonate", "sar"]

    X_q = df[QUICK_COLS].values
    y_q_pot = df["is_potable"].values
    y_q_hard = df["total_hardness"].values
    y_q_ions = df[ION_TARGET_COLS].values

    X_tr_q, X_te_q, y_tr_pot, y_te_pot, y_tr_hard, y_te_hard, y_tr_ions, y_te_ions = train_test_split(
        X_q, y_q_pot, y_q_hard, y_q_ions, test_size=0.2, random_state=42, stratify=y_q_pot
    )

    quick_scaler = StandardScaler()
    X_tr_q_sc = quick_scaler.fit_transform(X_tr_q)
    X_te_q_sc = quick_scaler.transform(X_te_q)

    quick_dt = DecisionTreeClassifier(max_depth=10, min_samples_leaf=5, random_state=42)
    quick_dt.fit(X_tr_q, y_tr_pot)

    quick_svm = SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42)
    quick_svm.fit(X_tr_q_sc, y_tr_pot)

    quick_lr = LogisticRegression(max_iter=1000, random_state=42)
    quick_lr.fit(X_tr_q_sc, y_tr_pot)

    quick_svr_hard = SVR(kernel="rbf", C=100.0, epsilon=2.0)
    quick_svr_hard.fit(X_tr_q_sc, y_tr_hard)

    quick_knn_ions = KNeighborsRegressor(n_neighbors=7, weights="distance")
    quick_knn_ions.fit(X_tr_q_sc, y_tr_ions)

    dt_pred = quick_dt.predict(X_te_q)
    svm_pred = quick_svm.predict(X_te_q_sc)
    lr_pred = quick_lr.predict(X_te_q_sc)
    hard_pred = quick_svr_hard.predict(X_te_q_sc)

    metrics["quick_check"] = {
        "features": QUICK_COLS,
        "dt_accuracy": round(float(accuracy_score(y_te_pot, dt_pred)), 4),
        "dt_f1": round(float(f1_score(y_te_pot, dt_pred)), 4),
        "svm_accuracy": round(float(accuracy_score(y_te_pot, svm_pred)), 4),
        "svm_f1": round(float(f1_score(y_te_pot, svm_pred)), 4),
        "lr_accuracy": round(float(accuracy_score(y_te_pot, lr_pred)), 4),
        "svr_hardness_r2": round(float(r2_score(y_te_hard, hard_pred)), 4),
        "svr_hardness_mae": round(float(mean_absolute_error(y_te_hard, hard_pred)), 2),
    }
    print(
        f"  Quick SVM Acc: {metrics['quick_check']['svm_accuracy']:.4f} | "
        f"Quick DT Acc: {metrics['quick_check']['dt_accuracy']:.4f} | "
        f"Quick SVR Hardness R2: {metrics['quick_check']['svr_hardness_r2']:.4f} "
        f"(MAE {metrics['quick_check']['svr_hardness_mae']} mg/L)"
    )

    save_pkl(quick_scaler, "quick_scaler.pkl")
    save_pkl(quick_dt, "quick_dt.pkl")
    save_pkl(quick_svm, "quick_svm.pkl")
    save_pkl(quick_lr, "quick_lr.pkl")
    save_pkl(quick_svr_hard, "quick_svr_hardness.pkl")
    save_pkl(quick_knn_ions, "quick_knn_ions.pkl")

    # -------------------------------------------------------------------------
    # 3. Agriculture & Irrigation Suitability Models (ec, ph, lat, lon -> USSL tier & SAR)
    # -------------------------------------------------------------------------
    print("\n[3/3] Training Agricultural Irrigation & SAR estimation models...")
    AGRI_COLS = ["ec", "ph", "latitude", "longitude"]
    df["irrigation_tier"] = [
        classify_irrigation_tier(ec, sar) for ec, sar in zip(df["ec"], df["sar"])
    ]

    X_ag = df[AGRI_COLS].values
    y_ag_tier = df["irrigation_tier"].values
    y_ag_sar = df["sar"].values

    X_tr_a, X_te_a, y_tr_tier, y_te_tier, y_tr_sar, y_te_sar = train_test_split(
        X_ag, y_ag_tier, y_ag_sar, test_size=0.2, random_state=42, stratify=y_ag_tier
    )

    agri_scaler = StandardScaler()
    X_tr_a_sc = agri_scaler.fit_transform(X_tr_a)
    X_te_a_sc = agri_scaler.transform(X_te_a)

    agri_svm = SVC(kernel="rbf", C=10.0, gamma="scale", probability=True, random_state=42)
    agri_svm.fit(X_tr_a_sc, y_tr_tier)

    agri_dt = DecisionTreeClassifier(max_depth=8, min_samples_leaf=5, random_state=42)
    agri_dt.fit(X_tr_a, y_tr_tier)

    agri_sar_knn = KNeighborsRegressor(n_neighbors=11, weights="distance")
    agri_sar_knn.fit(X_tr_a_sc, y_tr_sar)

    tier_svm_pred = agri_svm.predict(X_te_a_sc)
    tier_dt_pred = agri_dt.predict(X_te_a)
    sar_pred = agri_sar_knn.predict(X_te_a_sc)

    metrics["agriculture"] = {
        "features": AGRI_COLS,
        "tier_distribution": df["irrigation_tier"].value_counts().sort_index().to_dict(),
        "svm_tier_accuracy": round(float(accuracy_score(y_te_tier, tier_svm_pred)), 4),
        "dt_tier_accuracy": round(float(accuracy_score(y_te_tier, tier_dt_pred)), 4),
        "knn_sar_r2": round(float(r2_score(y_te_sar, sar_pred)), 4),
        "knn_sar_mae": round(float(mean_absolute_error(y_te_sar, sar_pred)), 3),
    }
    print(
        f"  Agri SVM Tier Acc: {metrics['agriculture']['svm_tier_accuracy']:.4f} | "
        f"Agri KNN SAR R2: {metrics['agriculture']['knn_sar_r2']:.4f} "
        f"(MAE {metrics['agriculture']['knn_sar_mae']})"
    )

    save_pkl(agri_scaler, "agri_scaler.pkl")
    save_pkl(agri_svm, "agri_cls_svm.pkl")
    save_pkl(agri_dt, "agri_cls_dt.pkl")
    save_pkl(agri_sar_knn, "agri_sar_knn.pkl")

    with open(MODELS / "field_models_metrics.json", "w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print("\nAll field, spatial & agricultural models exported cleanly!")


if __name__ == "__main__":
    main()
