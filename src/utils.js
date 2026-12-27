import { MAX_SCORE } from "./questions";

const pad = (n) => String(n).padStart(2, "0");

// Local calendar day as YYYY-MM-DD. (toISOString() uses UTC, which rolls the
// day over at the wrong time for users outside UTC, e.g. 5:30 AM in India.)
export const getDateKey = (date = new Date()) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const getYesterdayKey = () => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getDateKey(d);
};

export const getSeverity = (score) => {
  const s = Number(score) || 0;
  if (s <= 7) return { label: "Balanced", color: "#0D9488" };
  if (s <= 14) return { label: "Mild strain", color: "#0891B2" };
  if (s <= 21) return { label: "Elevated strain", color: "#D97706" };
  return { label: "High strain", color: "#DC2626" };
};

export const isHighSeverity = (score) => (Number(score) || 0) >= 22;

export { MAX_SCORE };
