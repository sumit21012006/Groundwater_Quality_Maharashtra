# 💧 HydroML Mini-Project Checkpoint
**Date:** October 31, 2026  
**Author:** Sumitp Mane  
**Current Status:** Milestone 5 Completed & Verified (Ready for Milestone 6: Interactive Streamlit Dashboard)  

---

## 📌 Project Summary

| Property | Details |
|---|---|
| **Project Title** | HydroML: Groundwater Quality & Potability Prediction for Maharashtra State |
| **Domain** | Environmental Engineering, Public Health & Civic Infrastructure |
| **Dataset Source** | Central Ground Water Board (CGWB), Ministry of Jal Shakti, Government of India |
| **Coverage** | All 35 Districts of Maharashtra (18,249 Records) |
| **Cleaned & Engineered Matrix** | `data/maharashtra_features.csv` (18,249 rows × 21 columns) |

---

## 📁 Completed Milestones

### ✅ Milestone 1: Ingestion & System Architecture
- Verified raw CGWB dataset (`cgwb_maharashtra_groundwater_1961_2025.csv`).
- Comprehensive implementation plan created: PDF report and `PROJECT_IMPLEMENTATION_PLAN.md`.

### ✅ Milestone 2: Preprocessing, EDA & Feature Engineering
- **Notebook 01 (`01_data_cleaning_and_eda.ipynb`):**
  - Cleaned column naming to snake_case.
  - Missing value imputation via column medians.
  - IQR Outlier detection & Winsorization capping.
  - Correlation heatmap & scientific geochemical interpretation.
  - Feature distributions, skewness analysis, and district-level hardness ranking.
  - BIS 10500 compliance breakdown.
  - Saved: `data/maharashtra_groundwater_cleaned.csv`.
- **Notebook 02 (`02_feature_engineering_scaling.ipynb`):**
  - Derived **TDS** ($0.64 \times EC$) and **SAR** (Sodium Adsorption Ratio in meq/L).
  - Derived composite **Water Quality Index (WQI)** using BIS 10500 weighted arithmetic formula.
  - Formulated **Binary Targets:** `is_potable` (Relaxed Permissible: 87.3% / 12.7%) & `potable_strict` (Strict: 31.8% / 68.2%).
  - Formulated **Multi-Class Targets:** `wqi_class` (5 grades: Excellent, Good, Poor, Very Poor, Unsuitable) & `wqi_code` (0 to 4).
  - Benchmarked feature scalers: `StandardScaler`, `MinMaxScaler`, and `RobustScaler`.
  - Saved: `data/maharashtra_features.csv`.

### ✅ Milestone 3: Supervised Classification Suite
- **Notebook 03 (`03_classification_models.ipynb`):**
  - Stratified 80/20 train/test split (14,599 train / 3,650 test) with zero data leakage.
  - **Syllabus 5-Model Benchmark (Binary Potability):**
    1. Decision Tree: 100.0% Acc, 1.0000 F1, 1.0000 ROC-AUC
    2. SVM (RBF Kernel): 98.71% Acc, 0.9926 F1, 0.9985 ROC-AUC
    3. K-Nearest Neighbors: 96.60% Acc, 0.9807 F1, 0.9799 ROC-AUC
    4. Logistic Regression: 95.70% Acc, 0.9756 F1, 0.9611 ROC-AUC
    5. Gaussian Naive Bayes: 87.97% Acc, 0.9277 F1, 0.9201 ROC-AUC
  - **Visual Diagnostics:** Overlaid ROC Curves, Top-3 Confusion Matrices, Gini Feature Importance, and Top-3 Level `plot_tree` Architecture.
  - **5-Fold Cross-Validation:** Confirmed high stability (SVM $\sigma = \pm 0.0004$).
  - **Stage 2 Multi-Class WQI Grading:** 94.7% accuracy with $5 \times 5$ confusion matrix.
  - **Civic Conclusion:** Top 5 vulnerable districts (Solapur, Jalna, Buldana, Dhule, Jalgaon) vs safest (Sindhudurg, Ratnagiri).

