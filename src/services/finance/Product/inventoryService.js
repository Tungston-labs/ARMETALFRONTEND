import API from "../../api";

const BASE = "/finance/inventory";

/* =====================================================
   HELPERS
===================================================== */

const isEmpty = (v) => v === null || v === undefined || v === "";

const requireId = (id, label = "ID") => {
  if (isEmpty(id)) throw new Error(`${label} is required`);
};

const adjustmentUrl = (id) =>
  `${BASE}/adjustments/${encodeURIComponent(id)}/`;

const optionsUrl = (productId) =>
  `${BASE}/adjustments/products/${encodeURIComponent(productId)}/options/`;

/* Drops empty values so they don't reach the query string */
const cleanParams = (params = {}) =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => !isEmpty(value)),
  );

/* 12, "12", { id: 12 }, { value: 12 }, [12] -> 12 */
const toPk = (value) => {
  if (Array.isArray(value)) return toPk(value[0]);

  if (value && typeof value === "object") {
    return toPk(value.id ?? value.value ?? value.pk ?? "");
  }

  if (isEmpty(value)) return "";

  const text = String(value).trim();
  return /^-?\d+$/.test(text) ? Number(text) : text;
};

/*
  Inventory list rows are { id: 15, product: 8, warehouse: 12 }:
  `id` is the inventory record, `product` is the real product id.
*/
const toProductPk = (value) => {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return toPk(value.product_id ?? value.productId ?? value.product ?? value.id);
  }
  return toPk(value);
};

/* =====================================================
   BUILD PAYLOAD
   current_stock / adjusted_stock are NOT sent: the backend
   calculates them and treats them as read-only.
===================================================== */

const buildAdjustmentPayload = (payload = {}) => {
  const mapped = {
    adjustment_number:
      payload.adjustmentNumber ?? payload.adjustment_number ?? "",
    adjustment_date: payload.adjustmentDate ?? payload.adjustment_date ?? "",
    product: toProductPk(payload.product ?? payload.product_id),
    warehouse: toPk(payload.warehouse ?? payload.warehouse_id),
    batch: toPk(payload.batch ?? payload.batch_id),
    adjustment_type: payload.adjustmentType ?? payload.adjustment_type ?? "",
    adjustment_quantity:
      payload.adjustmentQuantity ?? payload.adjustment_quantity ?? "",
    reason: payload.reason ?? "",
    reference_document:
      payload.referenceDocument ?? payload.reference_document ?? "",
    note: payload.note ?? "",
  };

  // Empty strings fail DRF validation (dates, ids), so drop them
  return cleanParams(mapped);
};

/* JSON, or multipart when a file is attached */
const buildRequest = (payload = {}) => {
  const body = buildAdjustmentPayload(payload);

  if (!(payload.attachment instanceof File)) {
    return { data: body, config: undefined };
  }

  const formData = new FormData();
  Object.entries(body).forEach(([key, value]) =>
    formData.append(key, String(value)),
  );
  formData.append("attachment", payload.attachment);

  return {
    data: formData,
    config: { headers: { "Content-Type": "multipart/form-data" } },
  };
};

/* =====================================================
   INVENTORY LIST
   Supported params: page, page_size, search, category,
   warehouse, stock_status
   Response also carries pagination + KPI fields.
===================================================== */

// GET: /api/finance/inventory/
export const fetchInventory = async (params = {}) => {
  const response = await API.get(`${BASE}/`, {
    params: cleanParams(params),
  });

  return response.data;
};

/* =====================================================
   KPI
===================================================== */

// GET: /api/finance/inventory/kpi/
export const fetchInventoryKPI = async () => {
  const response = await API.get(`${BASE}/kpi/`);

  return response.data;
};

/* =====================================================
   STOCK ADJUSTMENTS: LIST
===================================================== */

// GET: /api/finance/inventory/adjustments/
export const fetchAdjustments = async (params = {}) => {
  const response = await API.get(`${BASE}/adjustments/`, {
    params: cleanParams(params),
  });

  return response.data;
};

/* =====================================================
   STOCK ADJUSTMENTS: WAREHOUSE / BATCH OPTIONS
   product only         -> { warehouses, batches: [], batch_required }
   product + warehouse  -> same, plus that warehouse's active batches
===================================================== */

// GET: /api/finance/inventory/adjustments/products/{productId}/options/
export const fetchAdjustmentOptions = async (productId, warehouse) => {
  requireId(productId, "Product ID");

  const response = await API.get(optionsUrl(productId), {
    params: cleanParams({ warehouse }),
  });

  return response.data;
};

/* =====================================================
   STOCK ADJUSTMENTS: CREATE
===================================================== */

// POST: /api/finance/inventory/adjustments/
export const createAdjustment = async (payload = {}) => {
  const { data, config } = buildRequest(payload);

  const response = await API.post(`${BASE}/adjustments/`, data, config);

  return response.data;
};

/* =====================================================
   STOCK ADJUSTMENTS: DETAIL
===================================================== */

// GET: /api/finance/inventory/adjustments/{id}/
export const fetchAdjustmentById = async (id) => {
  requireId(id, "Stock adjustment ID");

  const response = await API.get(adjustmentUrl(id));

  return response.data;
};

/*
  The backend detail view is READ-ONLY (GET only), so update, patch
  and delete return 405 today. Adjustments are an audit log.
  Kept so existing imports keep working; avoid using them in the UI.
*/

// PUT: /api/finance/inventory/adjustments/{id}/
export const updateAdjustment = async (id, payload = {}) => {
  requireId(id, "Stock adjustment ID");

  const { data, config } = buildRequest(payload);

  const response = await API.put(adjustmentUrl(id), data, config);

  return response.data;
};

// PATCH: /api/finance/inventory/adjustments/{id}/
export const patchAdjustment = async (id, payload = {}) => {
  requireId(id, "Stock adjustment ID");

  const { data, config } = buildRequest(payload);

  const response = await API.patch(adjustmentUrl(id), data, config);

  return response.data;
};

// DELETE: /api/finance/inventory/adjustments/{id}/
export const deleteAdjustment = async (id) => {
  requireId(id, "Stock adjustment ID");

  const response = await API.delete(adjustmentUrl(id));

  return response.data;
};

/* =====================================================
   EXPORT
   Default export keeps the old `inventoryService.xxx` calls working.
===================================================== */

export default {
  fetchInventory,
  fetchInventoryKPI,
  fetchAdjustments,
  fetchAdjustmentOptions,
  createAdjustment,
  fetchAdjustmentById,
  updateAdjustment,
  patchAdjustment,
  deleteAdjustment,
  buildAdjustmentPayload,
};