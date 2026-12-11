# 💧 HydroML: Interactive Groundwater Intelligence & Decision Support Dashboard
## Milestone 6 Implementation Plan & System Architecture

**Project:** HydroML — Groundwater Quality & Potability Prediction for Maharashtra State  
**Author:** Sumitp Mane  
**Technology Stack:** Python, Streamlit, Scikit-Learn, Pandas, Plotly / Altair, Matplotlib  
**Dataset:** 18,249 Historical CGWB Monitoring Wells across all 35 Districts of Maharashtra  

---

## 🎯 Executive Vision & System Purpose

The **HydroML Interactive Dashboard** bridges three crucial domains:
1. **🏛️ Government Environmental Administration (Macro-Scale):** Equipping the *Jal Jeevan Mission (JJM)*, *Ground Water Surveys and Development Agency (GSDA)*, and *Maharashtra Jeevan Pradhikaran (MJP)* with evidence-based decision-making tools for capital expenditure and water treatment fund allocation.
2. **🏡 Common Citizens & Domestic Households (Micro-Scale):** Empowering rural and urban families with actionable water safety insights, health risk warnings, and an unbiased purifier recommender that saves them money.
3. **🎓 Academic ML Evaluation & Viva Defense:** Demonstrating live inference from all coursework models (Decision Tree, SVM, SVR, KNN, Linear/Poly Regression, PCA, K-Means, Hierarchical Clustering) with complete diagnostic verification.

---

## 🏛️ The 4 Core Dashboard Pillars

```
+---------------------------------------------------------------------------------------------------+
|               🌊 HydroML: MAHARASHTRA GROUNDWATER DECISION SUPPORT SYSTEM                         |
|   [18,249 Monitored Wells]  |  [35 Districts Covered]  |  [5 Critical Alert Zones: 🔴 Urgent Action]  |
+---------------------------------------------------------------------------------------------------+
|                                                                                                   |
|  [Tab 1: 🏛️ Government Command Center]     [Tab 2: 🏡 Citizen & Household Advisory]             |
|  * State Water Treatment Priority Ranking    * "Is My Water Safe?" Family Health Check            |
|  * 1 MLD / 5 MLD Chemical Dosing Calculator  * Smart Water Purifier Recommender (Save Money!)     |
|  * District "Civic Action Card" Generator    * Scaling & Soap Wastage Risk Indicators             |
|                                                                                                   |
|  [Tab 3: 🧪 Live ML Testing Terminal]       [Tab 4: 📊 Model Benchmark & Diagnostics]            |
|  * Interactive Digital Field Sliders         * 5-Model Classification & Regression Leaderboards   |
|  * Dual Classification (DT & SVM Consensus)  * Interactive Gallery of All 22+ Syllabus Plots      |
|  * SVR Continuous Hardness Prediction        * Overfitting Curves, ROC, Dendrogram & Biplots      |
|                                                                                                   |
+---------------------------------------------------------------------------------------------------+
```

---

### Pillar 1: 🏛️ Government Executive Command Center (Jal Jeevan Mission / GSDA)
*Target Users: State Ministers, District Collectors, Municipal Water Engineers, GSDA Hydrogeologists.*

* **1.1 State Water Treatment Priority Ranking Matrix:**
  * Categorizes all 35 districts into **3 Strategic Civic Tiers**:
    * 🔴 **Critical Priority (> 400 mg/L Hardness):** Solapur, Jalna, Buldana, Aurangabad, Jalgaon (Urgent centralized lime-softening needed).
    * 🟠 **Moderate Priority (300 to 400 mg/L Hardness):** Latur, Dhule, Yavatmal, Osmanabad, Sangli, Beed, Ahmednagar (Routine softening & canal blending).
    * 🟢 **Compliant / Safe (< 300 mg/L Hardness):** Sindhudurg, Ratnagiri, Raigad (Pristine coastal baseline).
  * Interactive sorting by Hardness, Potability Failure Rate, or Chemical Reagent Demand.

* **1.2 Municipal Chemical Dosing & Procurement Budget Calculator:**
  * Allows municipal engineers to enter their local town plant capacity: **$1\text{ MLD}$, $5\text{ MLD}$, or $10\text{ MLD}$** ($1\text{ MLD} = 1,000,000\text{ Liters/Day}$).
  * Instantly computes:
    * Required daily Hydrated Lime $\text{Ca(OH)}_2$ in **$\text{kg/day}$** and **$\text{Tons/month}$**.
    * Estimated monthly chemical reagent procurement cost in **₹ Lakhs** (based on standard market lime rates of ₹8.50/kg).
    * Sludge generation estimation (for environmental waste management).