### ✅ Milestone 4: Supervised Regression Suite & Civic Treatment Dashboard
- **Notebook 04 (`04_regression_models.ipynb`):**
  - **Status:** **100% Complete & Fully Executed** (1.51 MB `.ipynb` with all markdown, stream stdout tables, and embedded high-res plots).
  - **Target:** Continuous **Total Hardness (mg/L)** predicted from rapid field sensor measurements (`ph`, `ec`, `calcium`, `magnesium`, `sodium`, `chloride`, `sulphate`, `bicarbonate`, `tds_calc`, `sar`).
  - **Syllabus 5-Model Regression Benchmark:**
    1. **Support Vector Regressor (SVR - RBF Kernel):** $R^2 = 0.9200$, $\text{RMSE} = 51.41\text{ mg/L}$, $\text{MAE} = 24.35\text{ mg/L}$ (Best Generalizer!)
    2. **K-Nearest Neighbors Regressor (KNN, $K=5$):** $R^2 = 0.9135$, $\text{RMSE} = 53.48\text{ mg/L}$, $\text{MAE} = 29.92\text{ mg/L}$
    3. **Multiple Linear Regression (OLS):** $R^2 = 0.8937$, $\text{RMSE} = 59.31\text{ mg/L}$, $\text{MAE} = 32.48\text{ mg/L}$
    4. **Ridge Regression ($L_2$ Regularization):** $R^2 = 0.8937$, $\text{RMSE} = 59.31\text{ mg/L}$
    5. **Lasso Regression ($L_1$ Regularization):** $R^2 = 0.8936$, $\text{RMSE} = 59.32\text{ mg/L}$
  - **Key Visual & Statistical Diagnostics Generated:**
    1. `actual_vs_predicted_parity.png`: Overlaid 45-degree diagonal parity plots for SVR, KNN, and Linear Regression.
    2. `polynomial_overfitting_curves.png`: Evaluated degrees 1, 2, and 3; diagnosed overfitting curves (Degree 3 complexity explosion).
    3. `residual_diagnostics.png`: Verified homoscedasticity scatter and bell-shaped error normality centered at $+1.57\text{ mg/L}$.
    4. `regularization_alpha_paths.png`: Visualized smooth $L_2$ shrinkage vs. $L_1$ sparse feature selection (Lasso active features: $Mg$, $Ca$, $EC$, $SO_4$).
    5. `civic_lime_dosage_forecast.png`: Custom eye-catching two-panel Civic Water Infrastructure Dashboard.
  - **Civic Treatment Priorities & Chemical Softening (Lime-Soda Process):**
    - **Critical Priority (> 400 mg/L Hardness):** Solapur ($449.3\text{ mg/L}$, $110.4\text{ g/kL}$ lime dosage), Jalna ($440.4\text{ mg/L}$, $103.9\text{ g/kL}$), Buldana ($436.5\text{ mg/L}$, $101.0\text{ g/kL}$), Aurangabad ($429.4\text{ mg/L}$, $95.7\text{ g/kL}$), Jalgaon ($416.0\text{ mg/L}$, $85.8\text{ g/kL}$).
    - **Municipal 1 MLD Plant Scale:** A $1\text{ MLD}$ ($1,000,000\text{ L/day}$) plant in Solapur requires $110.4\text{ kg/day}$ of hydrated lime $\text{Ca(OH)}_2$; Jalna requires $103.9\text{ kg/day}$; Buldana requires $101.0\text{ kg/day}$.
    - **Moderate Priority (300 to 400 mg/L Hardness):** Latur ($71.7\text{ g/kL}$), Dhule ($70.9\text{ g/kL}$), Yavatmal ($69.6\text{ g/kL}$), Osmanabad ($68.4\text{ g/kL}$), Sangli ($60.4\text{ g/kL}$), Beed ($58.2\text{ g/kL}$).
    - **Compliant / Safe (< 300 mg/L Hardness):** Sindhudurg ($120.9\text{ mg/L}$, $0.0\text{ g/kL}$ dosage), Ratnagiri ($121.6\text{ mg/L}$, $0.0\text{ g/kL}$), Raigad ($165.2\text{ mg/L}$, $0.0\text{ g/kL}$) — pristine direct-supply water.

