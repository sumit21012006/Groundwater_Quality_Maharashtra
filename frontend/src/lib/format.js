export const isNum = (v) => typeof v === "number" && Number.isFinite(v);

export function fmt(value, digits = 1) {
  if (!isNum(value)) return "—";
  return value.toLocaleString("en-IN", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

export function fmtInt(value) {
  if (!isNum(value)) return "—";
  return Math.round(value).toLocaleString("en-IN");
}

/** Backends send potability either as 0-1 or as 0-100. Normalise to percent. */
export function asPct(value) {
  if (!isNum(value)) return null;
  return value <= 1 ? value * 100 : value;
}

export function pctText(value, digits = 1) {
  const p = asPct(value);
  if (p === null) return "—";
  return `${fmt(p, digits)}%`;
}

export function round(value, digits = 1) {
  if (!isNum(value)) return 0;
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}

export function clockTime(date = new Date()) {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}
