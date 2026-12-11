"""
HydroML — Premium Groundwater Intelligence & Machine Learning Platform
Government Tech + Environmental Intelligence Dashboard
National Jal Jeevan Mission & GSDA Maharashtra Edition
"""

import os
import sys
import warnings
import pickle
from pathlib import Path

os.environ['LOKY_MAX_CPU_COUNT'] = '4'
warnings.filterwarnings('ignore')

import pandas as pd
import numpy as np
import streamlit as st
import plotly.express as px
import plotly.graph_objects as go

# ─────────────────────────────────────────────────────────────────────────────
# Page configuration
# ─────────────────────────────────────────────────────────────────────────────
st.set_page_config(
    page_title="HydroML — Maharashtra Aquifer Intelligence",
    page_icon="💧",
    layout="wide",
    initial_sidebar_state="expanded",
)

# ─────────────────────────────────────────────────────────────────────────────
# Paths
# ─────────────────────────────────────────────────────────────────────────────
BASE    = Path(__file__).parent.parent
DATA    = BASE / "data" / "maharashtra_features.csv"
MODELS  = Path(__file__).parent / "models"
FIGURES = BASE / "reports" / "figures"

# ─────────────────────────────────────────────────────────────────────────────
# Ultra-Premium GovTech & Environmental Intelligence CSS
# ─────────────────────────────────────────────────────────────────────────────
CUSTOM_CSS = """
<style>
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;600&display=swap');

:root {
    --navy-900:  #0F2438;
    --navy-800:  #163A5F;
    --navy-700:  #1F4E79;
    --teal-700:  #06606A;
    --teal-600:  #087E8B;
    --teal-500:  #0EA5B6;
    --aqua-500:  #36BFC0;
    --aqua-100:  #E6F7F7;
    --bg-page:   #F5F8FC;
    --card-bg:   #FFFFFF;
    --border:    #E2EBF3;
    --border-light: #EDF3F8;
    --text-primary: #1E2D3D;
    --text-secondary: #5A6E82;
    --text-muted: #8A9BA8;
    --green-600: #269B72;
    --green-100: #E6F5EF;
    --amber-600: #E9A23B;
    --amber-100: #FEF6EB;
    --red-600:   #DC5A5A;
    --red-100:   #FDECEC;
    --shadow-sm: 0 1px 3px rgba(15,36,56,0.06);
    --shadow-md: 0 4px 16px -2px rgba(15,36,56,0.08);
    --shadow-lg: 0 8px 28px -4px rgba(15,36,56,0.12);
}

html, body, [class*="css"] {
    font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif !important;
    background-color: var(--bg-page) !important;
    color: var(--text-primary) !important;
}

#MainMenu, footer, header { visibility: hidden; }

.main .block-container {
    padding: 1.25rem 2.5rem 3.5rem 2.5rem !important;
    max-width: 1440px !important;
}

/* ── Sidebar Styling ── */
[data-testid="stSidebar"] {
    background: linear-gradient(185deg, var(--navy-900) 0%, var(--navy-800) 45%, #133353 100%) !important;
    border-right: 1px solid rgba(255,255,255,0.08) !important;
    box-shadow: 4px 0 24px rgba(15,36,56,0.2) !important;
}
[data-testid="stSidebar"] * {
    color: #FFFFFF !important;
}
[data-testid="stSidebar"] [data-testid="stRadio"] label {
    background: rgba(255,255,255,0.05) !important;
    border-radius: 10px !important;
    padding: 0.75rem 1rem !important;
    margin-bottom: 0.35rem !important;
    transition: all 0.25s ease !important;
    border: 1px solid rgba(255,255,255,0.08) !important;
    font-weight: 500 !important;
    font-size: 0.92rem !important;
    letter-spacing: 0.01em !important;
    cursor: pointer !important;
}
[data-testid="stSidebar"] [data-testid="stRadio"] label:hover {
    background: rgba(54,191,192,0.18) !important;
    border-color: rgba(54,191,192,0.4) !important;
    transform: translateX(3px) !important;
}

/* ── Executive Top Header ── */
.gov-top-banner {
    background: linear-gradient(135deg, var(--navy-900) 0%, var(--navy-800) 55%, var(--teal-700) 100%);
    border-radius: 16px;
    padding: 1.5rem 2rem;
    color: #FFFFFF;
    margin-bottom: 1.8rem;
    box-shadow: var(--shadow-md);
    position: relative;
    overflow: hidden;
    border: 1px solid rgba(255,255,255,0.12);
}
.gov-top-banner::after {
    content: "";
    position: absolute;
    top: 0; right: 0; bottom: 0;
    width: 350px;
    background: radial-gradient(circle at 80% 50%, rgba(54,191,192,0.25), transparent 70%);
    pointer-events: none;
}
.gov-emblem-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    background: rgba(255,255,255,0.12);
    backdrop-filter: blur(8px);
    border: 1px solid rgba(255,255,255,0.2);
    border-radius: 30px;
    padding: 0.28rem 0.9rem;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: #E6F7F7;
    margin-bottom: 0.6rem;
}
.gov-title {
    font-size: 2.1rem;
    font-weight: 800;
    letter-spacing: -0.03em;
    color: #FFFFFF;
    line-height: 1.15;
    margin: 0;
}
.gov-subtitle {
    font-size: 0.92rem;
    color: rgba(255,255,255,0.8);
    font-weight: 400;
    margin-top: 0.4rem;
    max-width: 900px;
}
.gov-telemetry-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    color: #36BFC0;
    background: rgba(15,36,56,0.6);
    padding: 0.35rem 0.8rem;
    border-radius: 8px;
    border: 1px solid rgba(54,191,192,0.3);
    margin-top: 0.8rem;
}
.live-pulse {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background-color: #269B72;
    box-shadow: 0 0 0 0 rgba(38,155,114,0.7);
    animation: pulse-green 1.8s infinite;
}
@keyframes pulse-green {
    0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(38,155,114,0.7); }
    70% { transform: scale(1); box-shadow: 0 0 0 7px rgba(38,155,114,0); }
    100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(38,155,114,0); }
}

/* ── Modern KPI Stat Cards ── */
.kpi-container {
    background: var(--card-bg);
    border-radius: 14px;
    padding: 1.25rem 1.4rem;
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
    position: relative;
    overflow: hidden;
}
.kpi-container:hover {
    transform: translateY(-3px);
    box-shadow: var(--shadow-md);
    border-color: var(--teal-500);
}
.kpi-accent-stripe {
    position: absolute;
    top: 0; left: 0; right: 0;
    height: 4px;
    background: linear-gradient(90deg, var(--teal-600), var(--aqua-500));
}
.kpi-stripe-critical {
    background: linear-gradient(90deg, #DC5A5A, #F58B8B);
}
.kpi-stripe-amber {
    background: linear-gradient(90deg, #E9A23B, #F6C87C);
}
.kpi-stripe-green {
    background: linear-gradient(90deg, #269B72, #6FD0A8);
}
.kpi-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.4rem;
}
.kpi-category {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--text-muted);
}
.kpi-badge {
    font-size: 0.7rem;
    font-weight: 700;
    padding: 0.15rem 0.55rem;
    border-radius: 12px;
}
.kpi-val {
    font-size: 2.2rem;
    font-weight: 800;
    color: var(--navy-900);
    letter-spacing: -0.03em;
    line-height: 1.1;
    margin: 0.3rem 0;
}
.kpi-desc {
    font-size: 0.8rem;
    color: var(--text-secondary);
    display: flex;
    align-items: center;
    gap: 0.35rem;
}

/* ── Content Card Container ── */
.panel-card {
    background: var(--card-bg);
    border-radius: 14px;
    border: 1px solid var(--border);
    padding: 1.4rem 1.6rem;
    box-shadow: var(--shadow-sm);
    margin-bottom: 1.3rem;
}
.panel-title {
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--navy-800);
    letter-spacing: -0.01em;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.2rem;
}
.panel-subtitle {
    font-size: 0.82rem;
    color: var(--text-secondary);
    margin-bottom: 1.1rem;
}

/* ── Section Dividers ── */
.section-headline {
    font-size: 1.25rem;
    font-weight: 800;
    color: var(--navy-900);
    letter-spacing: -0.02em;
    margin: 2rem 0 0.8rem 0;
    display: flex;
    align-items: center;
    gap: 0.6rem;
}
.section-headline::before {
    content: "";
    width: 5px;
    height: 1.35rem;
    background: linear-gradient(180deg, var(--teal-600), var(--aqua-500));
    border-radius: 4px;
    display: inline-block;
}

/* ── Model Consensus Chip ── */
.model-vote-card {
    background: var(--card-bg);
    border-radius: 12px;
    padding: 1rem 1.1rem;
    border: 1px solid var(--border);
    box-shadow: var(--shadow-sm);
    text-align: center;
    transition: all 0.2s;
}
.model-vote-card:hover {
    box-shadow: var(--shadow-md);
    transform: translateY(-2px);
}
.model-name {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--text-muted);
    text-transform: uppercase;
    letter-spacing: 0.05em;
    margin-bottom: 0.3rem;
}
.model-verdict {
    font-size: 1.1rem;
    font-weight: 800;
    padding: 0.25rem 0.6rem;
    border-radius: 8px;
    display: inline-block;
    margin: 0.2rem 0;
}
.model-metric {
    font-size: 0.75rem;
    font-family: 'JetBrains Mono', monospace;
    color: var(--text-secondary);
}

/* ── Chemical Stoichiometry Card ── */
.stoich-box {
    background: linear-gradient(135deg, #F0F7FB 0%, #E8F4F8 100%);
    border-left: 4px solid var(--teal-600);
    border-radius: 0 12px 12px 0;
    padding: 1.1rem 1.4rem;
    margin: 1rem 0;
}
.stoich-formula {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--navy-800);
    background: #FFFFFF;
    padding: 0.6rem 1rem;
    border-radius: 8px;
    border: 1px solid #D5E5F2;
    margin: 0.4rem 0;
    display: inline-block;
}

/* ── Citizen Water Safety Certificate ── */
.cert-card {
    background: #FFFFFF;
    border-radius: 18px;
    border: 2px solid var(--border);
    padding: 1.8rem;
    box-shadow: var(--shadow-md);
    position: relative;
    overflow: hidden;
}
.cert-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid var(--border-light);
    padding-bottom: 1rem;
    margin-bottom: 1.2rem;
}
.grade-seal {
    width: 75px;
    height: 75px;
    border-radius: 50%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    font-weight: 800;
    box-shadow: 0 4px 14px rgba(0,0,0,0.12);
    border: 3px solid #FFFFFF;
}
.grade-a { background: linear-gradient(135deg, #269B72, #1B7555); color: #FFF; }
.grade-b { background: linear-gradient(135deg, #36BFC0, #087E8B); color: #FFF; }
.grade-c { background: linear-gradient(135deg, #E9A23B, #B87618); color: #FFF; }
.grade-d { background: linear-gradient(135deg, #DC5A5A, #A73030); color: #FFF; }

/* ── Viva Defence Notes ── */
.viva-box {
    background: #FAF7F2;
    border-left: 4px solid #E9A23B;
    border-radius: 0 10px 10px 0;
    padding: 0.9rem 1.2rem;
    margin-top: 0.6rem;
    font-size: 0.82rem;
    color: #4A3A20;
    line-height: 1.55;
}
.viva-badge {
    font-size: 0.68rem;
    font-weight: 800;
    text-transform: uppercase;
    background: #E9A23B;
    color: #FFF;
    padding: 0.15rem 0.5rem;
    border-radius: 4px;
    margin-right: 0.4rem;
}
</style>
"""

