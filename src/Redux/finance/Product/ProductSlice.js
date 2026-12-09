import {
    createSlice,
    createAsyncThunk,
} from "@reduxjs/toolkit";

import {
    fetchProducts,
    fetchProductKPI,
    fetchProductById,
    createProduct,
    updateProduct,
    patchProduct,
    deleteProduct,
} from "../../../services/finance/Product/productServices";

/* =========================
   HELPERS
========================= */

const isEmpty = (v) => v === null || v === undefined || v === "";

/* Supports both { id, ... } and { data: { id, ... } } responses */
const unwrapObject = (response) =>
    response?.data &&
    typeof response.data === "object" &&
    !Array.isArray(response.data)
        ? response.data
        : response;

const sameId = (a, b) => String(a) === String(b);

const errorOf = (error, fallback) =>
    error?.response?.data || error?.message || fallback;

const EMPTY_KPI = {
    total_products: 0,
    active_products: 0,
    low_stock: 0,
    out_of_stock: 0,
    total_categories: 0,
};

const normalizeKpi = (payload = {}) => ({
    total_products: payload.total_products ?? 0,
    active_products: payload.active_products ?? 0,
    low_stock: payload.low_stock ?? 0,
    out_of_stock: payload.out_of_stock ?? 0,
    total_categories: payload.total_categories ?? 0,
});

/* Replaces a product in the list and in selectedProduct (when ids match) */
const applyUpdatedProduct = (state, updated) => {
    if (updated?.id === undefined) return;

    const index = state.products.findIndex((item) =>
        sameId(item.id, updated.id),
    );

    if (index !== -1) {
        state.products[index] = updated;
    }

    if (
        state.selectedProduct?.id !== undefined &&
        sameId(state.selectedProduct.id, updated.id)
    ) {
        state.selectedProduct = updated;
    }
};

/* =========================
   GET PRODUCTS
   (also carries KPI + pagination
   fields in the same response)
========================= */

export const getProducts = createAsyncThunk(
    "product/getProducts",
    async (params = {}, { rejectWithValue }) => {
        try {
            return await fetchProducts(params);
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to fetch products"),
            );
        }
    },
);

/* =========================
   GET KPI (standalone)
========================= */

export const getProductKpi = createAsyncThunk(
    "product/getProductKpi",
    async (_, { rejectWithValue }) => {
        try {
            return await fetchProductKPI();
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to fetch product KPI"),
            );
        }
    },
);

/* =========================
   GET PRODUCT BY ID
========================= */

export const getProductById = createAsyncThunk(
    "product/getProductById",
    async (id, { rejectWithValue }) => {
        try {
            if (isEmpty(id)) {
                return rejectWithValue("Product ID is required");
            }

            return await fetchProductById(id);
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to fetch product"),
            );
        }
    },
);

/* =========================
   CREATE PRODUCT
========================= */

export const addProduct = createAsyncThunk(
    "product/addProduct",
    async (productData, { rejectWithValue }) => {
        try {
            return await createProduct(productData);
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to create product"),
            );
        }
    },
);

/* =========================
   UPDATE PRODUCT (PUT)
========================= */

export const editProduct = createAsyncThunk(
    "product/editProduct",
    async ({ id, productData }, { rejectWithValue }) => {
        try {
            if (isEmpty(id)) {
                return rejectWithValue("Product ID is required");
            }

            return await updateProduct(id, productData);
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to update product"),
            );
        }
    },
);

/* =========================
   PATCH PRODUCT
========================= */

export const updateProductPartial = createAsyncThunk(
    "product/updateProductPartial",
    async ({ id, productData }, { rejectWithValue }) => {
        try {
            if (isEmpty(id)) {
                return rejectWithValue("Product ID is required");
            }

            return await patchProduct(id, productData);
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to update product"),
            );
        }
    },
);

/* =========================
   DELETE PRODUCT
========================= */

export const removeProduct = createAsyncThunk(
    "product/removeProduct",
    async (id, { rejectWithValue }) => {
        try {
            if (isEmpty(id)) {
                return rejectWithValue("Product ID is required");
            }

            await deleteProduct(id);

            return id;
        } catch (error) {
            return rejectWithValue(
                errorOf(error, "Failed to delete product"),
            );
        }
    },
);

