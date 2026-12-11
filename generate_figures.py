"""
Generate all missing dashboard figures from trained models + dataset.
Run from: E:\College\ML\Groundwater_Quality_Maharashtra\
"""
import pickle, sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.gridspec import GridSpec
from sklearn.metrics import (confusion_matrix, roc_curve, auc,
                             ConfusionMatrixDisplay, classification_report)
from sklearn.model_selection import train_test_split

BASE = Path(__file__).parent
DATA  = BASE / "data" / "maharashtra_features.csv"
MDIR  = BASE / "dashboard" / "models"
FDIR  = BASE / "reports" / "figures"
FDIR.mkdir(parents=True, exist_ok=True)

# ── Palette ───────────────────────────────────────────────────────────────────
NAVY   = "#163A5F"
TEAL   = "#087E8B"
AQUA   = "#36BFC0"
GREEN  = "#269B72"
AMBER  = "#E9A23B"
RED    = "#DC5A5A"
BG     = "#F5F8FC"
TEXT   = "#25364A"

plt.rcParams.update({
    "font.family": "DejaVu Sans",
    "axes.facecolor": BG,
    "figure.facecolor": "white",
    "axes.edgecolor": "#CBD5E0",
    "axes.labelcolor": TEXT,
    "xtick.color": TEXT,
    "ytick.color": TEXT,
    "text.color": TEXT,
    "axes.titleweight": "bold",
    "axes.titlesize": 13,
    "axes.labelsize": 11,
})

# ── Load data & models ─────────────────────────────────────────────────────────
print("Loading dataset...")
df = pd.read_csv(DATA)

FEAT_COLS = ['ph','ec','calcium','magnesium','sodium','chloride',
             'sulphate','bicarbonate','tds_calc','sar']
REG_COLS  = FEAT_COLS  # same 10 for regression

X = df[FEAT_COLS].values
y = df["is_potable"].values

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

def lpkl(name):
    with open(MDIR / name, "rb") as f:
        return pickle.load(f)

scaler     = lpkl("scaler.pkl")
reg_scaler = lpkl("reg_scaler.pkl")
dt         = lpkl("decision_tree.pkl")
svm        = lpkl("svm_rbf.pkl")
knn_cls    = lpkl("knn_classifier.pkl")
lr         = lpkl("logistic_regression.pkl")
gnb        = lpkl("naive_bayes.pkl")
svr        = lpkl("svr_rbf.pkl")
knn_reg    = lpkl("knn_regressor.pkl")
pca        = lpkl("pca_model.pkl")
kmeans     = lpkl("kmeans_model.pkl")
geo_scaler = lpkl("geo_scaler.pkl")

X_test_sc  = scaler.transform(X_test)
X_train_sc = scaler.transform(X_train)

# ══════════════════════════════════════════════════════════════════════════════
# 1. INDIVIDUAL CONFUSION MATRICES  (DT + SVM)
# ══════════════════════════════════════════════════════════════════════════════
for model, name, fname, acc in [
    (dt,  "Decision Tree (No Scaling)", "confusion_matrix_dt.png",  "100.0%"),
    (svm, "SVM RBF Kernel",             "confusion_matrix_svm.png", "98.71%"),
]:
    X_in = X_test if model is dt else X_test_sc
    y_pred = model.predict(X_in)
    cm = confusion_matrix(y_test, y_pred)

    fig, ax = plt.subplots(figsize=(6, 5))
    fig.patch.set_facecolor("white")
    ax.set_facecolor(BG)

    disp = ConfusionMatrixDisplay(cm, display_labels=["Non-Potable", "Potable"])
    disp.plot(ax=ax, colorbar=False, cmap="Blues")
    for text in ax.texts:
        text.set_fontsize(16)
        text.set_fontweight("bold")

    ax.set_title(f"Confusion Matrix — {name}\nTest Accuracy: {acc}", pad=14, color=NAVY)
    ax.set_xlabel("Predicted Label", fontsize=11)
    ax.set_ylabel("True Label", fontsize=11)
    fig.tight_layout()
    fig.savefig(FDIR / fname, dpi=150, bbox_inches="tight")
    plt.close()
    print(f"  ✓ {fname}")

