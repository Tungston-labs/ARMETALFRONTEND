import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  getWarehouses,
  createWarehouse,
  getWarehouseById,
  updateWarehouse as updateWarehouseApi,
  patchWarehouse as patchWarehouseApi,
  deleteWarehouse as deleteWarehouseApi,
  getWarehouseKpi,
  exportWarehouses as exportWarehousesApi,
  downloadStockTemplate as downloadStockTemplateApi,
  uploadWarehouseStock as uploadWarehouseStockApi,
  downloadBlob,
} from "../../../services/finance/Product/warehouseService";

/* =========================================================
   HELPERS
========================================================= */
const toList = (p) =>
  [p, p?.results, p?.data, p?.data?.results, p?.results?.data, p?.data?.data]
    .find(Array.isArray) || [];
const isEmpty = (v) => v === null || v === undefined || v === "";

/* Supports both { id, ... } and { data: { id, ... } } responses */
const unwrapObject = (response) =>
  response?.data &&
  typeof response.data === "object" &&
  !Array.isArray(response.data)
    ? response.data
    : response;

/*
  Normalizes any thrown error into something serializable.
  Handles blob error bodies (responseType: "blob" requests)
  by reading them as text/JSON.
*/
const extractError = async (error, fallback) => {
  const data = error?.response?.data;

  if (typeof Blob !== "undefined" && data instanceof Blob) {
    try {
      const text = await data.text();
      try {
        return JSON.parse(text);
      } catch {
        return text || fallback;
      }
    } catch {
      return fallback;
    }
  }

  return data || error?.message || fallback;
};

const EMPTY_KPI = {
  currency: "SAR",
  total_warehouses: 0,
  total_stock_value: "0.00",
  active_warehouses: 0,
  inactive_warehouses: 0,
  average_capacity_used: 0,
  near_full_capacity: 0,
};

const num = (v) => (typeof v === "number" ? v : 0);

const normalizeKpi = (payload = {}, currentCurrency) => ({
  currency: payload.currency || currentCurrency || EMPTY_KPI.currency,
  total_warehouses: num(payload.total_warehouses),
  total_stock_value: payload.total_stock_value ?? "0.00",
  active_warehouses: num(payload.active_warehouses),
  inactive_warehouses: num(payload.inactive_warehouses),
  average_capacity_used: num(payload.average_capacity_used),
  near_full_capacity: num(payload.near_full_capacity),
});

/* =========================================================
   THUNKS
========================================================= */

/* ---------- FETCH WAREHOUSES ---------- */

export const fetchWarehouses = createAsyncThunk(
  "warehouse/fetchWarehouses",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await getWarehouses(params);
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to fetch warehouses"),
      );
    }
  },
);

/* ---------- FETCH DETAIL ---------- */

export const fetchWarehouseById = createAsyncThunk(
  "warehouse/fetchWarehouseById",
  async (id, { rejectWithValue }) => {
    try {
      if (isEmpty(id)) {
        return rejectWithValue("Warehouse ID is required");
      }
      return await getWarehouseById(id);
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to fetch warehouse detail"),
      );
    }
  },
);

/* ---------- ADD ---------- */

export const addWarehouse = createAsyncThunk(
  "warehouse/addWarehouse",
  async (warehouseData, { rejectWithValue }) => {
    try {
      return await createWarehouse(warehouseData);
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to create warehouse"),
      );
    }
  },
);

/* ---------- UPDATE (PUT by default, PATCH when partial: true) ---------- */

export const updateWarehouse = createAsyncThunk(
  "warehouse/updateWarehouse",
  async ({ id, warehouseData, partial = false }, { rejectWithValue }) => {
    try {
      if (isEmpty(id)) {
        return rejectWithValue("Warehouse ID is required");
      }
      return partial
        ? await patchWarehouseApi(id, warehouseData)
        : await updateWarehouseApi(id, warehouseData);
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to update warehouse"),
      );
    }
  },
);

/* ---------- DELETE ---------- */

export const deleteWarehouse = createAsyncThunk(
  "warehouse/deleteWarehouse",
  async (id, { rejectWithValue }) => {
    try {
      if (isEmpty(id)) {
        return rejectWithValue("Warehouse ID is required");
      }
      await deleteWarehouseApi(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to delete warehouse"),
      );
    }
  },
);

/* ---------- KPI ---------- */

export const fetchWarehouseKpi = createAsyncThunk(
  "warehouse/fetchWarehouseKpi",
  async (_, { rejectWithValue }) => {
    try {
      return await getWarehouseKpi();
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to fetch warehouse KPI"),
      );
    }
  },
);

/* ---------- EXPORT (CSV / XLSX) ----------
   Blobs are not serializable, so the file is downloaded inside
   the thunk and only the filename is returned.
   Usage: dispatch(exportWarehouses({ exportFormat: "xlsx", status: "active" }))
*/

export const exportWarehouses = createAsyncThunk(
  "warehouse/exportWarehouses",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { blob, filename } = await exportWarehousesApi(params);
      downloadBlob(blob, filename);
      return { filename };
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to export warehouses"),
      );
    }
  },
);

