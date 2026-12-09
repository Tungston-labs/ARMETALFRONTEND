import { formatApiError } from "../modal/warehouseMapper";

const parseUploadError = (err) => {
  if (!err) return { message: "", rows: [] };
  if (typeof err === "string") return { message: err, rows: [] };

  const rows = Array.isArray(err.errors)
    ? err.errors.map((item) =>
        typeof item === "string"
          ? { row: "", error: item }
          : {
              row: item?.row ?? "",
              error: item?.error || item?.message || JSON.stringify(item),
            },
      )
    : [];

  const message =
    (typeof err.detail === "string" && err.detail) ||
    (typeof err.message === "string" && err.message) ||
    (typeof err.error === "string" && err.error) ||
    (rows.length ? "Stock upload failed due to validation errors." : "") ||
    formatApiError(err);

  return { message, rows };
};

export default parseUploadError;