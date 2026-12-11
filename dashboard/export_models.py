"""
HydroML — Model Export Script
Trains and saves all .pkl files needed by the Streamlit dashboard.
Run once: python dashboard/export_models.py
"""

import os
import sys
import warnings

os.environ['LOKY_MAX_CPU_COUNT'] = '4'
warnings.filterwarnings('ignore')

# Fix Windows CP1252 encoding
if hasattr(sys.stdout, 'reconfigure'):
    sys.stdout.reconfigure(encoding='utf-8')

import pandas as pd
import numpy as np
import pickle
from pathlib import Path

from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.svm import SVC, SVR
from sklearn.neighbors import KNeighborsClassifier, KNeighborsRegressor
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import GaussianNB
from sklearn.decomposition import PCA
from sklearn.cluster import KMeans

# ─────────────────────────────────────────────────────────────────────────────
# Paths
# ─────────────────────────────────────────────────────────────────────────────
BASE   = Path(__file__).parent.parent
DATA   = BASE / "data" / "maharashtra_features.csv"
MODELS = Path(__file__).parent / "models"
MODELS.mkdir(exist_ok=True)

print("Loading dataset...")
df = pd.read_csv(DATA)
print(f"  Loaded {len(df):,} rows x {df.shape[1]} cols")

# ─────────────────────────────────────────────────────────────────────────────
# Feature definitions (must match notebooks exactly)
# ─────────────────────────────────────────────────────────────────────────────
FEATURE_COLS = [
    'ph', 'ec', 'calcium', 'magnesium', 'sodium',
    'chloride', 'sulphate', 'bicarbonate', 'tds_calc', 'sar'
]

GEOCHEM_COLS = [
    'ph', 'ec', 'total_hardness', 'calcium', 'magnesium', 'sodium',
    'chloride', 'sulphate', 'bicarbonate', 'tds_calc', 'sar'
]

# ─────────────────────────────────────────────────────────────────────────────
# 1. Classification models (target: is_potable)
# ─────────────────────────────────────────────────────────────────────────────
print("\n[1/4] Training classification models...")

X_cls = df[FEATURE_COLS].values
y_cls = df['is_potable'].values

X_train_c, X_test_c, y_train_c, y_test_c = train_test_split(
    X_cls, y_cls, test_size=0.2, random_state=42, stratify=y_cls
)

scaler_cls = StandardScaler()
X_train_c_sc = scaler_cls.fit_transform(X_train_c)
X_test_c_sc  = scaler_cls.transform(X_test_c)

# Decision Tree
dt = DecisionTreeClassifier(random_state=42)
dt.fit(X_train_c, y_train_c)   # DT does not need scaling
print(f"  Decision Tree accuracy: {dt.score(X_test_c, y_test_c):.4f}")

# SVM RBF
svm = SVC(kernel='rbf', C=10.0, gamma='scale', probability=True, random_state=42)
svm.fit(X_train_c_sc, y_train_c)
print(f"  SVM RBF accuracy:       {svm.score(X_test_c_sc, y_test_c):.4f}")

# KNN Classifier
knn_cls = KNeighborsClassifier(n_neighbors=5)
knn_cls.fit(X_train_c_sc, y_train_c)
print(f"  KNN-5 accuracy:         {knn_cls.score(X_test_c_sc, y_test_c):.4f}")

# Logistic Regression
lr = LogisticRegression(max_iter=1000, random_state=42)
lr.fit(X_train_c_sc, y_train_c)
print(f"  Logistic Reg accuracy:  {lr.score(X_test_c_sc, y_test_c):.4f}")

# Gaussian Naive Bayes
gnb = GaussianNB()
gnb.fit(X_train_c_sc, y_train_c)
print(f"  Naive Bayes accuracy:   {gnb.score(X_test_c_sc, y_test_c):.4f}")

# Save classification scaler
with open(MODELS / "scaler.pkl", "wb") as f:
    pickle.dump(scaler_cls, f)

with open(MODELS / "decision_tree.pkl", "wb") as f:
    pickle.dump(dt, f)

with open(MODELS / "svm_rbf.pkl", "wb") as f:
    pickle.dump(svm, f)