/* ---------- STOCK TEMPLATE DOWNLOAD ---------- */

export const downloadStockTemplate = createAsyncThunk(
  "warehouse/downloadStockTemplate",
  async (_, { rejectWithValue }) => {
    try {
      const { blob, filename } = await downloadStockTemplateApi();
      downloadBlob(blob, filename);
      return { filename };
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to download stock template"),
      );
    }
  },
);

/* ---------- STOCK UPLOAD ----------
   Usage: dispatch(uploadWarehouseStock({ file, onProgress }))
   Refreshes KPI after a successful upload (stock value changes).
*/

export const uploadWarehouseStock = createAsyncThunk(
  "warehouse/uploadWarehouseStock",
  async ({ file, onProgress } = {}, { dispatch, rejectWithValue }) => {
    try {
      const response = await uploadWarehouseStockApi(file, onProgress);
      dispatch(fetchWarehouseKpi());
      return response;
    } catch (error) {
      return rejectWithValue(
        await extractError(error, "Failed to upload stock file"),
      );
    }
  },
);

/* =========================================================
   INITIAL STATE
========================================================= */

const initialState = {
  warehouses: [],
  total: 0,
  activeCount: 0,
  inactiveCount: 0,

  /* DETAIL */
  warehouseDetail: null,
  detailLoading: false,
  detailError: null,

  /* KPI */
  kpi: { ...EMPTY_KPI },
  kpiLoading: false,
  kpiError: null,

  /* PAGINATION */
  currentPage: 1,
  pageSize: 20,
  totalPages: 1,

  /* EXPORT */
  exporting: false,
  exportError: null,

  /* STOCK TEMPLATE */
  templateDownloading: false,
  templateError: null,

  /* STOCK UPLOAD */
  uploading: false,
  uploadResult: null,
  uploadError: null,

  /* LIST / MUTATION STATE */
  loading: false,
  creating: false,
  updating: false,
  deleting: false,

  error: null,
  createError: null,
  updateError: null,
  deleteError: null,
};

/* =========================================================
   SLICE
========================================================= */

