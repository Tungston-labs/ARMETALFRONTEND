
/* ------------------------------------------------------------------
   Product form <-> API mapping

   Form state (ProductForm):
     { type, name, code, category, brand, unit, hsCode, taxRate,
       reorderLevel, batches: [{ batchNumber, costPrice, sellingPrice,
       warehouse, expiry, openingStock, currentQuantity }] }

   API (POST /api/finance/product/):
     { product_name, product_type, category, brand, unit, hsn_sac_code,
       reorder_level, tax_type, tax_rate,
       batches: [{ batch_number, warehouse, cost_price, selling_price,
                   opening_stock_qty }] }
   Services have no batches: cost_price / selling_price go on the product.
------------------------------------------------------------------- */

const isEmpty = (v) => v === null || v === undefined || v === "";

const str = (v) => (isEmpty(v) ? "" : String(v).trim());

/* "15 %" -> "15.00", "1000" -> "1000.00" */
const toDecimal = (v) => {
  const cleaned = str(v).replace(/%/g, "").trim();
  if (cleaned === "") return "";
  const n = Number(cleaned);
  return Number.isFinite(n) ? n.toFixed(2) : cleaned;
};

/* "1" -> 1, "abc" -> "abc" (ids sent as numbers when numeric) */
const toId = (v) => {
  if (isEmpty(v)) return v;
  const n = Number(v);
  return Number.isInteger(n) ? n : v;
};

/* Only add keys that actually have a value */
const setIf = (target, key, value) => {
  if (!isEmpty(value) && value !== "") target[key] = value;
};

/* ------------------------------------------------------------------
   Form -> API payload
------------------------------------------------------------------- */
export const buildProductPayload = (form, { isEdit = false } = {}) => {
  const isService = form.type === "service";

  const payload = {
    product_name: str(form.name),
    product_type: form.type,
    unit: form.unit,
    tax_type: "vat",
  };

  setIf(payload, "code", str(form.code));
  setIf(payload, "category", toId(form.category));
  setIf(payload, "brand", str(form.brand));
  setIf(payload, "hsn_sac_code", str(form.hsCode));
  setIf(payload, "tax_rate", toDecimal(form.taxRate));

  if (!isEmpty(form.reorderLevel) && form.reorderLevel !== "") {
    payload.reorder_level = Number(form.reorderLevel);
  }

  const batches = form.batches || [];

  /* Service: one price row, stored on the product itself */
  if (isService) {
    const row = batches[0] || {};
    setIf(payload, "cost_price", toDecimal(row.costPrice));
    setIf(payload, "selling_price", toDecimal(row.sellingPrice));
    return payload;
  }

  /* Product: one object per batch */
  const mapped = batches.map((b) => {
    const batch = {
      batch_number: str(b.batchNumber),
      warehouse: toId(b.warehouse),
      cost_price: toDecimal(b.costPrice),
      selling_price: toDecimal(b.sellingPrice),
      opening_stock_qty: toDecimal(b.openingStock),
    };
    setIf(batch, "expiry_date", str(b.expiry));
    return batch;
  });

  /* On edit, only new batches are passed in; skip the key when there are none */
  if (!isEdit || mapped.length > 0) {
    payload.batches = mapped;
  }

  return payload;
};

/* ------------------------------------------------------------------
   API product -> form state (edit mode)
------------------------------------------------------------------- */
const EMPTY_BATCH = {
  batchNumber: "",
  costPrice: "",
  sellingPrice: "",
  warehouse: "",
  expiry: "",
  openingStock: "",
  currentQuantity: "",
  isNew: true,
};

export const mapProductToForm = (d = {}) => {
  const type = d.product_type ?? d.type ?? "";

  const product = {
    type,
    name: d.product_name ?? d.name ?? "",
    code: d.code ?? d.product_code ?? "",
    category: d.category?.id ?? d.category ?? "",
    brand: d.brand ?? "",
    unit: d.unit ?? "",
    hsCode: d.hsn_sac_code ?? d.hs_code ?? d.hsCode ?? "",
    taxRate: d.tax_rate ?? d.taxRate ?? "",
    reorderLevel: d.reorder_level ?? d.reorderLevel ?? "",
  };

  /* Service: a single editable price row built from the product itself */
  if (type === "service") {
    return {
      product,
      batches: [
        {
          ...EMPTY_BATCH,
          costPrice: d.cost_price ?? "",
          sellingPrice: d.selling_price ?? "",
        },
      ],
    };
  }

  /* Product: existing batches are locked (isNew: false) */
  const batches = (d.batches || []).map((b) => ({
    batchNumber: b.batch_number ?? b.batchNumber ?? "",
    costPrice: b.cost_price ?? b.costPrice ?? "",
    sellingPrice: b.selling_price ?? b.sellingPrice ?? "",
    warehouse: b.warehouse?.id ?? b.warehouse ?? "",
    expiry: b.expiry_date ?? b.expiry ?? "",
    openingStock:
      b.opening_stock_qty ?? b.opening_stock ?? b.openingStock ?? "",
    currentQuantity:
    b.current_stock ?? b.current_quantity ?? b.quantity ?? b.currentQuantity ?? "",
    isNew: false,
  }));

  return { product, batches };
};

/* ------------------------------------------------------------------
   API error -> readable text (one issue per line)
   Handles: "text", { detail }, { field: ["msg"] },
            { batches: [{ batch_number: ["msg"] }, {}] }
------------------------------------------------------------------- */
const prettyKey = (key) => {
  const text = String(key).replace(/_/g, " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
};

const flatten = (value, label, lines) => {
  if (isEmpty(value)) return;

  if (typeof value === "string" || typeof value === "number") {
    lines.push(label ? `${label}: ${value}` : String(value));
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      if (typeof item === "object" && item !== null) {
        /* array of objects (e.g. batches): label each by position */
        const itemLabel = label ? `${label} ${index + 1}` : `Item ${index + 1}`;
        flatten(item, itemLabel, lines);
      } else {
        flatten(item, label, lines);
      }
    });
    return;
  }

  if (typeof value === "object") {
    Object.entries(value).forEach(([key, val]) => {
      if (key === "detail" || key === "message" || key === "non_field_errors") {
        flatten(val, label, lines);
      } else {
        flatten(val, label ? `${label} - ${prettyKey(key)}` : prettyKey(key), lines);
      }
    });
  }
};

export const formatProductError = (error) => {
  if (!error) return "";
  if (typeof error === "string") return error;

  const lines = [];
  flatten(error, "", lines);

  return lines.length ? lines.join("\n") : "Something went wrong.";
};