import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import {
  fetchInventory as fetchInventoryApi,
  fetchInventoryKPI as fetchInventoryKpiApi,
  fetchAdjustments as fetchAdjustmentsApi,
  fetchAdjustmentOptions as fetchAdjustmentOptionsApi,
  createAdjustment as createAdjustmentApi,
  fetchAdjustmentById as fetchAdjustmentByIdApi,
  updateAdjustment as updateAdjustmentApi,
  patchAdjustment as patchAdjustmentApi,
  deleteAdjustment as deleteAdjustmentApi,
} from "../../../services/finance/Product/inventoryService";

/* =========================================================
   ERROR HELPER
========================================================= */

const getThunkError = (error, fallbackMessage) => {
  const data = error?.response?.data;

  if (!data) return error?.message || fallbackMessage;
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  if (data.message) return data.message;
  if (data.error) return data.error;

  if (data.non_field_errors) {
    return Array.isArray(data.non_field_errors)
      ? data.non_field_errors.join(", ")
      : String(data.non_field_errors);
  }

  // DRF field errors
  const fieldErrors = [];

  Object.entries(data).forEach(([field, value]) => {
    if (Array.isArray(value)) {
      value.forEach((message) => {
        if (typeof message === "string") {
          fieldErrors.push(`${field}: ${message}`);
        }
      });
    } else if (typeof value === "string") {
      fieldErrors.push(`${field}: ${value}`);
    }
  });

  return fieldErrors.length > 0 ? fieldErrors.join(", ") : fallbackMessage;
};

/* Supports { results: [] }, { data: [] } and a plain array */
const toList = (payload) => {
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload)) return payload;
  return [];
};

/* =========================================================
   THUNKS
========================================================= */

export const fetchInventory = createAsyncThunk(
  "inventory/fetchInventory",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await fetchInventoryApi(params);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to fetch inventory"),
      );
    }
  },
);

export const fetchInventoryKPI = createAsyncThunk(
  "inventory/fetchInventoryKPI",
  async (_, { rejectWithValue }) => {
    try {
      return await fetchInventoryKpiApi();
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to fetch inventory KPI"),
      );
    }
  },
);

export const fetchInventoryAdjustments = createAsyncThunk(
  "inventory/fetchInventoryAdjustments",
  async (params = {}, { rejectWithValue }) => {
    try {
      return await fetchAdjustmentsApi(params);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to fetch inventory adjustments"),
      );
    }
  },
);

/*
  Warehouse / batch options for the adjustment form.
    { productId }              -> warehouses for that product
    { productId, warehouse }   -> that warehouse's active batches
*/
export const fetchAdjustmentOptions = createAsyncThunk(
  "inventory/fetchAdjustmentOptions",
  async ({ productId, warehouse } = {}, { rejectWithValue }) => {
    try {
      return await fetchAdjustmentOptionsApi(productId, warehouse);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to load warehouse and batch options"),
      );
    }
  },
);

export const createInventoryAdjustment = createAsyncThunk(
  "inventory/createInventoryAdjustment",
  async (payload = {}, { rejectWithValue }) => {
    try {
      return await createAdjustmentApi(payload);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to create inventory adjustment"),
      );
    }
  },
);

export const fetchInventoryAdjustmentById = createAsyncThunk(
  "inventory/fetchInventoryAdjustmentById",
  async (id, { rejectWithValue }) => {
    try {
      return await fetchAdjustmentByIdApi(id);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to fetch inventory adjustment details"),
      );
    }
  },
);

/* The backend detail view is read-only, so update and delete return 405. */
export const updateInventoryAdjustment = createAsyncThunk(
  "inventory/updateInventoryAdjustment",
  async ({ id, payload = {}, partial = false }, { rejectWithValue }) => {
    try {
      return partial
        ? await patchAdjustmentApi(id, payload)
        : await updateAdjustmentApi(id, payload);
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to update inventory adjustment"),
      );
    }
  },
);

export const deleteInventoryAdjustment = createAsyncThunk(
  "inventory/deleteInventoryAdjustment",
  async (id, { rejectWithValue }) => {
    try {
      await deleteAdjustmentApi(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        getThunkError(error, "Failed to delete inventory adjustment"),
      );
    }
  },
);

/* =========================================================
   INITIAL STATE
========================================================= */

