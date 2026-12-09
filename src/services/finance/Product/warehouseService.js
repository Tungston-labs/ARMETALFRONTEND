import API from "../../api";

/* =========================================================
   HELPERS
========================================================= */

const BASE = "/finance/warehouse";

const isEmpty = (v) => v === null || v === undefined || v === "";

const requireId = (id) => {
  if (isEmpty(id)) {
    throw new Error("Warehouse ID is required");
  }
};

const detailUrl = (id) => `${BASE}/${encodeURIComponent(id)}/`;

/* Builds query params, skipping empty values */
const buildFilterParams = ({
  search = "",
  status = "",
  warehouse_type = "",
  near_full = "",
  ordering = "",
} = {}) => ({
  ...(search ? { search } : {}),
  ...(status ? { status } : {}),
  ...(warehouse_type ? { warehouse_type } : {}),
  ...(!isEmpty(near_full) ? { near_full } : {}),
  ...(ordering ? { ordering } : {}),
});

/* Reads a filename from a Content-Disposition header */
export const getFilenameFromHeaders = (headers, fallback) => {
  const disposition =
    headers?.["content-disposition"] || headers?.["Content-Disposition"] || "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  return match?.[1] ? decodeURIComponent(match[1]) : fallback;
};

/* Triggers a browser download for a Blob */
export const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

/* =========================================================
   LIST WAREHOUSES
========================================================= */

export const getWarehouses = async ({
  page = 1,
  page_size = 20,
  ...filters
} = {}) => {
  const response = await API.get(`${BASE}/`, {
    params: {
      ...buildFilterParams(filters),
      page,
      page_size,
    },
  });

  return response.data;
};

/* =========================================================
   EXPORT WAREHOUSES (CSV / XLSX)
   Returns { blob, filename }
========================================================= */

export const exportWarehouses = async ({
  exportFormat = "csv",
  ...filters
} = {}) => {
  const response = await API.get(`${BASE}/export/`, {
    params: {
      ...buildFilterParams(filters),
      export: exportFormat,
    },
    responseType: "blob",
  });

  return {
    blob: response.data,
    filename: getFilenameFromHeaders(
      response.headers,
      `warehouses.${exportFormat === "xlsx" ? "xlsx" : "csv"}`,
    ),
  };
};

/* =========================================================
   CREATE WAREHOUSE
========================================================= */

export const createWarehouse = async (warehouseData) => {
  const response = await API.post(`${BASE}/`, warehouseData);
  return response.data;
};

/* =========================================================
   GET WAREHOUSE BY ID
========================================================= */

export const getWarehouseById = async (id) => {
  requireId(id);
  const response = await API.get(detailUrl(id));
  return response.data;
};

/* =========================================================
   UPDATE WAREHOUSE (PUT - full update)
========================================================= */

export const updateWarehouse = async (id, warehouseData) => {
  requireId(id);
  const response = await API.put(detailUrl(id), warehouseData);
  return response.data;
};

/* =========================================================
   PATCH WAREHOUSE (partial update)
========================================================= */

export const patchWarehouse = async (id, warehouseData) => {
  requireId(id);
  const response = await API.patch(detailUrl(id), warehouseData);
  return response.data;
};

/* =========================================================
   DELETE WAREHOUSE
========================================================= */

export const deleteWarehouse = async (id) => {
  requireId(id);
  const response = await API.delete(detailUrl(id));
  return response.data;
};

/* =========================================================
   KPI SUMMARY CARDS
========================================================= */

export const getWarehouseKpi = async () => {
  const response = await API.get(`${BASE}/kpi/`);
  return response.data;
};

/* =========================================================
   BULK STOCK: DOWNLOAD TEMPLATE
   Returns { blob, filename }
========================================================= */

export const downloadStockTemplate = async () => {
  const response = await API.get(`${BASE}/stock-template/`, {
    responseType: "blob",
  });

  return {
    blob: response.data,
    filename: getFilenameFromHeaders(
      response.headers,
      "warehouse_stock_template.xlsx",
    ),
  };
};

/* =========================================================
   BULK STOCK: UPLOAD EXCEL FILE
   `file` is a File object (e.g. from an <input type="file">)
   `onUploadProgress` is optional: (percent) => void
========================================================= */

export const uploadWarehouseStock = async (file, onUploadProgress) => {
  if (!file) {
    throw new Error("Stock file is required");
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await API.post(`${BASE}/upload-stock/`, formData, {
    // Let the browser set the multipart boundary
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (typeof onUploadProgress === "function" && event.total) {
        onUploadProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });

  return response.data;
};

/* =========================================================
   EXPORT
========================================================= */

export default {
  getWarehouses,
  exportWarehouses,
  createWarehouse,
  getWarehouseById,
  updateWarehouse,
  patchWarehouse,
  deleteWarehouse,
  getWarehouseKpi,
  downloadStockTemplate,
  uploadWarehouseStock,
};