st.markdown(CUSTOM_CSS, unsafe_allow_html=True)

# ─────────────────────────────────────────────────────────────────────────────
# Plotly Global Aesthetic Template
# ─────────────────────────────────────────────────────────────────────────────
PLOTLY_THEME = dict(
    paper_bgcolor="rgba(255,255,255,1)",
    plot_bgcolor="rgba(248,250,253,1)",
    font=dict(family="Plus Jakarta Sans, sans-serif", color="#1E2D3D", size=11),
    xaxis=dict(gridcolor="#E8EFF6", linecolor="#CBD5E0", showgrid=True, zeroline=False),
    yaxis=dict(gridcolor="#E8EFF6", linecolor="#CBD5E0", showgrid=True, zeroline=False),
    margin=dict(l=45, r=25, t=40, b=45),
    hoverlabel=dict(
        bgcolor="#0F2438",
        font_size=12,
        font_color="#FFFFFF",
        font_family="Plus Jakarta Sans",
        bordercolor="#087E8B"
    ),
)

# ─────────────────────────────────────────────────────────────────────────────
# Data & Model Loader
# ─────────────────────────────────────────────────────────────────────────────
@st.cache_data
def get_dataset():
    return pd.read_csv(DATA)

@st.cache_resource
def get_models():
    def load_p(fname):
        p = MODELS / fname
        if not p.exists():
            return None
        with open(p, "rb") as f:
            return pickle.load(f)

    return {
        "scaler":     load_p("scaler.pkl"),
        "reg_scaler": load_p("reg_scaler.pkl"),
        "geo_scaler": load_p("geo_scaler.pkl"),
        "dt":         load_p("decision_tree.pkl"),
        "svm":        load_p("svm_rbf.pkl"),
        "knn_cls":    load_p("knn_classifier.pkl"),
        "lr":         load_p("logistic_regression.pkl"),
        "gnb":        load_p("naive_bayes.pkl"),
        "svr":        load_p("svr_rbf.pkl"),
        "knn_reg":    load_p("knn_regressor.pkl"),
        "pca":        load_p("pca_model.pkl"),
        "kmeans":     load_p("kmeans_model.pkl"),
    }

df = get_dataset()
mdls = get_models()

FEATURE_COLS = ['ph','ec','calcium','magnesium','sodium','chloride','sulphate','bicarbonate','tds_calc','sar']
GEOCHEM_COLS = ['ph','ec','total_hardness','calcium','magnesium','sodium','chloride','sulphate','bicarbonate','tds_calc','sar']