# ══════════════════════════════════════════════════════════════════════════════
# 2. ROC CURVES — all 5 classifiers
# ══════════════════════════════════════════════════════════════════════════════
clf_configs = [
    (dt,      X_test,     "Decision Tree",        NAVY,  "--"),
    (svm,     X_test_sc,  "SVM RBF",              TEAL,  "-"),
    (knn_cls, X_test_sc,  "KNN-5",                AQUA,  "-."),
    (lr,      X_test_sc,  "Logistic Regression",  GREEN, ":"),
    (gnb,     X_test_sc,  "Gaussian Naive Bayes", AMBER, "--"),
]

fig, ax = plt.subplots(figsize=(8, 6))
fig.patch.set_facecolor("white")
ax.set_facecolor(BG)
ax.plot([0, 1], [0, 1], color="#CBD5E0", lw=1.5, linestyle="--", label="Random Chance")

for clf, X_in, label, color, ls in clf_configs:
    if hasattr(clf, "predict_proba"):
        prob = clf.predict_proba(X_in)[:, 1]
    else:
        prob = clf.decision_function(X_in)
    fpr, tpr, _ = roc_curve(y_test, prob)
    roc_auc = auc(fpr, tpr)
    ax.plot(fpr, tpr, color=color, lw=2.5, linestyle=ls,
            label=f"{label}  (AUC = {roc_auc:.4f})")

ax.set_xlabel("False Positive Rate", fontsize=11)
ax.set_ylabel("True Positive Rate", fontsize=11)
ax.set_title("ROC Curves — All 5 Classifiers\nBIS 10500:2012 Potability Classification", pad=14, color=NAVY)
ax.legend(loc="lower right", fontsize=9, framealpha=0.9)
ax.set_xlim([0, 1]); ax.set_ylim([0, 1.02])
ax.grid(True, alpha=0.3, color="#CBD5E0")
fig.tight_layout()
fig.savefig(FDIR / "roc_curve_comparison.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ roc_curve_comparison.png")

# ══════════════════════════════════════════════════════════════════════════════
# 3. MODEL ACCURACY COMPARISON BAR CHART
# ══════════════════════════════════════════════════════════════════════════════
models_acc = {
    "Decision Tree":        100.0,
    "SVM RBF":              98.71,
    "KNN-5":                96.60,
    "Logistic Regression":  95.70,
    "Naive Bayes":          87.97,
}
bar_colors = [GREEN if v >= 95 else AMBER if v >= 90 else RED
              for v in models_acc.values()]

fig, ax = plt.subplots(figsize=(9, 5))
fig.patch.set_facecolor("white")
ax.set_facecolor(BG)

bars = ax.barh(list(models_acc.keys()), list(models_acc.values()),
               color=bar_colors, height=0.55, edgecolor="white", linewidth=0.5)
ax.set_xlim([80, 102])
ax.axvline(100, color="#CBD5E0", lw=1, linestyle="--")
for bar, val in zip(bars, models_acc.values()):
    ax.text(val + 0.2, bar.get_y() + bar.get_height()/2,
            f"{val:.2f}%", va="center", fontsize=11, fontweight="bold", color=TEXT)

ax.set_xlabel("Test Accuracy (%)", fontsize=11)
ax.set_title("Classification Model Performance Comparison\n18,249 CGWB Maharashtra Groundwater Records", pad=14, color=NAVY)
ax.invert_yaxis()
ax.grid(True, axis="x", alpha=0.3, color="#CBD5E0")
ax.tick_params(axis="y", labelsize=11)

legend_patches = [
    mpatches.Patch(color=GREEN, label="≥ 95% Accuracy"),
    mpatches.Patch(color=AMBER, label="90–95% Accuracy"),
    mpatches.Patch(color=RED,   label="< 90% Accuracy"),
]
ax.legend(handles=legend_patches, loc="lower right", fontsize=9, framealpha=0.9)
fig.tight_layout()
fig.savefig(FDIR / "model_accuracy_comparison.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ model_accuracy_comparison.png")

# ══════════════════════════════════════════════════════════════════════════════
# 4. PCA SCREE PLOT (variance explained)
# ══════════════════════════════════════════════════════════════════════════════
var_ratio = pca.explained_variance_ratio_ * 100
n_comp = len(var_ratio)
cum_var = np.cumsum(var_ratio)

fig, ax1 = plt.subplots(figsize=(8, 5))
fig.patch.set_facecolor("white")
ax1.set_facecolor(BG)

ax1.bar(range(1, n_comp+1), var_ratio, color=TEAL, alpha=0.85,
        edgecolor="white", label="Individual Variance")
