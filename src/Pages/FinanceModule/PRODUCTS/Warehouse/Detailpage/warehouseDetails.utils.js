export const capitalize = (v) =>
  v
    ? String(v)
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : "-";

export const formatDate = (value) => {
  if (!value) return "";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
};

export const formatCount = (value, padBelowTen = false) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num < 0) return padBelowTen ? "00" : "0";
  const whole = Math.trunc(num);
  if (padBelowTen && whole < 10) return `0${whole}`;
  return whole.toLocaleString("en-US");
};

export const formatUnitsValue = (value) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

export const formatCapacityValue = (value) => {
  if (value === null || value === undefined || value === "") return "-";
  const str = String(value).trim();
  if (/^\d+(\.\d+)?$/.test(str)) {
    return Number(str).toLocaleString("en-US");
  }
  return str;
};