/* =========================
   INITIAL STATE
========================= */

const initialState = {
    products: [],
    selectedProduct: null,

    pagination: {
        count: 0,
        totalPages: 0,
        currentPage: 1,
        pageSize: 20,
        next: null,
        previous: null,
    },

    kpi: { ...EMPTY_KPI },
    kpiLoading: false,
    kpiError: null,

    loading: false,
    productLoading: false,
    createLoading: false,
    updateLoading: false,
    deleteLoading: false,

    error: null,
    productError: null,
    createError: null,
    updateError: null,
    deleteError: null,
};

/* =========================
   SLICE
========================= */

const productSlice = createSlice({
    name: "product",
    initialState,

    reducers: {
        clearProductError: (state) => {
            state.error = null;
            state.productError = null;
            state.createError = null;
            state.updateError = null;
            state.deleteError = null;
        },

        clearCreateProductError: (state) => {
            state.createError = null;
        },

        clearUpdateProductError: (state) => {
            state.updateError = null;
        },

        clearDeleteProductError: (state) => {
            state.deleteError = null;
        },

        clearSelectedProduct: (state) => {
            state.selectedProduct = null;
            state.productLoading = false;
            state.productError = null;
        },

        clearProducts: (state) => {
            state.products = [];
            state.pagination = { ...initialState.pagination };
        },
    },

    extraReducers: (builder) => {
        builder

            /* =========================
               GET PRODUCTS
               (list + pagination + KPI,
               all from one response)
            ========================= */

            .addCase(getProducts.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(getProducts.fulfilled, (state, action) => {
                state.loading = false;
                state.error = null;

                const payload = action.payload || {};

                /*
                 * Backend response shape:
                 * {
                 *   total_items, total_pages, current_page,
                 *   next, previous,
                 *   results: [...],
                 *   total_products, active_products,
                 *   low_stock, out_of_stock, total_categories
                 * }
                 * A plain array response is also supported.
                 */

                if (Array.isArray(payload.results)) {
                    state.products = payload.results;
                } else if (Array.isArray(payload)) {
                    state.products = payload;
                } else {
                    state.products = [];
                }

                const pageSize =
                    action.meta?.arg?.page_size ||
                    state.pagination.pageSize ||
                    20;

                const count =
                    typeof payload.total_items === "number"
                        ? payload.total_items
                        : typeof payload.count === "number"
                          ? payload.count
                          : state.products.length;

                state.pagination = {
                    count,
                    totalPages:
                        payload.total_pages ||
                        Math.ceil(count / pageSize) ||
                        0,
                    currentPage:
                        payload.current_page ||
                        action.meta?.arg?.page ||
                        1,
                    pageSize,
                    next: payload.next || null,
                    previous: payload.previous || null,
                };

                /* Only overwrite KPI when the response actually carries it */
                if (typeof payload.total_products === "number") {
                    state.kpi = normalizeKpi(payload);
                }
            })

            .addCase(getProducts.rejected, (state, action) => {
                state.loading = false;
                state.error =
                    action.payload || "Failed to fetch products";
                state.products = [];
            })

            /* =========================
               GET KPI
            ========================= */

            .addCase(getProductKpi.pending, (state) => {
                state.kpiLoading = true;
                state.kpiError = null;
            })

            .addCase(getProductKpi.fulfilled, (state, action) => {
                state.kpiLoading = false;
                state.kpiError = null;
                state.kpi = normalizeKpi(action.payload || {});
            })

            .addCase(getProductKpi.rejected, (state, action) => {
                state.kpiLoading = false;
                state.kpiError =
                    action.payload || "Failed to fetch product KPI";
            })

            /* =========================
               GET PRODUCT BY ID
            ========================= */

            .addCase(getProductById.pending, (state, action) => {
                state.productLoading = true;
                state.productError = null;

                /* Keep current product when refetching the same one */
                if (
                    !sameId(state.selectedProduct?.id, action.meta?.arg)
                ) {
                    state.selectedProduct = null;
                }
            })

            .addCase(getProductById.fulfilled, (state, action) => {
                state.productLoading = false;
                state.productError = null;
                state.selectedProduct =
                    unwrapObject(action.payload) || null;
            })

            .addCase(getProductById.rejected, (state, action) => {
                state.productLoading = false;
                state.productError =
                    action.payload || "Failed to fetch product";
                state.selectedProduct = null;
            })

            /* =========================
               CREATE
            ========================= */

            .addCase(addProduct.pending, (state) => {
                state.createLoading = true;
                state.createError = null;
            })

            .addCase(addProduct.fulfilled, (state, action) => {
                state.createLoading = false;
                state.createError = null;

                const created = unwrapObject(action.payload);

                if (created?.id !== undefined) {
                    state.products.unshift(created);
                    state.pagination.count += 1;

                    /* keep the page from growing past its size */
                    if (state.products.length > state.pagination.pageSize) {
                        state.products.pop();
                    }

                    state.pagination.totalPages =
                        Math.ceil(
                            state.pagination.count /
                                state.pagination.pageSize,
                        ) || 0;
                }
            })

            .addCase(addProduct.rejected, (state, action) => {
                state.createLoading = false;
                state.createError =
                    action.payload || "Failed to create product";
            })

            /* =========================
               UPDATE (PUT)
            ========================= */

            .addCase(editProduct.pending, (state) => {
                state.updateLoading = true;
                state.updateError = null;
            })

            .addCase(editProduct.fulfilled, (state, action) => {
                state.updateLoading = false;
                state.updateError = null;
                applyUpdatedProduct(state, unwrapObject(action.payload));
            })

            .addCase(editProduct.rejected, (state, action) => {
                state.updateLoading = false;
                state.updateError =
                    action.payload || "Failed to update product";
            })

            /* =========================
               PATCH
            ========================= */

            .addCase(updateProductPartial.pending, (state) => {
                state.updateLoading = true;
                state.updateError = null;
            })

            .addCase(updateProductPartial.fulfilled, (state, action) => {
                state.updateLoading = false;
                state.updateError = null;
                applyUpdatedProduct(state, unwrapObject(action.payload));
            })

            .addCase(updateProductPartial.rejected, (state, action) => {
                state.updateLoading = false;
                state.updateError =
                    action.payload || "Failed to update product";
            })

            /* =========================
               DELETE
            ========================= */

            .addCase(removeProduct.pending, (state) => {
                state.deleteLoading = true;
                state.deleteError = null;
            })

            .addCase(removeProduct.fulfilled, (state, action) => {
                state.deleteLoading = false;
                state.deleteError = null;

                state.products = state.products.filter(
                    (item) => !sameId(item.id, action.payload),
                );

                state.pagination.count = Math.max(
                    0,
                    state.pagination.count - 1,
                );

                state.pagination.totalPages =
                    Math.ceil(
                        state.pagination.count /
                            state.pagination.pageSize,
                    ) || 0;

                if (sameId(state.selectedProduct?.id, action.payload)) {
                    state.selectedProduct = null;
                }
            })

            .addCase(removeProduct.rejected, (state, action) => {
                state.deleteLoading = false;
                state.deleteError =
                    action.payload || "Failed to delete product";
            });
    },
});

export const {
    clearProductError,
    clearCreateProductError,
    clearUpdateProductError,
    clearDeleteProductError,
    clearSelectedProduct,
    clearProducts,
} = productSlice.actions;

/* =========================
   SELECTORS
========================= */

export const selectProducts = (state) => state.product.products;

export const selectProductPagination = (state) =>
    state.product.pagination;

export const selectProductKPI = (state) => state.product.kpi;

export const selectProductKpiLoading = (state) =>
    state.product.kpiLoading;

export const selectSelectedProduct = (state) =>
    state.product.selectedProduct;

export const selectProductLoading = (state) => state.product.loading;

export const selectProductDetailsLoading = (state) =>
    state.product.productLoading;

export const selectProductCreateLoading = (state) =>
    state.product.createLoading;

export const selectProductUpdateLoading = (state) =>
    state.product.updateLoading;

export const selectProductDeleteLoading = (state) =>
    state.product.deleteLoading;

export const selectProductError = (state) => state.product.error;

export const selectProductDetailsError = (state) =>
    state.product.productError;

export const selectProductCreateError = (state) =>
    state.product.createError;

export const selectProductUpdateError = (state) =>
    state.product.updateError;

export const selectProductDeleteError = (state) =>
    state.product.deleteError;

export default productSlice.reducer;