with open(MODELS / "knn_classifier.pkl", "wb") as f:
    pickle.dump(knn_cls, f)

with open(MODELS / "logistic_regression.pkl", "wb") as f:
    pickle.dump(lr, f)

with open(MODELS / "naive_bayes.pkl", "wb") as f:
    pickle.dump(gnb, f)

print("  [OK] Classification models saved.")

# ─────────────────────────────────────────────────────────────────────────────
# 2. Regression models (target: total_hardness)
# ─────────────────────────────────────────────────────────────────────────────
print("\n[2/4] Training regression models...")

X_reg = df[FEATURE_COLS].values
y_reg = df['total_hardness'].values

X_train_r, X_test_r, y_train_r, y_test_r = train_test_split(
    X_reg, y_reg, test_size=0.2, random_state=42
)

scaler_reg = StandardScaler()
X_train_r_sc = scaler_reg.fit_transform(X_train_r)
X_test_r_sc  = scaler_reg.transform(X_test_r)

# SVR RBF (winner)
svr = SVR(kernel='rbf', C=100.0, epsilon=1.0, max_iter=3000)
svr.fit(X_train_r_sc, y_train_r)
svr_r2 = svr.score(X_test_r_sc, y_test_r)
print(f"  SVR RBF R2:             {svr_r2:.4f}")

# KNN Regressor
knn_reg = KNeighborsRegressor(n_neighbors=5)
knn_reg.fit(X_train_r_sc, y_train_r)
print(f"  KNN Regressor R2:       {knn_reg.score(X_test_r_sc, y_test_r):.4f}")

with open(MODELS / "reg_scaler.pkl", "wb") as f:
    pickle.dump(scaler_reg, f)

with open(MODELS / "svr_rbf.pkl", "wb") as f:
    pickle.dump(svr, f)

with open(MODELS / "knn_regressor.pkl", "wb") as f:
    pickle.dump(knn_reg, f)

print("  [OK] Regression models saved.")

# ─────────────────────────────────────────────────────────────────────────────
# 3. PCA model
# ─────────────────────────────────────────────────────────────────────────────
print("\n[3/4] Fitting PCA model...")

X_geo = df[GEOCHEM_COLS].values

geo_scaler = StandardScaler()
X_geo_sc = geo_scaler.fit_transform(X_geo)

pca = PCA(n_components=5, random_state=42)
pca.fit(X_geo_sc)
evr = pca.explained_variance_ratio_
print(f"  PC1={evr[0]*100:.2f}%  PC2={evr[1]*100:.2f}%  cumul2={sum(evr[:2])*100:.2f}%")

with open(MODELS / "geo_scaler.pkl", "wb") as f:
    pickle.dump(geo_scaler, f)

with open(MODELS / "pca_model.pkl", "wb") as f:
    pickle.dump(pca, f)

print("  [OK] PCA model saved.")

# ─────────────────────────────────────────────────────────────────────────────
# 4. K-Means clustering
# ─────────────────────────────────────────────────────────────────────────────
print("\n[4/4] Fitting K-Means (K=3)...")

kmeans = KMeans(n_clusters=3, random_state=42, n_init=10)
kmeans.fit(X_geo_sc)

labels = kmeans.labels_
centroids_ec = [
    df[GEOCHEM_COLS[1]].values[labels == k].mean() for k in range(3)
]
print(f"  Cluster EC centroids: {[round(x,1) for x in centroids_ec]}")
print(f"  (Cluster with lowest EC = Pristine Soft)")

with open(MODELS / "kmeans_model.pkl", "wb") as f:
    pickle.dump(kmeans, f)

print("  [OK] K-Means model saved.")

# ─────────────────────────────────────────────────────────────────────────────
# Final verification
# ─────────────────────────────────────────────────────────────────────────────
print("\nVerifying saved files...")
saved = list(MODELS.glob("*.pkl"))
for f in sorted(saved):
    size_kb = f.stat().st_size / 1024
    print(f"  {f.name:<30} {size_kb:>8.1f} KB")

print(f"\nDone! {len(saved)} model files ready in: {MODELS}")

