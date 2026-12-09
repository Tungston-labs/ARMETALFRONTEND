import API from "../../api";

/* =========================
   HELPERS
========================= */

const BASE = "/finance/product";

const isEmpty = (v) => v === null || v === undefined || v === "";

const requireId = (id) => {
    if (isEmpty(id)) {
        throw new Error("Product ID is required");
    }
};

const detailUrl = (id) => `${BASE}/${encodeURIComponent(id)}/`;

/* Drops empty values so they don't reach the query string as "?search=&status=" */
const cleanParams = (params = {}) =>
    Object.fromEntries(
        Object.entries(params).filter(([, value]) => !isEmpty(value)),
    );

/* =========================
   LIST PRODUCTS
   Supported params: search, product_type, status, warehouse,
   category, ordering, page, page_size
   Response also carries pagination + KPI fields.
========================= */

// GET: /api/finance/product/
export const fetchProducts = async (params = {}) => {
    const response = await API.get(`${BASE}/`, {
        params: cleanParams(params),
    });

    return response.data;
};

/* =========================
   KPI
========================= */

// GET: /api/finance/product/kpi/
export const fetchProductKPI = async () => {
    const response = await API.get(`${BASE}/kpi/`);

    return response.data;
};

/* =========================
   GET BY ID
========================= */

// GET: /api/finance/product/{id}/
export const fetchProductById = async (id) => {
    requireId(id);

    const response = await API.get(detailUrl(id));

    return response.data;
};

/* =========================
   CREATE
   Accepts a plain product / service, or a product with
   a `batches` array (batch_number, warehouse, cost_price,
   selling_price, opening_stock_qty).
========================= */

// POST: /api/finance/product/
export const createProduct = async (productData) => {
    const response = await API.post(`${BASE}/`, productData);

    return response.data;
};

/* =========================
   UPDATE (PUT - full)
========================= */

// PUT: /api/finance/product/{id}/
export const updateProduct = async (id, productData) => {
    requireId(id);

    const response = await API.put(detailUrl(id), productData);

    return response.data;
};

/* =========================
   PATCH (partial)
========================= */

// PATCH: /api/finance/product/{id}/
export const patchProduct = async (id, productData) => {
    requireId(id);

    const response = await API.patch(detailUrl(id), productData);

    return response.data;
};

/* =========================
   DELETE
========================= */

// DELETE: /api/finance/product/{id}/
export const deleteProduct = async (id) => {
    requireId(id);

    const response = await API.delete(detailUrl(id));

    return response.data;
};

/* =========================
   EXPORT
========================= */

export default {
    fetchProducts,
    fetchProductKPI,
    fetchProductById,
    createProduct,
    updateProduct,
    patchProduct,
    deleteProduct,
};