* **1.3 One-Click District "Civic Action Card":**
  * Select any Maharashtra district to generate an instant administrative brief:
    * Overall Groundwater Safety Grade (A / B / C / D).
    * Dominant chemical hazards (Magnesium Hardness vs Salinity vs Alkalinity).
    * Mandated Public Works action plan (Centralized Lime-Soda Plant vs Rainwater Dilution vs Direct Gravity Supply).

---

### Pillar 2: 🏡 Citizen & Household Advisory Portal (Common People)
*Target Users: Domestic Households, Families, Village Residents, Apartment Societies.*

* **2.1 "Is My Water Safe for My Family?" (Instant 1-Click Health Card):**
  * Simple dropdown to select your district or village.
  * Clear, color-coded **Traffic-Light Safety Badges (🟢 Safe / 🟡 Caution / 🔴 Unsafe)**.
  * Plain-English health explanation without complex chemical jargon.

* **2.2 "Smart Home Water Purifier Recommender" (Save Money!):**
  * **The Problem:** Aggressive commercial sales tactics mislead citizens into buying expensive ₹15,000–₹25,000 RO purifiers that waste 70% of water, even when their water doesn't need RO.
  * **Our Unbiased ML Recommendation Engine:**
    * **If TDS < 300 mg/L & Hardness < 200 mg/L (e.g. Sindhudurg, Ratnagiri):**  
      👉 *"Do NOT buy an expensive RO! Your water is naturally soft and sweet. A basic ₹2,000 UV filter or simple boiling is 100% safe and saves you thousands of rupees."*
    * **If Hardness > 400 mg/L & High Magnesium (e.g. Solapur, Jalna, Buldana):**  
      👉 *"Water is very hard. You need an Ion-Exchange Water Softener for geysers/appliances and a standard drinking purifier."*
    * **If TDS > 1,000 mg/L (Saline Aquifers):**  
      👉 *"RO purifier is mandatory to remove dissolved saline salts."*

* **2.3 Household Distress & Health Risk Index:**
  * **Kidney Stone (Urolithiasis) Risk Meter:** Evaluates risk level based on local Magnesium-to-Calcium ratios.
  * **Solar Geyser & Bathroom Plumbing Scaling Score:** Warning regarding white mineral crust blockages.
  * **Detergent Wastage Index:** Estimates extra soap and detergent required due to hardness neutralizing lather.

---

### Pillar 3: 🧪 Live Machine Learning Testing Terminal (Field IoT Simulator)
*Target Users: Field Testing Chemists, IoT Monitoring Stations, Viva Examiners.*

* **3.1 Interactive Sensor Input Console:**
  * Precision sliders for 10 parameters: `pH`, `EC`, `Calcium`, `Magnesium`, `Sodium`, `Chloride`, `Sulphate`, `Bicarbonate`, `TDS`, `SAR`.
  * **"Quick Preset Scenarios"** buttons for rapid 1-click testing:
    * 📍 *Solapur High-Hardness Well* (449 mg/L)
    * 📍 *Sindhudurg Pristine Coastal Well* (121 mg/L)
    * 📍 *Jalna Severe Basaltic Hardwater* (440 mg/L)
    * 📍 *Hyper-Saline Irrigation Well* (1,900 µS/cm EC)

* **3.2 Dual-Engine Real-Time ML Inference:**
  * **Classification Consensus (Binary Safety):**
    * Calls our trained **Decision Tree** (100% training logic) and **Support Vector Machine (SVM RBF)** to output consensus potability prediction with a confidence gauge.
  * **Continuous Hardness Forecast (Regression):**
    * Calls our winning **Support Vector Regressor (SVR - RBF, $R^2 = 0.92$)** to forecast exact continuous hardness in $\text{mg/L}$.
    * Instantly computes the stoichiometric hydrated lime dosage for that specific well ($g / 1,000\text{ Liters}$).
  * **Aquifer Facies Assignment (Unsupervised K-Means):**
    * Projects the well into the 3 natural aquifer clusters (*Pristine Soft*, *Deccan Basalt Hardwater*, or *Hyper-Mineralized Saline*).