const EMPTY_OPTIONS = {
  productId: null, // which product these options belong to
  warehouses: [],
  batches: [],
  batchRequired: false,
  currentStock: null, // only when the backend returns it (no-batch products)
};

const initialState = {
  inventory: [],
  adjustments: [],
  selectedAdjustment: null,
  kpi: {},

  adjustmentOptions: { ...EMPTY_OPTIONS },
  optionsRequestId: null, // latest options request, to ignore stale replies

  totalItems: 0,
  totalPages: 0,
  currentPage: 1,
  next: null,
  previous: null,

  totalStockItems: 0,
  inStock: 0,
  lowStock: 0,
  outOfStock: 0,
  totalInventoryValue: 0,

  loading: false,
  adjustmentLoading: false,
  kpiLoading: false,
  optionsLoading: false,

  error: null,
  adjustmentError: null,
  optionsError: null,
};

/* =========================================================
   SLICE
========================================================= */

const inventorySlice = createSlice({
  name: "inventory",

  initialState,

  reducers: {
    clearInventoryError: (state) => {
      state.error = null;
    },

    clearAdjustmentError: (state) => {
      state.adjustmentError = null;
    },

    clearSelectedAdjustment: (state) => {
      state.selectedAdjustment = null;
    },

    clearAdjustmentOptions: (state) => {
      state.adjustmentOptions = { ...EMPTY_OPTIONS };
      state.optionsRequestId = null; // any in-flight reply is now ignored
      state.optionsLoading = false;
      state.optionsError = null;
    },

    clearInventory: () => ({ ...initialState }),
  },

  extraReducers: (builder) => {
    builder

      /* ---------- inventory list ---------- */

      .addCase(fetchInventory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(fetchInventory.fulfilled, (state, action) => {
        state.loading = false;
        state.error = null;

        const data = action.payload || {};
        const results = toList(data);

        state.inventory = results;

        state.totalItems = Number(
          data.total_items ?? data.count ?? results.length ?? 0,
        );
        state.totalPages = Number(data.total_pages ?? data.totalPages ?? 0);
        state.currentPage = Number(data.current_page ?? data.currentPage ?? 1);
        state.next = data.next || null;
        state.previous = data.previous || null;

        state.totalStockItems = Number(
          data.total_stock_items ?? data.totalStockItems ?? 0,
        );
        state.inStock = Number(data.in_stock ?? data.inStock ?? 0);
        state.lowStock = Number(data.low_stock ?? data.lowStock ?? 0);
        state.outOfStock = Number(data.out_of_stock ?? data.outOfStock ?? 0);
        state.totalInventoryValue = Number(
          data.total_inventory_value ?? data.totalInventoryValue ?? 0,
        );
      })

      .addCase(fetchInventory.rejected, (state, action) => {
        state.loading = false;
        state.error =
          action.payload ||
          action.error?.message ||
          "Failed to fetch inventory";

        state.inventory = [];
        state.totalItems = 0;
        state.totalPages = 0;
        state.currentPage = 1;
        state.next = null;
        state.previous = null;
      })

      /* ---------- KPI ---------- */

      .addCase(fetchInventoryKPI.pending, (state) => {
        state.kpiLoading = true;
      })

      .addCase(fetchInventoryKPI.fulfilled, (state, action) => {
        state.kpiLoading = false;
        state.kpi = action.payload?.data || action.payload || {};
      })

      .addCase(fetchInventoryKPI.rejected, (state, action) => {
        state.kpiLoading = false;
        state.error =
          action.payload ||
          action.error?.message ||
          "Failed to fetch inventory KPI";
      })

      /* ---------- adjustments: list ---------- */

      .addCase(fetchInventoryAdjustments.pending, (state) => {
        state.adjustmentLoading = true;
        state.adjustmentError = null;
      })

      .addCase(fetchInventoryAdjustments.fulfilled, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError = null;
        state.adjustments = toList(action.payload || {});
      })

      .addCase(fetchInventoryAdjustments.rejected, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError =
          action.payload ||
          action.error?.message ||
          "Failed to fetch inventory adjustments";
      })

      /* ---------- adjustments: warehouse / batch options ---------- */

      .addCase(fetchAdjustmentOptions.pending, (state, action) => {
        state.optionsLoading = true;
        state.optionsError = null;
        state.optionsRequestId = action.meta.requestId;
      })

      .addCase(fetchAdjustmentOptions.fulfilled, (state, action) => {
        // a newer request (or a clear) replaced this one: ignore it
        if (state.optionsRequestId !== action.meta.requestId) return;

        state.optionsLoading = false;
        state.optionsError = null;

        const data = action.payload || {};
        const { productId, warehouse } = action.meta.arg || {};

        if (warehouse) {
          // warehouse chosen: refresh the batches, keep the warehouse list
          state.adjustmentOptions.batches = data.batches || [];
        } else {
          // product chosen: new warehouses, no batches yet
          state.adjustmentOptions = {
            productId,
            warehouses: data.warehouses || [],
            batches: [],
            batchRequired: Boolean(data.batch_required),
            currentStock: data.current_stock ?? null,
          };
        }
      })

      .addCase(fetchAdjustmentOptions.rejected, (state, action) => {
        if (state.optionsRequestId !== action.meta.requestId) return;

        state.optionsLoading = false;
        state.optionsError =
          action.payload ||
          action.error?.message ||
          "Failed to load warehouse and batch options";
      })

      /* ---------- adjustments: create ---------- */

      .addCase(createInventoryAdjustment.pending, (state) => {
        state.adjustmentLoading = true;
        state.adjustmentError = null;
      })

      .addCase(createInventoryAdjustment.fulfilled, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError = null;

        const created = action.payload?.data || action.payload;

        if (created && typeof created === "object") {
          state.adjustments = [created, ...state.adjustments];
        }
      })

      .addCase(createInventoryAdjustment.rejected, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError =
          action.payload ||
          action.error?.message ||
          "Failed to create inventory adjustment";
      })

      /* ---------- adjustments: detail ---------- */

      .addCase(fetchInventoryAdjustmentById.pending, (state) => {
        state.adjustmentLoading = true;
        state.adjustmentError = null;
        state.selectedAdjustment = null;
      })

      .addCase(fetchInventoryAdjustmentById.fulfilled, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError = null;
        state.selectedAdjustment =
          action.payload?.data || action.payload || null;
      })

      .addCase(fetchInventoryAdjustmentById.rejected, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError =
          action.payload ||
          action.error?.message ||
          "Failed to fetch inventory adjustment details";
      })

      /* ---------- adjustments: update (backend returns 405) ---------- */

      .addCase(updateInventoryAdjustment.pending, (state) => {
        state.adjustmentLoading = true;
        state.adjustmentError = null;
      })

      .addCase(updateInventoryAdjustment.fulfilled, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError = null;

        const updated = action.payload?.data || action.payload;

        if (updated && typeof updated === "object" && updated.id) {
          state.adjustments = state.adjustments.map((item) =>
            String(item.id) === String(updated.id) ? updated : item,
          );
          state.selectedAdjustment = updated;
        }
      })

      .addCase(updateInventoryAdjustment.rejected, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError =
          action.payload ||
          action.error?.message ||
          "Failed to update inventory adjustment";
      })

      /* ---------- adjustments: delete (backend returns 405) ---------- */

      .addCase(deleteInventoryAdjustment.pending, (state) => {
        state.adjustmentLoading = true;
        state.adjustmentError = null;
      })

      .addCase(deleteInventoryAdjustment.fulfilled, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError = null;

        const deletedId = action.payload;

        state.adjustments = state.adjustments.filter(
          (item) => String(item.id) !== String(deletedId),
        );

        if (
          state.selectedAdjustment &&
          String(state.selectedAdjustment.id) === String(deletedId)
        ) {
          state.selectedAdjustment = null;
        }
      })

      .addCase(deleteInventoryAdjustment.rejected, (state, action) => {
        state.adjustmentLoading = false;
        state.adjustmentError =
          action.payload ||
          action.error?.message ||
          "Failed to delete inventory adjustment";
      });
  },
});

/* =========================================================
   ACTIONS
========================================================= */

export const {
  clearInventoryError,
  clearAdjustmentError,
  clearSelectedAdjustment,
  clearAdjustmentOptions,
  clearInventory,
} = inventorySlice.actions;

/* =========================================================
   SELECTORS (assumes the reducer is registered as `inventory`)
========================================================= */

export const selectAdjustmentOptions = (state) =>
  state.inventory.adjustmentOptions;

export const selectOptionsLoading = (state) => state.inventory.optionsLoading;

export const selectOptionsError = (state) => state.inventory.optionsError;

export default inventorySlice.reducer;