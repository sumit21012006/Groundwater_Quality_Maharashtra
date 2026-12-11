# 💧 HydroML: Groundwater Quality & Potability Prediction for Maharashtra State
### Comprehensive Machine Learning Mini-Project Implementation Plan
**Author:** Sumitp Mane  
**Domain:** Environmental Engineering, Public Health & Civic Infrastructure  
**Data Source:** Central Ground Water Board (CGWB), Ministry of Jal Shakti, Government of India  
**Platform:** National Water Informatics Centre (NWIC) — National Water Data Portal  

---

## 📌 1. Project Overview & Real-Life Civic Impact

### 1.1 The Real-Life Problem
Groundwater is the primary source of drinking and agricultural irrigation water for over **80% of rural and semi-urban communities across Maharashtra**. However, intensive agriculture, industrial discharge, basaltic geological formations, and over-extraction have caused widespread chemical contamination:
- **High Total Hardness & Salinity:** Severe scaling in pipes, boilers, and soil degradation in western Maharashtra and Vidarbha.
- **Nitrate & Sulphate Runoff:** Fertilizer leaching causing severe methemoglobinemia risks in infants.
- **Extreme Mineralization:** Elevated Electrical Conductivity and Sodium levels rendering groundwater unfit for irrigation (high Sodium Adsorption Ratio - SAR).

Manual laboratory water testing takes weeks and is expensive for rural gram panchayats. **Machine Learning provides an instantaneous, cost-effective screening tool** to classify water potability and forecast contamination parameters directly from basic sensor/chemical measurements.

### 1.2 Alignment with Indian National Standards
This project benchmarks water safety directly against the **Bureau of Indian Standards (BIS 10500:2012 — Drinking Water Specification)**:
- **pH:** Acceptable range 6.5 – 8.5
- **Total Hardness:** Acceptable $\le 300\text{ mg/L}$, Permissible $\le 600\text{ mg/L}$
- **Calcium ($\text{Ca}^{2+}$):** Acceptable $\le 75\text{ mg/L}$, Permissible $\le 200\text{ mg/L}$
- **Magnesium ($\text{Mg}^{2+}$):** Acceptable $\le 30\text{ mg/L}$, Permissible $\le 100\text{ mg/L}$
- **Chloride ($\text{Cl}^-$):** Acceptable $\le 250\text{ mg/L}$, Permissible $\le 1000\text{ mg/L}$
- **Sulphate ($\text{SO}_4^{2-}$):** Acceptable $\le 200\text{ mg/L}$, Permissible $\le 400\text{ mg/L}$
- **Total Dissolved Solids (TDS):** Acceptable $\le 500\text{ mg/L}$, Permissible $\le 2000\text{ mg/L}$

---

## 📦 2. Dataset Architecture & Verification

- **Repository:** Central Ground Water Board (CGWB) Maharashtra Ground Water Monitoring Stations (1961–2025).
- **Local Path:** `E:\College\ML\Groundwater_Quality_Maharashtra\data\cgwb_maharashtra_groundwater_1961_2025.csv`
- **Total Records:** 18,249 monitoring records across all **35 districts of Maharashtra**.
- **Clean Verified Records:** **14,282 samples** with 100% complete core chemical parameters.

### 2.1 Core Continuous Numerical Features
1. `Potential of Hydrogen (pH)`: Acidity / alkalinity measure.
2. `Electric Conductivity (μS/cm)`: Ionic concentration / mineralization.
3. `Total Hardness (mgCaCO3/L)`: Combined calcium and magnesium concentration.
4. `Calcium (mg/L)`: Dominant divalent cation.
5. `Magnesium (mg/L)`: Secondary divalent cation.
6. `Sodium (mg/L)`: Monovalent alkali cation (sodicity indicator).
7. `Chloride (mg/L)`: Primary inorganic anion (salinity indicator).
8. `Sulphate (mg/L)`: Dissolved sulphate salts.
9. `Bicarbonate (mg/L)`: Primary buffering anion.
10. `Carbonate (mg/L)`: Alkaline carbonate anion.
11. `Latitude` & `Longitude`: Exact geographic coordinates of the monitoring well.

### 2.2 Engineered Scientific Indicators
- **Total Dissolved Solids ($TDS$):** Calculated via standard hydrologic ratio: $TDS \approx 0.64 \times EC$.
- **Sodium Adsorption Ratio ($SAR$):** Standard agricultural soil hazard index:
  $$SAR = \frac{\text{Na}^+}{\sqrt{\frac{\text{Ca}^{2+} + \text{Mg}^{2+}}{2}}}$$
- **Weighted Arithmetic Water Quality Index ($WQI$):** Continuous index aggregating normalized sub-indices of pH, Hardness, Calcium, Magnesium, Chloride, and Sulphate according to BIS relative weights.

---

## 🎯 3. Problem Formulation: 3 Synergistic ML Tasks