const warehouseSlice = createSlice({
  name: "warehouse",

  initialState,

  reducers: {
    clearWarehouseError: (state) => {
      state.error = null;
    },

    clearCreateWarehouseError: (state) => {
      state.createError = null;
    },

    clearUpdateWarehouseError: (state) => {
      state.updateError = null;
    },

    clearDeleteWarehouseError: (state) => {
      state.deleteError = null;
    },

    clearExportError: (state) => {
      state.exportError = null;
    },

    clearTemplateError: (state) => {
      state.templateError = null;
    },

    clearUploadState: (state) => {
      state.uploading = false;
      state.uploadResult = null;
      state.uploadError = null;
    },

    clearWarehouseDetail: (state) => {
      state.warehouseDetail = null;
      state.detailLoading = false;
      state.detailError = null;
    },

    clearWarehouses: (state) => {
      state.warehouses = [];
      state.total = 0;
      state.activeCount = 0;
      state.inactiveCount = 0;
      state.currentPage = 1;
      state.totalPages = 1;
    },
  },

  extraReducers: (builder) => {
    /* ================= FETCH WAREHOUSES ================= */

    builder
      .addCase(fetchWarehouses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchWarehouses.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;

        const payload = action.payload || {};

      state.warehouses = toList(payload);

        state.total =
          typeof payload.count === "number"
            ? payload.count
            : state.warehouses.length;

        state.currentPage = action.meta?.arg?.page || 1;
        state.pageSize = action.meta?.arg?.page_size || state.pageSize || 20;
        state.totalPages = Math.ceil(state.total / state.pageSize) || 1;

        state.activeCount =
          typeof payload.active_count === "number"
            ? payload.active_count
            : state.warehouses.filter(
                (w) => String(w?.status || "").toLowerCase() === "active",
              ).length;

        state.inactiveCount =
          typeof payload.inactive_count === "number"
            ? payload.inactive_count
            : state.warehouses.filter(
                (w) => String(w?.status || "").toLowerCase() === "inactive",
              ).length;

        /* List endpoint also embeds KPI summary counts */
        if (typeof payload.total_warehouses === "number") {
          state.kpi = normalizeKpi(payload, state.kpi.currency);
        }
      })

      .addCase(fetchWarehouses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || "Failed to fetch warehouses";
        state.warehouses = [];
      });

    /* ================= FETCH DETAIL ================= */

    builder
      .addCase(fetchWarehouseById.pending, (state) => {
        state.detailLoading = true;
        state.detailError = null;
        state.warehouseDetail = null;
      })

      .addCase(fetchWarehouseById.fulfilled, (state, action) => {
        state.detailLoading = false;
        state.detailError = null;
        state.warehouseDetail = unwrapObject(action.payload) || null;
      })

      .addCase(fetchWarehouseById.rejected, (state, action) => {
        state.detailLoading = false;
        state.detailError =
          action.payload || "Failed to fetch warehouse detail";
        state.warehouseDetail = null;
      });

    /* ================= ADD ================= */

    builder
      .addCase(addWarehouse.pending, (state) => {
        state.creating = true;
        state.createError = null;
      })

      .addCase(addWarehouse.fulfilled, (state, action) => {
        state.creating = false;
        state.createError = null;

        const created = unwrapObject(action.payload);

        /* Show the new row immediately; refetch to stay in sync with filters/sort */
        if (created?.id !== undefined) {
          state.warehouses.unshift(created);
          if (state.warehouses.length > state.pageSize) {
            state.warehouses.pop();
          }
          state.total += 1;
          state.totalPages = Math.ceil(state.total / state.pageSize) || 1;
        }
      })

      .addCase(addWarehouse.rejected, (state, action) => {
        state.creating = false;
        state.createError = action.payload || "Failed to create warehouse";
      });

    /* ================= UPDATE ================= */

    builder
      .addCase(updateWarehouse.pending, (state) => {
        state.updating = true;
        state.updateError = null;
      })

      .addCase(updateWarehouse.fulfilled, (state, action) => {
        state.updating = false;
        state.updateError = null;

        const updated = unwrapObject(action.payload);

        if (updated?.id !== undefined) {
          const index = state.warehouses.findIndex(
            (w) => String(w?.id) === String(updated.id),
          );

          if (index !== -1) {
            state.warehouses[index] = updated;
          }

          if (
            state.warehouseDetail?.id !== undefined &&
            String(state.warehouseDetail.id) === String(updated.id)
          ) {
            state.warehouseDetail = updated;
          }
        }
      })

      .addCase(updateWarehouse.rejected, (state, action) => {
        state.updating = false;
        state.updateError = action.payload || "Failed to update warehouse";
      });

    /* ================= DELETE ================= */

    builder
      .addCase(deleteWarehouse.pending, (state) => {
        state.deleting = true;
        state.deleteError = null;
      })

      .addCase(deleteWarehouse.fulfilled, (state, action) => {
        state.deleting = false;
        state.deleteError = null;

        state.warehouses = state.warehouses.filter(
          (w) => String(w?.id) !== String(action.payload),
        );

        state.total = Math.max(0, state.total - 1);
        state.totalPages = Math.ceil(state.total / state.pageSize) || 1;
        state.warehouseDetail = null;
      })

      .addCase(deleteWarehouse.rejected, (state, action) => {
        state.deleting = false;
        state.deleteError = action.payload || "Failed to delete warehouse";
      });

    /* ================= FETCH KPI ================= */

    builder
      .addCase(fetchWarehouseKpi.pending, (state) => {
        state.kpiLoading = true;
        state.kpiError = null;
      })

      .addCase(fetchWarehouseKpi.fulfilled, (state, action) => {
        state.kpiLoading = false;
        state.kpiError = null;
        state.kpi = normalizeKpi(action.payload || {}, state.kpi.currency);
      })

      .addCase(fetchWarehouseKpi.rejected, (state, action) => {
        state.kpiLoading = false;
        state.kpiError = action.payload || "Failed to fetch warehouse KPI";
      });

    /* ================= EXPORT ================= */

    builder
      .addCase(exportWarehouses.pending, (state) => {
        state.exporting = true;
        state.exportError = null;
      })

      .addCase(exportWarehouses.fulfilled, (state) => {
        state.exporting = false;
        state.exportError = null;
      })

      .addCase(exportWarehouses.rejected, (state, action) => {
        state.exporting = false;
        state.exportError = action.payload || "Failed to export warehouses";
      });

    /* ================= STOCK TEMPLATE ================= */

    builder
      .addCase(downloadStockTemplate.pending, (state) => {
        state.templateDownloading = true;
        state.templateError = null;
      })

      .addCase(downloadStockTemplate.fulfilled, (state) => {
        state.templateDownloading = false;
        state.templateError = null;
      })

      .addCase(downloadStockTemplate.rejected, (state, action) => {
        state.templateDownloading = false;
        state.templateError =
          action.payload || "Failed to download stock template";
      });

    /* ================= STOCK UPLOAD ================= */

    builder
      .addCase(uploadWarehouseStock.pending, (state) => {
        state.uploading = true;
        state.uploadError = null;
        state.uploadResult = null;
      })

      .addCase(uploadWarehouseStock.fulfilled, (state, action) => {
        state.uploading = false;
        state.uploadError = null;
        state.uploadResult = action.payload || { success: true };
      })

      .addCase(uploadWarehouseStock.rejected, (state, action) => {
        state.uploading = false;
        state.uploadError = action.payload || "Failed to upload stock file";
      });
  },
});

/* =========================================================
   ACTIONS
========================================================= */

export const {
  clearWarehouseError,
  clearCreateWarehouseError,
  clearUpdateWarehouseError,
  clearDeleteWarehouseError,
  clearExportError,
  clearTemplateError,
  clearUploadState,
  clearWarehouseDetail,
  clearWarehouses,
} = warehouseSlice.actions;

/* =========================================================
   REDUCER
========================================================= */

export default warehouseSlice.reducer;