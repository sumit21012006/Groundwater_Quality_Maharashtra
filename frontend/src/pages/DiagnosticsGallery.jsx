import { useState } from "react";
import { Download, FileWarning, Image as ImageIcon, ShieldAlert } from "lucide-react";
import { figureUrl } from "../lib/api.js";

const FIGURES = [
  {
    file: "confusion_matrix_dt.png",
    caption: "Decision Tree Confusion Matrix",
    insight:
      "Achieves 100% training accuracy due to deterministic WQI sub-index boundaries",
  },
  {
    file: "confusion_matrix_svm.png",
    caption: "SVM RBF Confusion Matrix",
    insight: "98.71% test accuracy, strongest generalisation among kernel methods",
  },
  {
    file: "roc_curve_comparison.png",
    caption: "ROC Curves — All 5 Classifiers",
    insight: "AUC comparison across Decision Tree, SVM, KNN, LR, Naive Bayes",
  },
  {
    file: "model_accuracy_comparison.png",
    caption: "Classification Accuracy Comparison",
    insight: "Decision Tree and SVM dominate; Naive Bayes baseline at 87.97%",
  },
  {
    file: "pca_variance_explained.png",
    caption: "PCA Scree Plot",
    insight: "First 2 PCs explain 70.63% cumulative variance of geochemical space",
  },
  {
    file: "kmeans_clusters.png",
    caption: "K-Means Cluster Map (K=3)",
    insight: "Three aquifer facies: Pristine, Saline, Basalt Hardwater",
  },
  {
    file: "svr_actual_vs_predicted.png",
    caption: "SVR Actual vs Predicted Hardness",
    insight: "R²=0.916 — SVR RBF outperforms KNN Regressor for hardness estimation",
  },
  {
    file: "feature_importance.png",
    caption: "Feature Importance / Correlation Heatmap",
    insight: "EC, TDS and Hardness dominate geochemical variance",
  },
];

function FigureCard({ figure }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  return (
    <figure className="card overflow-hidden">
      <div className="relative flex h-[260px] items-center justify-center border-b border-[#EDF2F8] bg-[#FBFDFF]">
        {failed ? (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EFF3F8] px-6 text-center">
            <FileWarning size={26} className="text-[#A6B5C6]" />
            <p className="text-[12.5px] font-semibold text-[#7B8A9C]">
              Figure not yet generated — run Jupyter notebook to export
            </p>
            <code className="font-mono text-[10.5px] text-[#93A2B4]">{figure.file}</code>
          </div>
        ) : (
          <>
            {!loaded ? (
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="skeleton h-full w-full rounded-none" />
              </div>
            ) : null}
            <img
              src={figureUrl(figure.file)}
              alt={figure.caption}
              loading="lazy"
              onLoad={() => setLoaded(true)}
              onError={() => setFailed(true)}
              className={`h-full w-full object-contain p-2 transition-opacity duration-300 ${
                loaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </>
        )}
      </div>

      <figcaption className="px-5 py-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[13.5px] font-bold leading-tight text-navy">{figure.caption}</h3>
          <span className="inline-flex shrink-0 items-center gap-1 rounded bg-navy/[0.05] px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-[0.06em] text-muted">
            <ImageIcon size={10} /> PNG
          </span>
        </div>
        <p className="mt-2 border-l-2 border-aqua/60 pl-2.5 text-[11.5px] leading-relaxed text-muted">
          {figure.insight}
        </p>
        <p className="mt-2.5 font-mono text-[10px] text-[#A6B5C6]">{figure.file}</p>
      </figcaption>
    </figure>
  );
}

export default function DiagnosticsGallery() {
  return (
    <div className="space-y-6">
      <div className="card card-pad flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-extrabold text-navy">
            Model Evaluation &amp; Diagnostic Visualisations
          </h2>
          <p className="mt-1 text-[12.5px] text-muted">
            Generated from CGWB Maharashtra dataset — 18,249 well records across 35 districts
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4EBF4] bg-mist px-3 py-1.5 text-[10.5px] font-semibold text-muted">
          <Download size={12} className="text-teal" /> 8 figures · notebook exports
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {FIGURES.map((figure) => (
          <FigureCard key={figure.file} figure={figure} />
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-card border border-warn/30 bg-warn/[0.07] px-5 py-4">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warn/15 text-[#B97A1E]">
          <ShieldAlert size={16} />
        </span>
        <p className="text-[12px] leading-relaxed text-[#8A6420]">
          <strong>No Random Forest classifier used — excluded per coursework constraint.</strong>{" "}
          All classification models are: Decision Tree, SVM RBF, KNN-5, Logistic Regression,
          Gaussian Naive Bayes.
        </p>
      </div>
    </div>
  );
}