```
INPUT: Chemical Ion Measurements (pH, EC, Ca, Mg, Na, Cl, SO4, HCO3, Location)
  │
  ├─── TASK 1: SUPERVISED CLASSIFICATION
  │    ├── Binary: Is this water Potable / Safe to Drink under BIS 10500? (0 = No, 1 = Yes)
  │    └── Multi-Class: Water Quality Category (Excellent / Good / Poor / Very Poor / Unsuitable)
  │
  ├─── TASK 2: SUPERVISED REGRESSION
  │    ├── Predict Continuous Total Hardness (mg/L) from rapid-sensor ion measurements
  │    └── Predict Continuous Water Quality Index (WQI score: 0 to 150+)
  │
  └─── TASK 3: UNSUPERVISED LEARNING & DIMENSIONALITY REDUCTION
       ├── PCA: Reduce 9 chemical dimensions to 2-3 Principal Components (>80% variance)
       └── K-Means & Hierarchical Clustering: Group Maharashtra districts into hydrochemical facies
```

---

## 🤖 4. Full Syllabus Coverage & Algorithm Matrix

Every single topic and algorithm studied in your ML coursework has a legitimate, rigorous role in this project:

| Category | Algorithm / Technique | Project Application & Syllabus Mapping |
|---|---|---|
| **Data Preprocessing** | Missing Value Imputation | Compare median vs KNN imputation across chemical fields. |
| **Data Preprocessing** | Outlier Detection | Boxplots, IQR trimming, and Z-score filtering for geochemical spikes. |
| **Feature Scaling** | StandardScaler vs MinMaxScaler vs RobustScaler | Scale high-range features ($EC \sim 15,000$) vs low-range ($pH \sim 7.5$); compare impacts. |
| **EDA & Statistics** | Correlation Heatmap & Distributions | Pearson correlation matrix ($EC \leftrightarrow TDS \leftrightarrow Cl$); skewness and log-transforms. |
| **Classification** | **Logistic Regression** | Baseline linear boundary for BIS Potability classification (L1 & L2 penalty). |
| **Classification** | **K-Nearest Neighbors (KNN)** | Classify potability based on local chemical similarity; tune $K$ and distance metric. |
| **Classification** | **Support Vector Machine (SVM)** | Find optimal hyperplane using Linear, Polynomial, and RBF kernels with GridSearchCV. |
| **Classification** | **Gaussian Naive Bayes** | Probabilistic classification assuming normal ion distribution conditional on potability. |
| **Classification** | **Decision Tree Classifier** | Human-interpretable decision tree generating clear rules for field technicians. |
| **Classification** | **Decision Tree Classifier** | Ensemble bagging model; compute Gini feature importance rankings across all ions. |
| **Regression** | **Linear Regression (Simple & Multiple)** | Model relationship between mineral ions and Total Hardness / WQI. |
| **Regression** | **Polynomial Regression** | Fit non-linear ionic interaction terms (degree 2 with interaction terms). |
| **Regression** | **Ridge ($L_2$) & Lasso ($L_1$) Regression** | Regularization tuning to prevent overfitting and eliminate redundant chemical features. |
| **Regression** | **KNN Regressor** | Non-parametric neighborhood interpolation for water hardness prediction. |
| **Dimensionality Reduction** | **Principal Component Analysis (PCA)** | Scree plot, eigenvalue decomposition, 2D/3D component loading biplots. |
| **Unsupervised Clustering** | **K-Means Clustering** | Elbow method + Silhouette analysis to segment Maharashtra into hydrochemical clusters. |
| **Unsupervised Clustering** | **Hierarchical Clustering** | Dendrogram visualization to discover natural geochemical sample groupings. |
| **Model Evaluation** | Evaluation Suite | Confusion Matrix, ROC-AUC curve, Precision-Recall, $R^2$, RMSE, MAE, Cross-Validation. |

---

## 🗺️ 5. Step-by-Step 8-Phase Execution Roadmap

### Phase 1: Data Audit, Ingestion & Environment Setup
- Set up organized project directory structure: `data/`, `notebooks/`, `src/`, `dashboard/`, `reports/`.
- Ingest the official CGWB CSV file; audit column formats, special characters ($\mu$S/cm), and null distributions.
- Save cleaned baseline dataset with standardized snake_case column names.

### Phase 2: Geochemical Data Cleaning & Preprocessing
- Detect and treat missing values (impute median for continuous ions).
- Apply IQR and Z-score outlier detection; document natural geological extremes versus sensor anomalies.
- Compute derived columns: $TDS$, $SAR$, $WQI$, and binary BIS Potability flag (`is_potable`).

### Phase 3: Exploratory Data Analysis & Hydrochemical Profiling
- Correlation matrix and heatmap across all chemical ions.
- Distribution plots (histograms, KDE curves, log-normal distributions).
- District-level aggregation: identify the top 5 districts in Maharashtra with the highest water hardness and salinity.

