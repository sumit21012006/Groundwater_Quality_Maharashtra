export const PALETTE = {
  navy: "#163A5F",
  teal: "#087E8B",
  aqua: "#36BFC0",
  mist: "#F5F8FC",
  ink: "#25364A",
  muted: "#718096",
  success: "#269B72",
  warn: "#E9A23B",
  danger: "#DC5A5A",
  grid: "#E4EBF4",
};

export const BIS_HARDNESS = 300;
export const BIS_TDS = 500;

export const PRIORITY_STYLES = {
  CRITICAL: {
    bg: "bg-danger/10",
    text: "text-danger",
    ring: "ring-danger/20",
    dot: "bg-danger",
    bar: PALETTE.danger,
  },
  HIGH: {
    bg: "bg-warn/10",
    text: "text-[#B97A1E]",
    ring: "ring-warn/25",
    dot: "bg-warn",
    bar: PALETTE.warn,
  },
  COMPLIANT: {
    bg: "bg-success/10",
    text: "text-success",
    ring: "ring-success/20",
    dot: "bg-success",
    bar: PALETTE.success,
  },
};

export const priorityStyle = (priority) =>
  PRIORITY_STYLES[String(priority || "").toUpperCase()] || {
    bg: "bg-slate-100",
    text: "text-muted",
    ring: "ring-slate-200",
    dot: "bg-slate-400",
    bar: PALETTE.muted,
  };

export const CLUSTER_FALLBACK = {
  0: { name: "Pristine Soft Aquifer", color: PALETTE.success },
  1: { name: "Hyper-Mineralized Saline", color: PALETTE.danger },
  2: { name: "Deccan Basalt Hardwater", color: PALETTE.warn },
};

export const chartAxis = {
  tick: { fill: PALETTE.muted, fontSize: 11 },
  axisLine: { stroke: PALETTE.grid },
  tickLine: false,
};

export const chartTooltipStyle = {
  contentStyle: {
    background: "#fff",
    border: "1px solid #E4EBF4",
    borderRadius: 10,
    boxShadow: "0 6px 20px rgba(22,58,95,0.12)",
    fontSize: 12,
    color: PALETTE.ink,
    padding: "8px 12px",
  },
  labelStyle: { color: PALETTE.navy, fontWeight: 700, marginBottom: 2 },
  itemStyle: { color: PALETTE.ink, fontSize: 12 },
  cursor: { fill: "rgba(8,126,139,0.06)" },
};