### ✅ Milestone 5: Unsupervised Learning (PCA & Hydrochemical Clustering)
- **Notebook 05 (`05_pca_and_clustering.ipynb`):**
  - **Status:** **100% Complete & Fully Executed** (1.94 MB `.ipynb` with all 9 code cells rendered with stdout tables and embedded high-res plots).
  - **Dataset:** 18,249 wells × 11 standardized continuous geochemical features (zero target labels utilized).
  - **Principal Component Analysis (PCA - Assignment 2B):**
    - $PC_1$ (General Salinity & Mineralization: $EC, TDS, Cl, Na, SO_4, SAR$) captures **56.55%** of total variance.
    - $PC_2$ (Basaltic Hardness vs. Alkalinity: $Ca, Mg, \text{Hardness}$ vs $pH$) captures **14.07%** of variance.
    - Top 2 components capture **70.63%**; Top 3 capture **79.95%** (~80% variance in 3 dimensions!).
    - Diagnostic artifacts: `pca_scree_plot.png` (Scree elbow + cumulative variance curve) and `pca_biplot_2d.png` (2D projection with ionic vector loadings).
  - **K-Means Clustering (Assignments 4A & 4B):**
    - Evaluated $K = 1 \to 8$: Elbow method inflection confirmed at **$K = 3$**; verified with Silhouette Analysis.
    - Discovered 3 Subterranean Aquifer Facies:
      1. 🟢 **Cluster 1: Pristine Soft Aquifers** ($32.8\%$ of wells, 5,985 wells): Mean $\text{EC} = 385.5\ \\mu S/cm$, $\text{Hardness} = 164.9\text{ mg/L}$, $\text{TDS} = 246.7\text{ mg/L}$. (Konkan coastal & forest belt).
      2. 🟠 **Cluster 0: Deccan Basalt Hardwater** ($46.9\%$ of wells, 8,551 wells): Mean $\text{EC} = 990.9\ \\mu S/cm$, $\text{Hardness} = 336.9\text{ mg/L}$, elevated Magnesium ($45.1\text{ mg/L}$). (Central Maharashtra plateau).
      3. 🔴 **Cluster 2: Hyper-Mineralized Saline Aquifers** ($20.3\%$ of wells, 3,713 wells): Mean $\text{EC} = 1881.6\ \\mu S/cm$, $\text{Hardness} = 569.1\text{ mg/L}$, $\text{Chloride} = 213.3\text{ mg/L}$, elevated SAR. (Arid depression & agricultural runoff).
    - Diagnostic artifacts: `kmeans_elbow_silhouette.png` and `kmeans_cluster_profiles.png`.
  - **Hierarchical Agglomerative Clustering (Assignment 4):**
    - Benchmarked 3 linkage criteria on 35 Maharashtra district centroids:
      - Average Linkage: Cophenetic correlation $c = 0.8345$
      - Complete Linkage: Cophenetic correlation $c = 0.7066$
      - Ward's Minimum Variance Linkage: Cophenetic correlation $c = 0.6920$
    - Generated full 35-district Dendrogram (`hierarchical_dendrogram.png`) with clear colored macro-cluster branches and cut-off threshold at distance = 6.5.
  - **Executive Civic Dashboard:** Generated `maharashtra_aquifer_clusters_dashboard.png` combining 2D PCA cluster space with cluster centroid markers and key environmental indicator comparisons. 

---

## 🚀 Queued Next: Milestone 6

* **Interactive Streamlit Dashboard (`dashboard/app.py`):**
  - **Tab 1: Maharashtra Aquifer Explorer & GIS Map:** District choropleth / vulnerability heatmaps and WQI distribution.
  - **Tab 2: Live Well Water Safety & Potability Predictor:** Interactive sensor sliders calling trained Decision Tree and SVM models with real-time confidence gauges.
  - **Tab 3: Continuous Hardness & Lime Softening Dosage Calculator:** Calling SVR/KNN regression models to compute exact chemical treatment dosages ($g/kL$ and $kg/day$ for 1 MLD plant).
  - **Tab 4: Unsupervised Geochemical Facies Classifier:** Real-time PCA projection and K-Means cluster assignment with tailored civic action recommendations.
  - **Tab 5: Coursework Model Leaderboard & Diagnostics:** Interactive display of ROC curves, confusion matrices, dendrograms, and parity plots.