### Phase 4: Feature Engineering, Scaling & Pipeline Construction
- Build scikit-learn `Pipeline` and `ColumnTransformer`.
- Compare `StandardScaler`, `MinMaxScaler`, and `RobustScaler`.
- Perform stratified train-test split ($80/20$) to maintain balanced potability class distribution.

### Phase 5: Supervised Learning — Classification Suite
- Train and benchmark all 6 classification algorithms:
  1. Logistic Regression
  2. KNN Classifier
  3. Support Vector Machine (Linear & RBF)
  4. Gaussian Naive Bayes
  5. Decision Tree
  6. Random Forest
- Perform 5-fold Cross-Validation and hyperparameter optimization (`GridSearchCV`).
- Plot Confusion Matrices, ROC Curves, and Precision-Recall Curves.

### Phase 6: Supervised Learning — Regression Suite
- Predict continuous `Total Hardness` and `WQI`:
  1. Simple & Multiple Linear Regression
  2. Polynomial Regression ($degree=2$)
  3. Ridge Regression & Lasso Regression (Alpha tuning)
  4. KNN Regressor
- Evaluate using $R^2$ score, Mean Squared Error (MSE), Root Mean Squared Error (RMSE), and Mean Absolute Error (MAE).
- Generate Residual vs Fitted plots to assess homoscedasticity.

### Phase 7: Unsupervised Learning — PCA & Geochemical Clustering
- Apply PCA on the standardized continuous chemical matrix:
  - Generate Scree plot & cumulative explained variance.
  - Interpret principal components (e.g., PC1 = Salinity/Mineralization, PC2 = Hardness).
- Apply K-Means Clustering:
  - Determine optimal $K$ using Elbow method (Inertia) and Silhouette Scores.
  - Characterize clusters (e.g., Cluster 0 = Fresh potable groundwater, Cluster 1 = Hard basaltic water, Cluster 2 = High salinity/sodic water).
- Generate Hierarchical Clustering Dendrogram.

### Phase 8: Interactive Streamlit Web Dashboard
Build a clean, high-impact web dashboard with 4 core views:
1. **District Water Quality Map & Insights:** Interactive exploration of water parameters across Maharashtra's 35 districts.
2. **Live Potability & Safety Predictor:** Interactive sliders for laboratory measurements ($pH, EC, Ca, Mg, Na, Cl, SO_4$) providing instant ML classification and BIS limit checks.
3. **Continuous Index Forecaster:** Regression model predicting expected Hardness and WQI score.
4. **Model Performance & Syllabus Leaderboard:** Transparent comparison table with accuracy, F1, ROC-AUC, $R^2$, and confusion matrices.

---

## 📁 6. Project Directory Structure

```
E:\College\ML\Groundwater_Quality_Maharashtra\
│
├── data\
│   ├── cgwb_maharashtra_groundwater_1961_2025.csv   # Raw official CGWB data
│   └── maharashtra_groundwater_cleaned.csv          # Preprocessed data with WQI & Potability
│
├── notebooks\
│   ├── 01_data_cleaning_and_eda.ipynb              # Ingestion, cleaning, outlier handling & EDA
│   ├── 02_feature_engineering_scaling.ipynb        # BIS labeling, WQI formula & scaler comparisons
│   ├── 03_classification_models.ipynb             # Logistic, KNN, SVM, Naive Bayes, Decision Tree, RF
│   ├── 04_regression_models.ipynb                 # Linear, Polynomial, Ridge, Lasso, KNN Regressor
│   └── 05_pca_and_clustering.ipynb                # PCA scree plot & K-Means/Hierarchical clustering
│
├── src\
│   ├── __init__.py
│   ├── data_loader.py                              # Data loading and cleaning helpers
│   ├── wqi_calculator.py                           # BIS 10500 standards & WQI computation
│   └── model_utils.py                              # Training, evaluation & visualization functions
│
├── dashboard\
│   ├── app.py                                      # Streamlit interactive multi-page web dashboard
│   └── style.css                                   # Styling and themes
│
├── reports\
│   ├── figures\                                    # Generated plots (heatmaps, ROC curves, PCA plots)
│   ├── Groundwater_Quality_Implementation_Plan_Sumitp_Mane.pdf
│   └── Final_Project_Report.md
│
├── requirements.txt                                # Python dependencies (pandas, scikit-learn, streamlit)
└── README.md                                       # Comprehensive project documentation
```

---

## 🏆 7. Expected Academic & Evaluator Takeaways

1. **Authenticity:** Using official Government of India (CGWB/NWIC) data instead of synthetic/toy datasets immediately establishes credibility.
2. **Full Syllabus Demonstration:** Seamlessly covers all mandatory ML techniques without forcing any artificial scenarios.
3. **Real Civic Value:** Addresses genuine groundwater challenges across Maharashtra (salinity in Vidarbha, hardness in Marathwada, coastal intrusion in Konkan).
4. **Professional Dashboard:** Complete end-to-end deployment showing that the machine learning models serve real-world stakeholders.