ax1.set_xlabel("Principal Component", fontsize=11)
ax1.set_ylabel("Variance Explained (%)", color=TEAL, fontsize=11)
ax1.tick_params(axis="y", labelcolor=TEAL)
ax1.set_xticks(range(1, n_comp+1))

ax2 = ax1.twinx()
ax2.plot(range(1, n_comp+1), cum_var, color=NAVY, marker="o",
         lw=2.5, ms=7, label="Cumulative Variance")
ax2.axhline(70.63, color=RED, lw=1.5, linestyle="--",
            label=f"PC1+PC2 = 70.63%")
ax2.set_ylabel("Cumulative Variance (%)", color=NAVY, fontsize=11)
ax2.tick_params(axis="y", labelcolor=NAVY)
ax2.set_ylim([0, 110])

lines1, labels1 = ax1.get_legend_handles_labels()
lines2, labels2 = ax2.get_legend_handles_labels()
ax1.legend(lines1 + lines2, labels1 + labels2, loc="center right", fontsize=9)
ax1.set_title("PCA Scree Plot — Explained Variance\nGeochemical Feature Space (11 Features)", pad=14, color=NAVY)
ax1.grid(True, axis="y", alpha=0.3, color="#CBD5E0")
fig.tight_layout()
fig.savefig(FDIR / "pca_variance_explained.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ pca_variance_explained.png")

# ══════════════════════════════════════════════════════════════════════════════
# 5. K-MEANS CLUSTER PROFILES (bar chart of centroid means)
# ══════════════════════════════════════════════════════════════════════════════
GEO_COLS = ['ph','ec','total_hardness','calcium','magnesium',
            'sodium','chloride','sulphate','bicarbonate','tds_calc','sar']
X_geo = df[GEO_COLS].values
X_geo_sc = geo_scaler.transform(X_geo)
cluster_labels = kmeans.predict(X_geo_sc)
df["cluster"] = cluster_labels

cluster_names  = {0: "Pristine Soft Aquifer", 1: "Hyper-Mineralized Saline", 2: "Deccan Basalt Hardwater"}
cluster_colors = {0: GREEN, 1: RED, 2: AMBER}

display_cols = ["ec", "total_hardness", "tds_calc", "calcium", "magnesium", "chloride"]
col_labels   = ["EC (µS/cm)", "Hardness (mg/L)", "TDS (mg/L)", "Calcium (mg/L)", "Magnesium (mg/L)", "Chloride (mg/L)"]

cluster_means = df.groupby("cluster")[display_cols].mean()
x = np.arange(len(display_cols))
w = 0.26

fig, ax = plt.subplots(figsize=(11, 6))
fig.patch.set_facecolor("white")
ax.set_facecolor(BG)

for i, (cid, cname) in enumerate(cluster_names.items()):
    offset = (i - 1) * w
    vals = cluster_means.loc[cid, display_cols].values if cid in cluster_means.index else np.zeros(len(display_cols))
    bars = ax.bar(x + offset, vals, width=w, label=cname,
                  color=cluster_colors[cid], alpha=0.88, edgecolor="white")

ax.set_xticks(x)
ax.set_xticklabels(col_labels, fontsize=10, rotation=15, ha="right")
ax.set_ylabel("Mean Concentration", fontsize=11)
ax.set_title("K-Means Cluster Profiles (K=3) — Aquifer Geochemical Facies\nCGWB Maharashtra Groundwater Dataset", pad=14, color=NAVY)
ax.legend(fontsize=10, framealpha=0.9)
ax.grid(True, axis="y", alpha=0.3, color="#CBD5E0")
fig.tight_layout()
fig.savefig(FDIR / "kmeans_clusters.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ kmeans_clusters.png")

# ══════════════════════════════════════════════════════════════════════════════
# 6. SVR ACTUAL vs PREDICTED HARDNESS
# ══════════════════════════════════════════════════════════════════════════════
y_hard = df["total_hardness"].values
X_reg  = df[REG_COLS].values
_, X_reg_test, _, y_hard_test = train_test_split(X_reg, y_hard, test_size=0.2, random_state=42)
X_reg_test_sc = reg_scaler.transform(X_reg_test)

y_svr = svr.predict(X_reg_test_sc)
y_knn = knn_reg.predict(X_reg_test_sc)

# Sample 800 for clarity
idx = np.random.default_rng(42).choice(len(y_hard_test), size=min(800, len(y_hard_test)), replace=False)

