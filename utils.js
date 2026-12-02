export const cn = (...a) => a.filter(Boolean).join(" ");

export const uid = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Date.now().toString(36) + Math.random().toString(16).slice(2);

// "12,50" ou "12.50" -> 12.5
export const parsePrice = (v) => {
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