---

### Pillar 4: 📊 Syllabus Model Leaderboard & Diagnostics Gallery
*Target Users: College Professors, Academic Evaluators, Data Science Reviewers.*

* **4.1 Syllabus Model Leaderboards:**
  * **Classification Benchmark Table:** Decision Tree, SVM (RBF), KNN, Logistic Regression, Gaussian Naive Bayes (Accuracy, F1-Score, ROC-AUC, Fit Time).
  * **Regression Benchmark Table:** SVR (RBF), KNN Regressor, Linear Regression (OLS), Ridge ($L_2$), Lasso ($L_1$) ($R^2$ Score, RMSE, MAE, Fit Time).
  * Explicit highlight: **"Strictly No Random Forest"** in full compliance with coursework constraints.

* **4.2 Interactive Diagnostic Artifacts Gallery:**
  * Expanders with zoomable views of all 22+ high-resolution figures generated across the 5 notebooks:
    * ROC Curves & Confusion Matrices
    * Decision Tree Architecture (`plot_tree`, Top 3 Levels)
    * Parity Plots ($y = \hat{y}$) for SVR, KNN, and OLS
    * Polynomial Degrees 1, 2, 3 Overfitting Diagnosis Curves
    * Residual Homoscedasticity & Normality Diagnostics
    * Ridge vs. Lasso Regularization Paths
    * PCA Scree Plot & 2D Biplot
    * K-Means Elbow & Silhouette Curves
    * Hierarchical 35-District Dendrogram (Ward Linkage)
    * Dual-Panel Civic Treatment Forecast Dashboard

---

## 🛠️ Technical Architecture & Implementation Steps

### 1. File Organization:
```
E:\College\ML\Groundwater_Quality_Maharashtra\
├── dashboard/
│   ├── app.py                      # Main Streamlit Application
│   ├── export_models.py            # Serialization script exporting trained ML models
│   ├── models/                     # Saved joblib model binaries
│   │   ├── scaler.pkl              # StandardScaler fitted on 14,599 training wells
│   │   ├── decision_tree.pkl       # Trained DT Classifier
│   │   ├── svm_rbf.pkl             # Trained SVM RBF Classifier
│   │   ├── svr_rbf.pkl             # Trained SVR RBF Regressor (Winning continuous model)
│   │   ├── knn_regressor.pkl       # Trained KNN Regressor
│   │   ├── pca_model.pkl           # Fitted PCA model (11 components)
│   │   └── kmeans_model.pkl        # Fitted K-Means model (K=3)
│   └── assets/                     # Static styling and logo icons
├── data/
│   └── maharashtra_features.csv    # 18,249 Cleaned & Engineered groundwater matrix
└── reports/figures/                # 29 High-resolution visual artifacts
```

### 2. Implementation Execution Sequence:
1. **Phase 1: Model Export (`dashboard/export_models.py`):**
   * Script loads `data/maharashtra_features.csv`, performs the exact leakage-free train/test split, fits the official syllabus models, and serializes them using `joblib`.
2. **Phase 2: Core Dashboard Engine (`dashboard/app.py`):**
   * Implements custom GovTech theme styling (Deep Navy `#1A365D`, Clean Teal `#007791`, Emerald `#10B981`, Crimson `#EF4444`).
   * Loads cached models with `@st.cache_resource` for zero-latency slider interactions.
   * Builds the 4 modular tabs (Government Command Center, Citizen Advisor, Live ML Terminal, Model Diagnostics).
3. **Phase 3: Verification & Local Testing:**
   * Run and verify that Streamlit launches cleanly and all interactive sliders, budget calculators, and model predictions execute instantaneously.

---

## 📋 Verification Checklist for Success
- [ ] Government Tab allows selecting any district and computes MLD lime budget accurately.
- [ ] Citizen Tab provides unbiased purifier recommendations and health alerts without technical jargon.
- [ ] No farmer or Jal Samadhan sections included (per user instruction).
- [ ] Live ML Terminal executes real-time inference using Decision Tree, SVM, SVR, and KNN.
- [ ] Academic Leaderboard displays syllabus performance without Random Forest.
- [ ] High-resolution diagnostic figures from `reports/figures/` render seamlessly in the gallery.