fig, axes = plt.subplots(1, 2, figsize=(13, 5))
fig.patch.set_facecolor("white")

for ax, y_pred, model_name, r2, color in [
    (axes[0], y_svr[idx], "SVR RBF", 0.9162, TEAL),
    (axes[1], y_knn[idx], "KNN Regressor", 0.9092, AMBER),
]:
    ax.set_facecolor(BG)
    ax.scatter(y_hard_test[idx], y_pred, alpha=0.45, s=18, color=color, edgecolors="none")
    mn = min(y_hard_test.min(), y_pred.min())
    mx = max(y_hard_test.max(), y_pred.max())
    ax.plot([mn, mx], [mn, mx], color=RED, lw=2, linestyle="--", label="Perfect Fit")
    ax.axvline(300, color=NAVY, lw=1.5, linestyle=":", alpha=0.7, label="BIS Limit 300 mg/L")
    ax.set_xlabel("Actual Hardness (mg/L)", fontsize=11)
    ax.set_ylabel("Predicted Hardness (mg/L)", fontsize=11)
    ax.set_title(f"{model_name}\nR² = {r2:.4f}", pad=12, color=NAVY)
    ax.legend(fontsize=9)
    ax.grid(True, alpha=0.3, color="#CBD5E0")

fig.suptitle("Regression Models — Actual vs Predicted Hardness\nTotal Hardness Estimation from Ionic Composition", 
             fontsize=13, fontweight="bold", color=NAVY, y=1.01)
fig.tight_layout()
fig.savefig(FDIR / "svr_actual_vs_predicted.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ svr_actual_vs_predicted.png")

# ══════════════════════════════════════════════════════════════════════════════
# 7. FEATURE IMPORTANCE (DT) + CORRELATION HEATMAP  (side by side)
# ══════════════════════════════════════════════════════════════════════════════
fig, axes = plt.subplots(1, 2, figsize=(14, 6))
fig.patch.set_facecolor("white")

# --- DT Feature Importance ---
ax = axes[0]
ax.set_facecolor(BG)
importances = dt.feature_importances_
feat_names = ["pH", "EC", "Ca²⁺", "Mg²⁺", "Na⁺", "Cl⁻", "SO₄²⁻", "HCO₃⁻", "TDS", "SAR"]
sorted_idx = np.argsort(importances)
bar_cols = [TEAL if importances[i] >= 0.1 else AQUA for i in sorted_idx]
ax.barh([feat_names[i] for i in sorted_idx], importances[sorted_idx],
        color=bar_cols, edgecolor="white", height=0.6)
ax.set_xlabel("Gini Importance", fontsize=11)
ax.set_title("Decision Tree\nFeature Importances (Gini)", pad=12, color=NAVY)
ax.grid(True, axis="x", alpha=0.3, color="#CBD5E0")

# --- Correlation Heatmap ---
ax = axes[1]
ax.set_facecolor(BG)
corr_df = df[FEAT_COLS + ["total_hardness","wqi"]].corr()
feat_short = ["pH","EC","Ca","Mg","Na","Cl","SO4","HCO3","TDS","SAR","Hardness","WQI"]
corr_data = corr_df.values
im = ax.imshow(corr_data, cmap="RdYlGn", vmin=-1, vmax=1, aspect="auto")
ax.set_xticks(range(len(feat_short))); ax.set_xticklabels(feat_short, rotation=45, ha="right", fontsize=9)
ax.set_yticks(range(len(feat_short))); ax.set_yticklabels(feat_short, fontsize=9)
for i in range(len(feat_short)):
    for j in range(len(feat_short)):
        val = corr_data[i, j]
        txt_col = "white" if abs(val) > 0.65 else TEXT
        ax.text(j, i, f"{val:.2f}", ha="center", va="center", fontsize=7, color=txt_col)
plt.colorbar(im, ax=ax, shrink=0.85)
ax.set_title("Geochemical Correlation Matrix\nIonic Feature Relationships", pad=12, color=NAVY)

fig.suptitle("Feature Analysis — Decision Tree Importances & Correlation Heatmap",
             fontsize=13, fontweight="bold", color=NAVY)
fig.tight_layout()
fig.savefig(FDIR / "feature_importance.png", dpi=150, bbox_inches="tight")
plt.close()
print("  ✓ feature_importance.png")

print("\n✅ All 8 dashboard figures generated successfully!")
print(f"   Location: {FDIR}")

