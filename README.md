---
title: HydroML Maharashtra Groundwater
emoji: 💧
colorFrom: blue
colorTo: teal
sdk: docker
app_port: 7860
pinned: false
---

# HydroML — Maharashtra Groundwater Quality & Potability Intelligence

End-to-end Machine Learning platform built on **18,249 CGWB groundwater monitoring records** across **1,850 stations** and **35 districts of Maharashtra**, compliant with **BIS 10500:2012**.

## Modules
- **Government Command Center:** 35-district priority matrix and municipal hydrated lime `Ca(OH)2` dosing simulator.
- **District Intelligence:** Geochemical radar fingerprints, purifier recommendations, and household risk indicators.
- **ML Testing Terminal:** Full 10-ion inference with Decision Tree, SVM (RBF), KNN-5, Logistic Regression, Gaussian Naive Bayes, SVR, PCA, and K-Means.
- **Village & Well Finder (GPS + OpenStreetMap):** Interactive station map with Haversine Spatial KNN interpolation (`K=7`).
- **Citizen Quick Check (Pocket TDS Mode):** 4-feature reduced ML inference (`TDS + pH + Location`), KNN ion imputation, and RO water-savings calculator.
- **Farmer Irrigation Advisor:** USSL Salinity–Sodicity ML classification, KNN `SAR` estimation, drip-emitter scaling risk, and crop suitability guidance.

## Run Locally
```bash
pip install -r requirements.txt
python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
```
Open `http://127.0.0.1:8000/` in your browser.