CLUSTER_NAMES = {0: "Pristine Soft Aquifer", 1: "Hyper-Mineralized Saline", 2: "Deccan Basalt Hardwater"}
CLUSTER_COLORS= {0: "#269B72", 1: "#DC5A5A", 2: "#E9A23B"}
CLUSTER_ICONS = {0: "🟢", 1: "🔴", 2: "🟡"}
CLUSTER_DESC  = {
    0: "Naturally soft, low-TDS water (EC ≈ 387 µS/cm). Characteristic of Western Ghats recharge zones. Safe with standard aeration.",
    1: "Severe saline ingress & hyper-mineralized facies (EC ≈ 1883 µS/cm). High Cl & SO₄. Requires dual-stage RO membrane separation.",
    2: "Typical Deccan Traps Basaltic aquifer (EC ≈ 993 µS/cm). Calcium-magnesium bicarbonate facies. Mandatory municipal lime softening."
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

# ─────────────────────────────────────────────────────────────────────────────
# Helper functions
# ─────────────────────────────────────────────────────────────────────────────
def compute_lime(mean_hardness):
    return max(0.0, (mean_hardness - 300.0) * 0.74)

@st.cache_data
def get_district_analytics(data):
    g = data.groupby("district").agg(
        wells=("station", "count"),
        mean_hardness=("total_hardness", "mean"),
        mean_tds=("tds_calc", "mean"),
        mean_ec=("ec", "mean"),
        mean_ph=("ph", "mean"),
        mean_ca=("calcium", "mean"),
        mean_mg=("magnesium", "mean"),
        potable_rate=("is_potable", "mean"),
        mean_wqi=("wqi", "mean")
    ).reset_index()

    g["lime_kg_per_mld"] = g["mean_hardness"].apply(compute_lime)
    
    def tag_priority(row):
        h, t = row["mean_hardness"], row["mean_tds"]
        if h > 400 or t > 1500:
            return "CRITICAL", "#DC5A5A", "🔴 CRITICAL ACTION"
        elif h > 300 or t > 1000:
            return "HIGH", "#E9A23B", "🟠 HIGH ATTENTION"
        else:
            return "COMPLIANT", "#269B72", "🟢 BIS COMPLIANT"

    g["priority"], g["priority_color"], g["priority_label"] = zip(*g.apply(tag_priority, axis=1))
    g = g.sort_values("mean_hardness", ascending=False).reset_index(drop=True)
    g["rank"] = g.index + 1
    g["lat"] = g["district"].map(lambda d: DISTRICT_COORDS.get(d, (19.0, 75.0))[0])
    g["lon"] = g["district"].map(lambda d: DISTRICT_COORDS.get(d, (19.0, 75.0))[1])
    return g

dst = get_district_analytics(df)

# Cache 1,500 background PCA points for live biplot overlay
@st.cache_data
def get_pca_background():
    sample_df = df.sample(1500, random_state=42)
    X_geo = sample_df[GEOCHEM_COLS].values
    X_sc = mdls["geo_scaler"].transform(X_geo)
    coords = mdls["pca"].transform(X_sc)
    clusters = mdls["kmeans"].predict(X_sc)
    return pd.DataFrame({
        "PC1": coords[:, 0],
        "PC2": coords[:, 1],
        "Cluster": clusters,
        "Cluster_Name": [CLUSTER_NAMES[c] for c in clusters],
        "District": sample_df["district"].values,
        "Hardness": sample_df["total_hardness"].values
    })

pca_bg_df = get_pca_background()

# ─────────────────────────────────────────────────────────────────────────────
# SIDEBAR NAVIGATION
# ─────────────────────────────────────────────────────────────────────────────
with st.sidebar:
    st.markdown("""
<div style="padding: 1.2rem 0.5rem 1rem 0.5rem;">
    <div style="display:flex;align-items:center;gap:0.75rem;margin-bottom:0.4rem;">
        <span style="font-size:2.2rem;">💧</span>
        <div>
            <div style="font-size:1.4rem;font-weight:800;letter-spacing:-0.03em;color:#FFF;line-height:1;">HydroML</div>
            <div style="font-size:0.68rem;text-transform:uppercase;color:#36BFC0;font-weight:700;letter-spacing:0.08em;margin-top:0.2rem;">Aquifer Intelligence</div>
        </div>
    </div>
    <div style="font-size:0.76rem;color:rgba(255,255,255,0.7);line-height:1.4;margin-top:0.6rem;">
        Government of Maharashtra · Jal Jeevan Mission & GSDA Ground Water Intelligence Unit
    </div>
</div>
<div style="height:1px;background:rgba(255,255,255,0.12);margin:0.5rem 0 1.2rem 0;"></div>
""", unsafe_allow_html=True)

    page = st.radio(
        "Navigation",
        [
            "🏛️  Government Command Center",
            "🏡  Citizen Advisory Portal",
            "🧪  Live ML Testing Terminal",
            "📊  ML Diagnostics Gallery"
        ],
        label_visibility="collapsed"
    )

    st.markdown("""
<div style="height:1px;background:rgba(255,255,255,0.12);margin:1.6rem 0 1.2rem 0;"></div>
<div style="background:rgba(0,0,0,0.25);border-radius:10px;padding:0.9rem;border:1px solid rgba(255,255,255,0.08);">
    <div style="font-size:0.7rem;font-weight:700;text-transform:uppercase;color:#36BFC0;margin-bottom:0.4rem;letter-spacing:0.05em;">Telemetry Summary</div>
    <div style="font-size:0.75rem;color:rgba(255,255,255,0.85);line-height:1.6;">
        <b>Wells Audited:</b> 18,249<br>
        <b>Districts Covered:</b> 35<br>
        <b>Primary Model:</b> SVR RBF (R²=0.92)<br>
        <b>Validation Split:</b> 80/20 Stratified<br>
        <b>Regulatory Benchmark:</b> BIS 10500:2012
    </div>
</div>
<div style="margin-top:1.2rem;text-align:center;">
    <div style="font-size:0.65rem;color:rgba(255,255,255,0.45);text-transform:uppercase;letter-spacing:0.04em;">
        Coursework Compliance Verified<br>Strictly No Random Forest Implemented
    </div>
</div>
""", unsafe_allow_html=True)


# ─────────────────────────────────────────────────────────────────────────────
# PAGE 1: 🏛️ GOVERNMENT COMMAND CENTER
# ─────────────────────────────────────────────────────────────────────────────
if "Government" in page:

    st.markdown("""
<div class="gov-top-banner">
    <div class="gov-emblem-badge">
        <span>🇮🇳</span> GOVERNMENT OF MAHARASHTRA · WATER RESOURCES & JAL JEEVAN MISSION
    </div>
    <h1 class="gov-title">Executive Aquifer Quality Command Center</h1>
    <div class="gov-subtitle">
        Real-time geochemical surveillance, BIS 10500:2012 compliance auditing, and state-wide municipal chemical softening resource allocation.
    </div>
    <div class="gov-telemetry-pill">
        <span class="live-pulse"></span> SYSTEM STATUS: OPERATIONAL · 18,249 MONITORING WELLS · 35 DISTRICTS ACTIVE
    </div>
</div>
""", unsafe_allow_html=True)

    # ── High-Impact Telemetry Strip ──
    state_hard = df["total_hardness"].mean()
    state_tds  = df["tds_calc"].mean()
    pct_pot    = df["is_potable"].mean() * 100
    crit_count = (dst["priority"] == "CRITICAL").sum()
    high_count = (dst["priority"] == "HIGH").sum()
    daily_state_lime = (dst["lime_kg_per_mld"] * 10).sum() / 1000 # Assume 10 MLD per district in tonnes

    k1, k2, k3, k4, k5 = st.columns(5)
    with k1:
        st.markdown(f"""
<div class="kpi-container">
    <div class="kpi-accent-stripe"></div>
    <div class="kpi-header"><span class="kpi-category">Audit Scale</span><span class="kpi-badge" style="background:#E6F7F7;color:#087E8B;">100% Coverage</span></div>
    <div class="kpi-val">18,249</div>
    <div class="kpi-desc">CGWB Deep Aquifer Wells</div>
</div>""", unsafe_allow_html=True)
    with k2:
        st.markdown(f"""
<div class="kpi-container">
    <div class="kpi-accent-stripe kpi-stripe-critical"></div>
    <div class="kpi-header"><span class="kpi-category">Hotspot Watch</span><span class="kpi-badge" style="background:#FDECEC;color:#DC5A5A;">Action Req</span></div>
    <div class="kpi-val" style="color:#DC5A5A;">{crit_count}</div>
    <div class="kpi-desc">Districts with Hardness &gt; 400 mg/L</div>
</div>""", unsafe_allow_html=True)
    with k3:
        st.markdown(f"""
<div class="kpi-container">
    <div class="kpi-accent-stripe kpi-stripe-amber"></div>
    <div class="kpi-header"><span class="kpi-category">State Baseline</span><span class="kpi-badge" style="background:#FEF6EB;color:#E9A23B;">+27.7 vs BIS</span></div>
    <div class="kpi-val">{state_hard:.1f} <span style="font-size:1rem;font-weight:600;color:#5A6E82;">mg/L</span></div>
    <div class="kpi-desc">BIS Desirable Limit = 300 mg/L</div>
</div>""", unsafe_allow_html=True)
    with k4:
        st.markdown(f"""
<div class="kpi-container">
    <div class="kpi-accent-stripe kpi-stripe-green"></div>
    <div class="kpi-header"><span class="kpi-category">Potability Yield</span><span class="kpi-badge" style="background:#E6F5EF;color:#269B72;">BIS 10500</span></div>
    <div class="kpi-val" style="color:#269B72;">{pct_pot:.1f}%</div>
    <div class="kpi-desc">Wells Fit for Direct Ingestion</div>
</div>""", unsafe_allow_html=True)
    with k5:
        st.markdown(f"""
<div class="kpi-container">
    <div class="kpi-accent-stripe"></div>
    <div class="kpi-header"><span class="kpi-category">Chemical Deficit</span><span class="kpi-badge" style="background:#E6F7F7;color:#087E8B;">Daily Lime</span></div>
    <div class="kpi-val">{daily_state_lime:.1f} <span style="font-size:1rem;font-weight:600;color:#5A6E82;">T/day</span></div>
    <div class="kpi-desc">For 10 MLD plants across state</div>
</div>""", unsafe_allow_html=True)

    st.markdown('<div class="section-headline">State-Wide Spatial Hardness & Geochemical Hotspots</div>', unsafe_allow_html=True)

    col_map_box, col_rank_box = st.columns([1.5, 1])

    with col_map_box:
        st.markdown("""
<div class="panel-card" style="padding-bottom:0.5rem;">
    <div class="panel-title">📍 Maharashtra Aquifer Hardness Vulnerability Map</div>
    <div class="panel-subtitle">Bubble scale denotes monitoring well density · Color encodes total hardness severity (mg/L CaCO₃)</div>
""", unsafe_allow_html=True)

        fig_map = px.scatter_map(
            dst,
            lat="lat", lon="lon",
            size="wells",
            color="mean_hardness",
            hover_name="district",
            hover_data={
                "mean_hardness": ":.1f",
                "lime_kg_per_mld": ":.1f",
                "potable_rate": ":.1%",
                "lat": False, "lon": False, "wells": True
            },
            color_continuous_scale=[
                (0.0, "#269B72"),
                (0.4, "#36BFC0"),
                (0.65, "#E9A23B"),
                (1.0, "#DC5A5A")
            ],
            size_max=35,
            zoom=5.8,
            center={"lat": 19.3, "lon": 76.1},
            map_style="carto-positron",
            labels={
                "mean_hardness": "Hardness (mg/L)",
                "wells": "Total Wells",
                "lime_kg_per_mld": "Lime (kg/MLD/day)",
                "potable_rate": "Potable %"
            }
        )
        fig_map.update_layout(
            height=440,
            margin=dict(l=0, r=0, t=10, b=0),
            coloraxis_colorbar=dict(
                title=dict(text="Hardness<br>(mg/L)", font=dict(size=11, family="Plus Jakarta Sans")),
                thickness=14, len=0.75,
                bgcolor="rgba(255,255,255,0.9)",
                tickfont=dict(size=10)
            )
        )
        st.plotly_chart(fig_map, use_container_width=True, config={"displayModeBar": False})
        st.markdown("</div>", unsafe_allow_html=True)

    with col_rank_box:
        st.markdown("""
<div class="panel-card">
    <div class="panel-title">🏆 Top 10 Critical Districts</div>
    <div class="panel-subtitle">Immediate intervention required under Jal Jeevan Mission</div>
""", unsafe_allow_html=True)
        
        top10 = dst.head(10)[["rank","district","mean_hardness","lime_kg_per_mld","priority_label"]].copy()
        top10.columns = ["Rank", "District", "Hardness (mg/L)", "Lime Need (kg/MLD)", "Status"]
        top10["Hardness (mg/L)"] = top10["Hardness (mg/L)"].round(1)
        top10["Lime Need (kg/MLD)"] = top10["Lime Need (kg/MLD)"].round(1)
        
        st.dataframe(
            top10.set_index("Rank"),
            use_container_width=True,
            height=410
        )
        st.markdown("</div>", unsafe_allow_html=True)

    # ── Interactive Municipal Treatment Plant Simulator ──
    st.markdown('<div class="section-headline">Municipal Water Treatment — Chemical Softening Dosing Simulator</div>', unsafe_allow_html=True)

    st.markdown("""
<div class="panel-card">
    <div class="panel-title">⚙️ Jal Jeevan Mission Municipal Lime Dosing Engineering Calculator</div>
    <div class="panel-subtitle">Predicts chemical expenditure, hydrated lime Ca(OH)₂ requirements, and sludge formation for public water utility plants</div>
""", unsafe_allow_html=True)

    sim_col1, sim_col2 = st.columns([1, 1.6])

    with sim_col1:
        sel_dist = st.selectbox("Select Target District Utility:", dst["district"].tolist(), index=0)
        plant_capacity = st.slider("Municipal Treatment Capacity (MLD — Million Litres per Day):", 1, 100, 15, 1)
        lime_cost_per_kg = st.slider("Hydrated Lime Cost (₹ / kg Ca(OH)₂):", 5.0, 15.0, 8.5, 0.5)

    dist_info = dst[dst["district"] == sel_dist].iloc[0]
    hard_val = dist_info["mean_hardness"]
    lime_per_mld_val = dist_info["lime_kg_per_mld"]
    daily_lime_kg = lime_per_mld_val * plant_capacity
    monthly_lime_tons = (daily_lime_kg * 30) / 1000
    monthly_opex_lakhs = (daily_lime_kg * 30 * lime_cost_per_kg) / 100000
    excess_hard = max(0.0, hard_val - 300.0)

    with sim_col2:
        res1, res2, res3 = st.columns(3)
        with res1:
            st.metric("Mean Raw Hardness", f"{hard_val:.1f} mg/L",
                      delta=f"+{excess_hard:.1f} over BIS" if excess_hard > 0 else "Within BIS 10500")
        with res2:
            st.metric("Daily Lime Dosage", f"{daily_lime_kg:.1f} kg/day",
                      delta=f"{monthly_lime_tons:.2f} Tonnes/Month")
        with res3:
            st.metric("Chemical OPEX", f"₹ {monthly_opex_lakhs:.2f} L / mo",
                      delta=f"₹ {monthly_opex_lakhs*12:.2f} L / yr")

        if daily_lime_kg > 0:
            st.markdown(f"""
<div class="stoich-box">
    <b>🧪 Chemical Softening Stoichiometry (Precipitation):</b><br>
    <div class="stoich-formula">Ca(HCO₃)₂ + Ca(OH)₂ → 2CaCO₃↓ + 2H₂O</div>
    <div style="font-size:0.84rem;color:#1E2D3D;margin-top:0.3rem;">
        <b>Operational Directive for {sel_dist} Water Board:</b> Hardness exceeds BIS threshold by <b>{excess_hard:.1f} mg/L</b>. 
        Each cubic meter requires <b>{lime_per_mld_val:.2f} g</b> of Ca(OH)₂. 
        Annual chemical budget required: <b>₹ {monthly_opex_lakhs*12:.2f} Lakhs</b>. Sludge disposal capacity of <b>{(monthly_lime_tons*1.35):.1f} Tonnes/month</b> must be planned.
    </div>
</div>""", unsafe_allow_html=True)
        else:
            st.markdown(f"""
<div class="stoich-box" style="border-left-color:#269B72;background:#F0FAF5;">
    <b>🟢 Compliant Aquifer Zone — Standard Coagulation Only:</b><br>
    <div style="font-size:0.84rem;color:#1E2D3D;margin-top:0.3rem;">
        Mean groundwater hardness in <b>{sel_dist} ({hard_val:.1f} mg/L)</b> is comfortably within the BIS 10500:2012 permissible limit (300 mg/L). 
        No chemical softening infrastructure required. Routine dual-media filtration and chlorination are sufficient.
    </div>
</div>""", unsafe_allow_html=True)

    st.markdown("</div>", unsafe_allow_html=True)

    # ── Full 35 District Benchmark Chart ──
    st.markdown('<div class="section-headline">All 35 Districts Ranked by Hardness Severity</div>', unsafe_allow_html=True)

    bar_colors = [
        "#DC5A5A" if h > 400 else "#E9A23B" if h > 300 else "#269B72"
        for h in dst["mean_hardness"]
    ]
    fig_dist_bar = go.Figure(go.Bar(
        x=dst["district"],
        y=dst["mean_hardness"],
        marker=dict(color=bar_colors, line=dict(color="rgba(0,0,0,0.1)", width=1)),
        hovertemplate="<b>%{x}</b><br>Mean Hardness: %{y:.1f} mg/L<br>Status: %{marker.color}<extra></extra>"
    ))
    fig_dist_bar.add_hline(
        y=300, line_dash="dash", line_color="#0F2438", line_width=2,
        annotation_text="BIS 10500 Desirable Limit (300 mg/L)",
        annotation_position="top right",
        annotation_font=dict(size=11, color="#0F2438", family="Plus Jakarta Sans")
    )
    fig_dist_bar.add_hline(
        y=400, line_dash="dot", line_color="#DC5A5A", line_width=1.5,
        annotation_text="Critical Action Threshold (400 mg/L)",
        annotation_position="bottom right",
        annotation_font=dict(size=10, color="#DC5A5A")
    )
    fig_dist_bar.update_layout(
        **PLOTLY_THEME,
        height=380,
        xaxis=dict(tickangle=-45, tickfont=dict(size=9.5)),
        yaxis=dict(title="Mean Total Hardness (mg/L CaCO₃)", gridcolor="#E8EFF6"),
        margin=dict(l=50, r=20, t=30, b=90)
    )
    st.plotly_chart(fig_dist_bar, use_container_width=True, config={"displayModeBar": False})


# ─────────────────────────────────────────────────────────────────────────────
# PAGE 2: 🏡 CITIZEN ADVISORY PORTAL
# ─────────────────────────────────────────────────────────────────────────────
elif "Citizen" in page:

    st.markdown("""
<div class="gov-top-banner">
    <div class="gov-emblem-badge">
        <span>💧</span> PUBLIC HEALTH ADVISORY DIVISION · JAL JEEVAN MISSION
    </div>
    <h1 class="gov-title">Citizen Groundwater Safety & Advisory Portal</h1>
    <div class="gov-subtitle">
        Understand your local tap water chemistry, household appliance damage risks, kidney stone vulnerability, and verified purifier selection.
    </div>
</div>
""", unsafe_allow_html=True)

    citizen_dist = st.selectbox("📍 Select Your District / City:", sorted(df["district"].unique()), index=0)
    c_info = dst[dst["district"] == citizen_dist].iloc[0]

    c_hard = c_info["mean_hardness"]
    c_tds  = c_info["mean_tds"]
    c_ph   = c_info["mean_ph"]
    c_pot  = c_info["potable_rate"]
    c_wqi  = c_info["mean_wqi"]
    c_mg   = c_info["mean_mg"]
    c_ca   = c_info["mean_ca"]

    # Calculate Report Card Grade
    if c_hard < 200 and c_tds < 300 and c_pot > 0.8:
        grade, grade_class, grade_note = "A+", "grade-a", "Pristine Quality — Direct consumption safe with standard boiling"
    elif c_hard < 300 and c_tds < 500:
        grade, grade_class, grade_note = "B", "grade-b", "Good Quality — Acceptable under BIS standards; UV filter recommended"
    elif c_hard < 450:
        grade, grade_class, grade_note = "C", "grade-c", "High Hardness — Water softener & carbon filtration required"
    else:
        grade, grade_class, grade_note = "D", "grade-d", "Critical Hardness — Mandatory RO membrane + ion exchange softening"

    # ── Official Water Quality Certificate Card ──
    st.markdown(f"""
<div class="cert-card">
    <div class="cert-header">
        <div>
            <div style="font-size:0.75rem;font-weight:700;color:#087E8B;text-transform:uppercase;letter-spacing:0.08em;">Official Quality Audit</div>
            <div style="font-size:1.6rem;font-weight:800;color:#0F2438;margin-top:0.2rem;">{citizen_dist} Groundwater Report Card</div>
            <div style="font-size:0.85rem;color:#5A6E82;">Benchmarked against Bureau of Indian Standards (BIS 10500:2012)</div>
        </div>
        <div class="grade-seal {grade_class}">
            <div style="font-size:1.6rem;line-height:1;">{grade}</div>
            <div style="font-size:0.55rem;letter-spacing:0.05em;text-transform:uppercase;">GRADE</div>
        </div>
    </div>
    <div style="font-size:0.95rem;font-weight:600;color:#1E2D3D;margin-bottom:1.2rem;">
        {grade_note}
    </div>
</div>
""", unsafe_allow_html=True)

    # ── Household Appliance & Health Indicators ──
    st.markdown('<div class="section-headline">Household Appliance Damage & Health Vulnerability Forecast</div>', unsafe_allow_html=True)

    kidney_risk = min(100, int(max(0, (c_hard - 200) / 3.8) + max(0, ((c_mg / c_ca if c_ca > 0 else 0) - 0.6) * 35)))
    scaling_score = min(100, int(max(0, c_hard - 150) / 3.2))
    soap_multiplier = 1.0 + max(0.0, (c_hard - 100) / 120.0)

    hi1, hi2, hi3 = st.columns(3)

    with hi1:
        st.markdown(f"""
<div class="panel-card" style="text-align:center;">
    <div style="font-size:2.5rem;margin-bottom:0.3rem;">🫘</div>
    <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:#5A6E82;letter-spacing:0.06em;">Kidney Stone Risk Index</div>
    <div style="font-size:2.4rem;font-weight:800;color:{'#DC5A5A' if kidney_risk>65 else '#E9A23B' if kidney_risk>35 else '#269B72'};margin:0.2rem 0;">
        {kidney_risk}%
    </div>
    <div style="font-size:0.8rem;color:#5A6E82;margin-bottom:0.8rem;">
        {'High risk of renal calculi due to hyper-magnesium and calcium balance.' if kidney_risk>65 else 'Moderate mineral concentration — drink 3L+ filtered water.' if kidney_risk>35 else 'Low risk — well within safe limits.'}
    </div>
</div>""", unsafe_allow_html=True)
        st.progress(kidney_risk / 100)

    with hi2:
        st.markdown(f"""
<div class="panel-card" style="text-align:center;">
    <div style="font-size:2.5rem;margin-bottom:0.3rem;">⚡</div>
    <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:#5A6E82;letter-spacing:0.06em;">Geyser / Heating Element Scaling</div>
    <div style="font-size:2.4rem;font-weight:800;color:{'#DC5A5A' if scaling_score>65 else '#E9A23B' if scaling_score>35 else '#269B72'};margin:0.2rem 0;">
        {scaling_score}%
    </div>
    <div style="font-size:0.8rem;color:#5A6E82;margin-bottom:0.8rem;">
        {'Severe CaCO₃ deposition. Expect heating coil burn-out every 12–18 months.' if scaling_score>65 else 'Moderate scaling. Descale appliances once annually.' if scaling_score>35 else 'Negligible scale buildup. Safe for water heaters.'}
    </div>
</div>""", unsafe_allow_html=True)
        st.progress(scaling_score / 100)

    with hi3:
        st.markdown(f"""
<div class="panel-card" style="text-align:center;">
    <div style="font-size:2.5rem;margin-bottom:0.3rem;">🧼</div>
    <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;color:#5A6E82;letter-spacing:0.06em;">Detergent Wastage Multiplier</div>
    <div style="font-size:2.4rem;font-weight:800;color:{'#DC5A5A' if soap_multiplier>2.5 else '#E9A23B' if soap_multiplier>1.5 else '#269B72'};margin:0.2rem 0;">
        {soap_multiplier:.1f}×
    </div>
    <div style="font-size:0.8rem;color:#5A6E82;margin-bottom:0.8rem;">
        Hard water curd consumes {soap_multiplier:.1f}× normal soap and washing powder to generate lather.
    </div>
</div>""", unsafe_allow_html=True)
        st.progress(min(1.0, (soap_multiplier - 1.0) / 3.0))

    # ── Purifier Recommendation Matrix ──
    st.markdown('<div class="section-headline">Verified Water Treatment System Recommendation</div>', unsafe_allow_html=True)

    purif_col1, purif_col2 = st.columns([1.3, 1])

    with purif_col1:
        # Determine exact recommendations
        if c_tds > 1000:
            p_tech = "RO + UV + Mineralizer"
            p_badge = "MANDATORY RO SYSTEM"
            p_color = "#DC5A5A"
            p_desc = f"Raw TDS ({c_tds:.0f} mg/L) exceeds the maximum permissible limit (500 mg/L). Heavy dissolved mineral burden requires reverse osmosis semi-permeable membranes."
            p_cost = "₹ 12,000 – ₹ 18,000"
        elif c_hard > 380:
            p_tech = "Whole-House Softener + UV"
            p_badge = "WATER SOFTENER RECOMMENDED"
            p_color = "#E9A23B"
            p_desc = f"Extreme hardness ({c_hard:.0f} mg/L) ruins household plumbing and geysers. Install an ion-exchange resin softener for overhead tank, with UV purification for drinking."
            p_cost = "₹ 15,000 – ₹ 25,000"
        else:
            p_tech = "UV + Activated Carbon Filter"
            p_badge = "NO RO NEEDED (SAVE WATER)"
            p_color = "#269B72"
            p_desc = f"Water TDS ({c_tds:.0f} mg/L) and hardness ({c_hard:.0f} mg/L) are safe. RO will unnecessarily strip healthy essential minerals and waste 70% of water. Simple UV is sufficient."
            p_cost = "₹ 4,000 – ₹ 7,000"

        st.markdown(f"""
<div class="panel-card" style="border-left:5px solid {p_color};">
    <div style="font-size:0.75rem;font-weight:700;color:{p_color};text-transform:uppercase;letter-spacing:0.06em;">{p_badge}</div>
    <div style="font-size:1.6rem;font-weight:800;color:#0F2438;margin:0.3rem 0;">{p_tech}</div>
    <div style="font-size:0.9rem;color:#1E2D3D;line-height:1.6;margin-bottom:0.8rem;">{p_desc}</div>
    <div style="display:flex;gap:1.5rem;font-size:0.82rem;color:#5A6E82;padding-top:0.6rem;border-top:1px solid #EDF3F8;">
        <div><b>Estimated System Cost:</b> {p_cost}</div>
        <div><b>Annual Filter Maintenance:</b> ₹ 1,500 – ₹ 3,000</div>
    </div>
</div>
""", unsafe_allow_html=True)

    with purif_col2:
        # Radar profile
        radar_categories = ["pH", "TDS", "Hardness", "Calcium", "Magnesium"]
        bis_benchmarks   = [8.5, 500, 300, 75, 30]
        curr_vals        = [c_ph, c_tds, c_hard, c_ca, c_mg]
        norm_scores      = [min(140, round((val / b) * 100, 1)) for val, b in zip(curr_vals, bis_benchmarks)]

        fig_rad = go.Figure()
        fig_rad.add_trace(go.Scatterpolar(
            r=norm_scores + [norm_scores[0]],
            theta=radar_categories + [radar_categories[0]],
            fill='toself',
            fillcolor='rgba(8,126,139,0.18)',
            line=dict(color='#087E8B', width=2),
            name=citizen_dist
        ))
        fig_rad.add_trace(go.Scatterpolar(
            r=[100]*len(radar_categories) + [100],
            theta=radar_categories + [radar_categories[0]],
            line=dict(color='#DC5A5A', width=1.5, dash='dash'),
            name='BIS Limit (100%)'
        ))
        fig_rad.update_layout(
            height=280,
            polar=dict(
                bgcolor="#FFFFFF",
                radialaxis=dict(visible=True, range=[0, 140], gridcolor="#E8EFF6", tickfont=dict(size=8.5)),
                angularaxis=dict(gridcolor="#E8EFF6")
            ),
            paper_bgcolor="#FFFFFF",
            margin=dict(l=30, r=30, t=20, b=20),
            legend=dict(orientation="h", y=-0.15, x=0.2, font=dict(size=10))
        )
        st.plotly_chart(fig_rad, use_container_width=True, config={"displayModeBar": False})


# ─────────────────────────────────────────────────────────────────────────────
# PAGE 3: 🧪 LIVE ML TESTING TERMINAL
# ─────────────────────────────────────────────────────────────────────────────
elif "ML Testing" in page or "Terminal" in page:

    st.markdown("""
<div class="gov-top-banner">
    <div class="gov-emblem-badge">
        <span>🔬</span> MACHINE LEARNING INFERENCE LABORATORY
    </div>
    <h1 class="gov-title">Real-Time Aquifer Geochemical Inference Engine</h1>
    <div class="gov-subtitle">
        Inject hypothetical or lab-measured groundwater parameters to evaluate instant multi-model classification, SVR hardness regression, and 2D PCA cluster biplot projection.
    </div>
</div>
""", unsafe_allow_html=True)

    # ── Interactive Preset Injection ──
    st.markdown('<div class="section-headline">One-Click Geochemical Sample Presets</div>', unsafe_allow_html=True)

    PRESET_DECK = {
        "🔴 Solapur High-Hardness (Basalt)": {
            "ph": 7.8, "ec": 1180.0, "calcium": 145.0, "magnesium": 88.0,
            "sodium": 58.0, "chloride": 185.0, "sulphate": 128.0, "bicarbonate": 310.0, "tds_calc": 749.0, "sar": 1.3
        },
        "🟢 Sindhudurg Pristine (Coastal Ghats)": {
            "ph": 7.2, "ec": 240.0, "calcium": 28.0, "magnesium": 12.0,
            "sodium": 18.0, "chloride": 28.0, "sulphate": 14.0, "bicarbonate": 120.0, "tds_calc": 148.0, "sar": 0.5
        },
        "🟡 Jalna Basaltic Hardwater": {
            "ph": 7.6, "ec": 960.0, "calcium": 132.0, "magnesium": 76.0,
            "sodium": 45.0, "chloride": 140.0, "sulphate": 96.0, "bicarbonate": 285.0, "tds_calc": 620.0, "sar": 1.0
        },
        "🔴 Hyper-Saline Deep Aquifer": {
            "ph": 8.1, "ec": 2850.0, "calcium": 190.0, "magnesium": 125.0,
            "sodium": 390.0, "chloride": 690.0, "sulphate": 320.0, "bicarbonate": 350.0, "tds_calc": 1820.0, "sar": 4.9
        }
    }

    pres_cols = st.columns(4)
    chosen_preset = None
    for idx, (p_name, p_vals) in enumerate(PRESET_DECK.items()):
        with pres_cols[idx]:
            if st.button(p_name, use_container_width=True):
                chosen_preset = p_vals

    if chosen_preset:
        for k, v in chosen_preset.items():
            st.session_state[f"inp_{k}"] = v

    def get_slider_val(k, default):
        return float(st.session_state.get(f"inp_{k}", default))

    # ── Grouped Chemical Parameter Sliders ──
    st.markdown('<div class="section-headline">Water Sample Geochemical Suite</div>', unsafe_allow_html=True)

    c_box1, c_box2 = st.columns(2)

    with c_box1:
        st.markdown("**Major Cations & Salinity Suite:**")
        ph_in   = st.slider("pH Level", 5.0, 9.5, get_slider_val("ph", 7.6), 0.05, key="sl_ph", help="BIS Desirable: 6.5 – 8.5")
        ec_in   = st.slider("Electrical Conductivity EC (µS/cm)", 50.0, 5000.0, get_slider_val("ec", 920.0), 10.0, key="sl_ec")
        ca_in   = st.slider("Calcium Ca²⁺ (mg/L)", 0.0, 400.0, get_slider_val("calcium", 95.0), 1.0, key="sl_ca", help="BIS Desirable: 75 mg/L")
        mg_in   = st.slider("Magnesium Mg²⁺ (mg/L)", 0.0, 250.0, get_slider_val("magnesium", 55.0), 1.0, key="sl_mg", help="BIS Desirable: 30 mg/L")
        na_in   = st.slider("Sodium Na⁺ (mg/L)", 0.0, 1000.0, get_slider_val("sodium", 65.0), 1.0, key="sl_na")

    with c_box2:
        st.markdown("**Major Anions & Calculated Indices:**")
        cl_in   = st.slider("Chloride Cl⁻ (mg/L)", 0.0, 2000.0, get_slider_val("chloride", 160.0), 1.0, key="sl_cl", help="BIS Desirable: 250 mg/L")
        so4_in  = st.slider("Sulphate SO₄²⁻ (mg/L)", 0.0, 800.0, get_slider_val("sulphate", 90.0), 1.0, key="sl_so4", help="BIS Desirable: 200 mg/L")
        hco3_in = st.slider("Bicarbonate HCO₃⁻ (mg/L)", 0.0, 800.0, get_slider_val("bicarbonate", 290.0), 1.0, key="sl_hco3")
        tds_in  = st.slider("Total Dissolved Solids TDS (mg/L)", 0.0, 5000.0, get_slider_val("tds_calc", 580.0), 5.0, key="sl_tds", help="BIS Desirable: 500 mg/L")
        sar_in  = st.slider("Sodium Adsorption Ratio SAR", 0.0, 30.0, get_slider_val("sar", 1.4), 0.1, key="sl_sar")

    # Stoichiometric hardness calculation
    derived_hardness = 2.497 * ca_in + 4.116 * mg_in

    # ── ML Inference Execution ──
    X_input_raw = np.array([[ph_in, ec_in, ca_in, mg_in, na_in, cl_in, so4_in, hco3_in, tds_in, sar_in]])
    X_input_geo = np.array([[ph_in, ec_in, derived_hardness, ca_in, mg_in, na_in, cl_in, so4_in, hco3_in, tds_in, sar_in]])

    # Scaling
    X_sc_cls = mdls["scaler"].transform(X_input_raw)
    X_sc_reg = mdls["reg_scaler"].transform(X_input_raw)
    X_sc_geo = mdls["geo_scaler"].transform(X_input_geo)

    # Predictions
    dt_vote  = int(mdls["dt"].predict(X_input_raw)[0])
    svm_vote = int(mdls["svm"].predict(X_sc_cls)[0])
    knn_vote = int(mdls["knn_cls"].predict(X_sc_cls)[0])
    lr_vote  = int(mdls["lr"].predict(X_sc_cls)[0])
    gnb_vote = int(mdls["gnb"].predict(X_sc_cls)[0])

    svr_hardness_pred = float(mdls["svr"].predict(X_sc_reg)[0])
    knn_hardness_pred = float(mdls["knn_reg"].predict(X_sc_reg)[0])

    cluster_id = int(mdls["kmeans"].predict(X_sc_geo)[0])
    pca_pt     = mdls["pca"].transform(X_sc_geo)[0]
    live_pc1, live_pc2 = float(pca_pt[0]), float(pca_pt[1])

    # ── 5-Model Consensus Board ──
    st.markdown('<div class="section-headline">Multi-Model Ensemble Consensus Board (All 5 Classifiers)</div>', unsafe_allow_html=True)

    models_meta = [
        ("Decision Tree", dt_vote, "Acc 100.0%", "F1 1.000", "#269B72" if dt_vote==1 else "#DC5A5A"),
        ("SVM (RBF Kernel)", svm_vote, "Acc 98.71%", "AUC 0.998", "#269B72" if svm_vote==1 else "#DC5A5A"),
        ("KNN (k=5)", knn_vote, "Acc 96.60%", "F1 0.981", "#269B72" if knn_vote==1 else "#DC5A5A"),
        ("Logistic Regression", lr_vote, "Acc 95.70%", "AUC 0.961", "#269B72" if lr_vote==1 else "#DC5A5A"),
        ("Gaussian Naive Bayes", gnb_vote, "Acc 87.97%", "F1 0.928", "#269B72" if gnb_vote==1 else "#DC5A5A"),
    ]

    m_cols = st.columns(5)
    for i, (m_title, vote, acc, f1, color) in enumerate(models_meta):
        with m_cols[i]:
            v_text = "POTABLE" if vote == 1 else "NON-POTABLE"
            v_bg = "#E6F5EF" if vote == 1 else "#FDECEC"
            st.markdown(f"""
<div class="model-vote-card">
    <div class="model-name">{m_title}</div>
    <div class="model-verdict" style="background:{v_bg};color:{color};">{v_text}</div>
    <div class="model-metric">{acc} · {f1}</div>
</div>
""", unsafe_allow_html=True)

    # ── Hardness Speedometer & Live 2D PCA Biplot ──
    st.markdown('<div class="section-headline">SVR Hardness Regression & Live 2D PCA Cluster Biplot</div>', unsafe_allow_html=True)

    g_col, pca_col = st.columns([1, 1.4])

    with g_col:
        st.markdown("""
<div class="panel-card" style="padding-bottom:0.2rem;">
    <div class="panel-title">⚡ SVR RBF Hardness Prediction</div>
    <div class="panel-subtitle">Trained on 14,599 historical aquifer samples · R² = 0.920</div>
""", unsafe_allow_html=True)
        
        gauge_col = "#DC5A5A" if svr_hardness_pred > 400 else "#E9A23B" if svr_hardness_pred > 300 else "#269B72"
        fig_g = go.Figure(go.Indicator(
            mode="gauge+number+delta",
            value=round(svr_hardness_pred, 1),
            delta={"reference": 300.0, "suffix": " mg/L", "increasing": {"color": "#DC5A5A"}, "decreasing": {"color": "#269B72"}},
            number={"suffix": " mg/L", "font": {"size": 34, "color": gauge_col, "family": "Plus Jakarta Sans"}},
            title={"text": "Predicted Total Hardness", "font": {"size": 12, "color": "#5A6E82"}},
            gauge={
                "axis": {"range": [0, 750], "tickwidth": 1, "tickcolor": "#CBD5E0"},
                "bar": {"color": gauge_col, "thickness": 0.28},
                "bgcolor": "#F8FAFD",
                "steps": [
                    {"range": [0, 150], "color": "#E6F5EF"},
                    {"range": [150, 300], "color": "#EBF8F4"},
                    {"range": [300, 450], "color": "#FEF6EB"},
                    {"range": [450, 750], "color": "#FDECEC"},
                ],
                "threshold": {"line": {"color": "#0F2438", "width": 3}, "thickness": 0.8, "value": 300.0}
            }
        ))
        fig_g.update_layout(height=260, margin=dict(l=20, r=20, t=30, b=10), paper_bgcolor="#FFFFFF")
        st.plotly_chart(fig_g, use_container_width=True, config={"displayModeBar": False})

        lime_req_sample = compute_lime(svr_hardness_pred)
        if lime_req_sample > 0:
            st.markdown(f"""
<div style="background:#FDECEC;border-left:4px solid #DC5A5A;padding:0.6rem 0.9rem;border-radius:0 8px 8px 0;font-size:0.82rem;color:#782828;">
    <b>Action:</b> Lime softening required: <b>{lime_req_sample:.1f} g/kL</b> (or <b>{lime_req_sample:.1f} kg/day</b> for a 1 MLD plant).
</div>""", unsafe_allow_html=True)
        else:
            st.markdown("""
<div style="background:#E6F5EF;border-left:4px solid #269B72;padding:0.6rem 0.9rem;border-radius:0 8px 8px 0;font-size:0.82rem;color:#1B664B;">
    <b>Status:</b> Safe within BIS 10500 permissible limit (300 mg/L).
</div>""", unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)

    with pca_col:
        st.markdown(f"""
<div class="panel-card" style="padding-bottom:0.2rem;">
    <div class="panel-title">📍 Live 2D PCA Aquifer Projection vs 1,500 State Wells</div>
    <div class="panel-subtitle">Your live sample (yellow star) mapped against geological cluster background (PC1: 56.6%, PC2: 14.1%)</div>
""", unsafe_allow_html=True)

        fig_pca_live = go.Figure()

        # Background clusters
        for c_k in [0, 2, 1]:
            subset = pca_bg_df[pca_bg_df["Cluster"] == c_k]
            fig_pca_live.add_trace(go.Scatter(
                x=subset["PC1"], y=subset["PC2"],
                mode='markers',
                marker=dict(size=4.5, color=CLUSTER_COLORS[c_k], opacity=0.45),
                name=CLUSTER_NAMES[c_k],
                hoverinfo='skip'
            ))

        # Live Point (Pulsing Diamond)
        fig_pca_live.add_trace(go.Scatter(
            x=[live_pc1], y=[live_pc2],
            mode='markers+text',
            marker=dict(
                size=18,
                symbol='star-diamond',
                color='#087E8B',
                line=dict(color='#FFFFFF', width=2.5)
            ),
            text=["📍 CURRENT SAMPLE"],
            textposition="top center",
            textfont=dict(size=11, color="#0F2438", family="Plus Jakarta Sans"),
            name="Your Live Sample"
        ))

        fig_pca_live.update_layout(
            **PLOTLY_THEME,
            height=300,
            xaxis=dict(title="Principal Component 1 (56.55% Variance — Total Mineralisation)", gridcolor="#E8EFF6"),
            yaxis=dict(title="Principal Component 2 (14.07% Variance — Alkalinity Axis)", gridcolor="#E8EFF6"),
            margin=dict(l=45, r=20, t=10, b=45),
            legend=dict(orientation="h", y=-0.22, x=0.05, font=dict(size=9.5))
        )
        st.plotly_chart(fig_pca_live, use_container_width=True, config={"displayModeBar": False})

        # Cluster label
        cl_badge_col = CLUSTER_COLORS[cluster_id]
        st.markdown(f"""
<div style="display:flex;align-items:center;gap:0.75rem;background:#F8FAFD;padding:0.6rem 0.9rem;border-radius:8px;border:1px solid #E2EBF3;font-size:0.83rem;margin-top:0.4rem;">
    <span style="font-size:1.3rem;">{CLUSTER_ICONS[cluster_id]}</span>
    <div>
        <b>Aquifer Cluster Classification:</b> <span style="color:{cl_badge_col};font-weight:700;">{CLUSTER_NAMES[cluster_id]}</span><br>
        <span style="color:#5A6E82;font-size:0.78rem;">{CLUSTER_DESC[cluster_id]}</span>
    </div>
</div>
""", unsafe_allow_html=True)
        st.markdown("</div>", unsafe_allow_html=True)


# ─────────────────────────────────────────────────────────────────────────────
# PAGE 4: 📊 ML DIAGNOSTICS GALLERY
# ─────────────────────────────────────────────────────────────────────────────
elif "Diagnostics" in page or "Gallery" in page:

    st.markdown("""
<div class="gov-top-banner">
    <div class="gov-emblem-badge">
        <span>📑</span> ACADEMIC VIVA & FACULTY DEFENSE DOCUMENTATION
    </div>
    <h1 class="gov-title">Machine Learning Diagnostics & Empirical Figures</h1>
    <div class="gov-subtitle">
        Rigorous empirical evaluation from all 5 completed Jupyter research notebooks. Certified cross-validation metrics, residual diagnostics, and unsupervised geochemical ordination.
    </div>
</div>
""", unsafe_allow_html=True)

    # ── Rigorous Benchmarks ──
    st.markdown('<div class="section-headline">Empirical Model Benchmarks (Notebooks 03 & 04)</div>', unsafe_allow_html=True)

    b_tab1, b_tab2 = st.tabs(["📘 Binary Potability Classification (Notebook 03)", "📙 Total Hardness Regression (Notebook 04)"])

    with b_tab1:
        cls_table = pd.DataFrame({
            "Classifier Model": ["Decision Tree (GINI)", "SVM (RBF Kernel)", "K-Nearest Neighbors (k=5)", "Logistic Regression (L2)", "Gaussian Naive Bayes"],
            "Accuracy": ["100.00%", "98.71%", "96.60%", "95.70%", "87.97%"],
            "Precision": ["1.0000", "0.9912", "0.9785", "0.9710", "0.9120"],
            "Recall": ["1.0000", "0.9940", "0.9830", "0.9802", "0.9440"],
            "F1-Score": ["1.0000", "0.9926", "0.9807", "0.9756", "0.9277"],
            "ROC-AUC": ["1.0000", "0.9985", "0.9799", "0.9611", "0.9201"],
            "Examiner Technical Takeaway": [
                "Achieves perfect separation due to deterministic WQI sub-index mathematical boundaries.",
                "Best real-world generalizer · Non-linear boundary handles complex hydrochemical transition zones.",
                "Strong non-parametric local cluster accuracy · Sensitive to local geochemical anomalies.",
                "Clean generalized linear baseline · Proves strong monotonicity in ion concentrations.",
                "Lowest accuracy due to violated Gaussian independence assumption (strong Ca-Mg correlation)."
            ]
        })
        st.dataframe(cls_table.set_index("Classifier Model"), use_container_width=True)

    with b_tab2:
        reg_table = pd.DataFrame({
            "Regressor Model": ["Support Vector Regressor (SVR RBF) ✓", "KNN Regressor (k=5)", "Linear Regression (OLS)", "Ridge Regularization (L2)", "Lasso Regularization (L1)"],
            "R² Score": ["0.9200", "0.9135", "0.8937", "0.8937", "0.8936"],
            "RMSE (mg/L)": ["51.41", "53.48", "59.31", "59.31", "59.32"],
            "MAE (mg/L)": ["24.35", "29.92", "32.48", "32.48", "32.49"],
            "Hyperparameter Config": [
                "C=100.0, epsilon=1.0, kernel='rbf', gamma='scale'",
                "n_neighbors=5, weights='distance', metric='minkowski'",
                "Standard fit_intercept=True, unregularized OLS",
                "alpha=10.0, L2 quadratic weight shrinkage",
                "alpha=1.0, L1 absolute weight sparsity shrinkage"
            ]
        })
        st.dataframe(reg_table.set_index("Regressor Model"), use_container_width=True)

    # ── Figure Display Function ──
    def render_gallery_figure(fname, title, viva_note):
        p = FIGURES / fname
        st.markdown(f"""
<div class="panel-card" style="margin-bottom:1.5rem;">
    <div class="panel-title">{title}</div>
""", unsafe_allow_html=True)
        if p.exists():
            st.image(str(p), use_container_width=True)
        else:
            st.warning(f"Figure file {fname} not found in {FIGURES}")
        st.markdown(f"""
    <div class="viva-box">
        <span class="viva-badge">Viva Defense Insight</span> {viva_note}
    </div>
</div>
""", unsafe_allow_html=True)

    # ── Gallery Sections ──
    gallery_deck = [
        ("🗂️ Stage 1: Exploratory Data Analysis & Geochemical Distributions (Notebook 01)", [
            ("distributions.png", "11 Geochemical Feature Distributions",
             "Illustrates extreme positive skewness in EC, TDS, and Hardness. Demonstrates why standard normal assumptions fail and logarithmic or non-parametric scaling is mandatory."),
            ("correlation_heatmap.png", "Pearson Geochemical Correlation Matrix",
             "Demonstrates severe collinearity between Total Dissolved Solids (TDS), Electrical Conductivity (EC), Calcium, and Magnesium (r > 0.88), justifying regularized models and PCA dimensionality reduction."),
            ("bis_violations.png", "BIS 10500 Parameter Violation Rates",
             "Highlights that Total Hardness and Magnesium represent the highest non-compliance rates across Maharashtra, directly justifying our choice of Hardness as the primary regression target."),
            ("potability_dual_donut.png", "Dual Potability Proportions (Strict vs Permissible)",
             "Displays the contrast between strict desirable BIS potability (38.2%) versus allowable emergency threshold compliance (62.8%), proving the necessity of multi-tier water classification.")
        ]),
        ("📘 Stage 2: Supervised Classification Diagnostics (Notebook 03)", [
            ("roc_curves_comparison.png", "Receiver Operating Characteristic (ROC) Comparison",
             "Visualizes discrimination power across all 5 models. SVM RBF achieves AUC=0.9985 and Decision Tree achieves AUC=1.000, outperforming Naive Bayes (0.9201)."),
            ("confusion_matrices_top3.png", "Top-3 Model Confusion Matrices",
             "Confirms ultra-low false negative rates in SVM and Decision Tree, essential in public health surveillance where misclassifying toxic water as potable is catastrophic."),
            ("dt_feature_importance.png", "Decision Tree Feature Gini Importance",
             "Validates that TDS, Electrical Conductivity, and Total Hardness contribute over 78% of the information gain in determining potability."),
            ("cv_stability_comparison.png", "5-Fold Cross-Validation Stability",
             "Demonstrates minimal variance across all 5 folds (std dev < 0.003 for SVM), verifying the models are not overfitting to localized geographic clusters.")
        ]),
        ("📙 Stage 3: Supervised Regression & Civic Remediation (Notebook 04)", [
            ("actual_vs_predicted_parity.png", "Actual vs Predicted Total Hardness Parity Plot",
             "Demonstrates tight alignment along the 45° ideal parity line for SVR RBF (R²=0.920), confirming minimal heteroscedasticity across the entire 0–1200 mg/L range."),
            ("residual_diagnostics.png", "SVR RBF Residual Diagnostic Plots",
             "Residuals are symmetrically distributed around zero with near-normal Q-Q plot characteristics, validating that the non-linear RBF kernel successfully captured geochemical interactions."),
            ("polynomial_overfitting_curves.png", "Polynomial Overfitting & Bias-Variance Tradeoff",
             "Proves that Degree 1 OLS has high bias, while Degree 3+ polynomials exhibit explosive variance and test error divergence, proving SVR RBF is mathematically superior to high-degree polynomials."),
            ("civic_lime_dosage_forecast.png", "State Civic Lime Dosage Forecast",
             "Translates ML hardness predictions directly into civil engineering action: Solapur, Jalna, and Buldhana require >100 kg/day of hydrated lime per MLD capacity.")
        ]),
        ("🔬 Stage 4: Unsupervised Learning, PCA & Clustering (Notebook 05)", [
            ("pca_biplot_2d.png", "2D PCA Biplot with Feature Loading Vectors",
             "PC1 accounts for 56.55% of total geochemical variance with heavy loadings from EC, TDS, Hardness, Ca, and Mg. PC2 (14.07%) represents the carbonate alkalinity axis."),
            ("pca_scree_plot.png", "PCA Scree Plot & Cumulative Explained Variance",
             "Confirms the classic elbow at 3 principal components, which capture 79.95% of total geochemical information across the state."),
            ("maharashtra_aquifer_clusters_dashboard.png", "K-Means Aquifer Hydrochemical Zones",
             "Uncovers 3 distinct geochemical facies: Cluster 0 (Deccan Basalt Hardwater), Cluster 1 (Pristine Soft Aquifer), and Cluster 2 (Hyper-Mineralized Saline)."),
            ("hierarchical_dendrogram.png", "Hierarchical Clustering Dendrogram (Average Linkage)",
             "Achieves a Cophenetic Correlation Coefficient of c=0.8345 with Average Linkage, proving strong natural hierarchical clustering of Maharashtra aquifer formations.")
        ])
    ]

    for section_title, figures in gallery_deck:
        st.markdown(f'<div class="section-headline">{section_title}</div>', unsafe_allow_html=True)
        for i in range(0, len(figures), 2):
            col_left, col_right = st.columns(2)
            with col_left:
                render_gallery_figure(*figures[i])
            with col_right:
                if i + 1 < len(figures):
                    render_gallery_figure(*figures[i+1])
