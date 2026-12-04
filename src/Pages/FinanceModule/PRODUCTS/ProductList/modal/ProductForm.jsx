import React, { useState, useEffect } from "react";
import { PiPlus, PiFloppyDisk, PiCaretDown } from "react-icons/pi";
import {
  Page, SectionTitle, Card, Grid, Field, Label, Required,
  Input, Select, SelectWrapper, SelectIcon,
  AddButton, Actions, CancelButton, SaveButton,
} from "./Styles";
import ReusableHeader from "../../../../../Components/ReusableTable/ReusableHeader";

/* ------------------------------------------------------------------
   Field configs – add / remove / reorder fields here only
   component: "input" (default) | "select"
------------------------------------------------------------------- */
const basicFields = [
  {
    name: "type", label: "Type", component: "select", required: true,
    placeholder: "Product",
    options: [
      { label: "Product", value: "product" },
      { label: "Service", value: "service" },
    ],
  },
  { name: "name", label: "Product Name", required: true },
  { name: "code", label: "Product Code", readOnly: true },
  {
    name: "category", label: "Category", component: "select", required: true,
    placeholder: "Hardware",
    options: [
      { label: "Hardware", value: "hardware" },
      { label: "Software", value: "software" },
    ],
  },
  { name: "brand", label: "Brand", placeholder: "DBB" },
  {
    name: "unit", label: "Unit", component: "select", required: true,
    placeholder: "Piece",
    options: [
      { label: "Piece", value: "piece" },
      { label: "Box", value: "box" },
      { label: "Kg", value: "kg" },
    ],
  },
  { name: "hsCode", label: "HS Code", placeholder: "65498465" },
  { name: "taxRate", label: "Tax Rate (%)", placeholder: "15 %", required: true },
  {
    name: "reorderLevel", label: "Reorder Level", type: "number", min: 0,
    placeholder: "10", required: true, span: 2,
  },
];

const batchFields = [
  { name: "batchNumber", label: "Batch Number", placeholder: "BATCH001", required: true },
  { name: "costPrice", label: "Cost Price (SAR)", type: "number", min: 0, placeholder: "1000", required: true },
  { name: "sellingPrice", label: "Selling Price", type: "number", min: 0, placeholder: "1500", required: true },
  {
    name: "warehouse", label: "Warehouse", component: "select", required: true,
    placeholder: "Ware House 1",
    options: [
      { label: "Ware House 1", value: "wh1" },
      { label: "Ware House 2", value: "wh2" },
    ],
  },
  { name: "expiry", label: "Expiry (Optional)", placeholder: "DD/MM/YYYY" },
  { name: "openingStock", label: "Opening Stock Quantity", type: "number", min: 0, placeholder: "100", required: true },
  { name: "currentQuantity", label: "Current Quantity", type: "number", min: 0, placeholder: "100", required: true },
];

/* ------------------------------------------------------------------
   Initial values are built from the configs
   isNew = true  -> editable row (new batch)
   isNew = false -> existing batch from the server (locked in edit mode)
------------------------------------------------------------------- */
const buildEmpty = (fields) =>
  fields.reduce((acc, f) => ({ ...acc, [f.name]: "" }), {});

const emptyBatch = { ...buildEmpty(batchFields), isNew: true };
const initialProduct = buildEmpty(basicFields);

// API row -> form state (edit mode). Change the keys if your API differs.
const toForm = (d) => ({
  product: {
    type: d.type ?? "",
    name: d.product_name ?? d.name ?? "",
    code: d.product_code ?? d.code ?? "",
    category: d.category?.id ?? d.category ?? "",
    brand: d.brand ?? "",
    unit: d.unit ?? "",
    hsCode: d.hs_code ?? d.hsCode ?? "",
    taxRate: d.tax_rate ?? d.taxRate ?? "",
    reorderLevel: d.reorder_level ?? d.reorderLevel ?? "",
  },
  batches: (d.batches || []).map((b) => ({
    batchNumber: b.batch_number ?? b.batchNumber ?? "",
    costPrice: b.cost_price ?? b.costPrice ?? "",
    sellingPrice: b.selling_price ?? b.sellingPrice ?? "",
    warehouse: b.warehouse?.id ?? b.warehouse ?? "",
    expiry: b.expiry_date ?? b.expiry ?? "",
    openingStock: b.opening_stock ?? b.openingStock ?? "",
    currentQuantity: b.current_quantity ?? b.currentQuantity ?? "",
    isNew: false,
  })),
});

/* ------------------------------------------------------------------
   One reusable field renderer (label + input/select)
------------------------------------------------------------------- */
const FormField = ({ field, value, onChange, id, small, disabled }) => {
  const { name, label, component, required, options = [], placeholder, span, ...rest } = field;

  return (
    <Field $span={span}>
      <Label htmlFor={id} $small={small}>
        {label}
        {required && <Required>*</Required>}
      </Label>

      {component === "select" ? (
        <SelectWrapper>
          <Select
            id={id} name={name} value={value} onChange={onChange}
            required={required} disabled={disabled}
          >
            <option value="" disabled>{placeholder}</option>
            {options.map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
          <SelectIcon><PiCaretDown /></SelectIcon>
        </SelectWrapper>
      ) : (
        <Input
          id={id}
          name={name}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          {...rest}  /* type, min, readOnly */
        />
      )}
    </Field>
  );
};

/* ------------------------------------------------------------------ */

export default function ProductForm({
  mode = "add",          // "add" | "edit"
  initialData = null,    // product row when editing
  loading = false,
  onSave,
  onCancel,
}) {
  const isEdit = mode === "edit";

  const [product, setProduct] = useState(initialProduct);
  const [batches, setBatches] = useState([{ ...emptyBatch }]); // add mode: one batch

  // Edit mode: fill the form with the existing product + its batches
  useEffect(() => {
    if (isEdit && initialData) {
      const form = toForm(initialData);
      setProduct(form.product);
      setBatches(form.batches);
    }
  }, [isEdit, initialData]);

  const handleProductChange = (e) =>
    setProduct((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleBatchChange = (index, e) => {
    const { name, value } = e.target;
    setBatches((list) =>
      list.map((b, i) => (i === index ? { ...b, [name]: value } : b))
    );
  };

  // only used in edit mode
  const addBatch = () => setBatches((list) => [...list, { ...emptyBatch }]);

  const handleSubmit = (e) => {
    e.preventDefault();

    const clean = ({ isNew, ...batch }) => batch;

    // add  -> the single batch
    // edit -> only the newly added batches (existing ones are not resent)
    const batchesToSend = isEdit
      ? batches.filter((b) => b.isNew).map(clean)
      : batches.map(clean);

    onSave?.({ ...product, batches: batchesToSend });
  };

  return (
    <Page onSubmit={handleSubmit}>
      <ReusableHeader
        title={isEdit ? "Edit Product" : "Add Product"}
        breadcrumbs={["Products", "Product List"]}
        showBack
        onBack={onCancel}
      />

      {/* ---------- Basic information ---------- */}
      <SectionTitle>Basic Information</SectionTitle>
      <Card>
        <Grid $cols={5}>
          {basicFields.map((field) => (
            <FormField
              key={field.name}
              id={field.name}
              field={field}
              value={product[field.name]}
              onChange={handleProductChange}
            />
          ))}
        </Grid>
      </Card>

      {/* ---------- Batch information ---------- */}
      <SectionTitle>Batch Information</SectionTitle>
      <Card>
        {batches.map((batch, i) => (
          <Grid key={i} $cols={7} $gap="14px 16px" style={{ marginBottom: 14 }}>
            {batchFields.map((field) => (
              <FormField
                key={field.name}
                id={`${field.name}-${i}`}
                field={field}
                value={batch[field.name]}
                onChange={(e) => handleBatchChange(i, e)}
                disabled={!batch.isNew}   /* existing batches are locked */
                small
              />
            ))}
          </Grid>
        ))}

        {/* Add New only while editing; adding a product allows a single batch */}
        {isEdit && (
          <AddButton type="button" onClick={addBatch}>
            <PiPlus /> Add New
          </AddButton>
        )}
      </Card>

      {/* ---------- Actions ---------- */}
      <Actions>
        <CancelButton type="button" onClick={onCancel}>Cancel</CancelButton>
        <SaveButton type="submit" disabled={loading}>
          <PiFloppyDisk />
          {loading ? "Saving..." : isEdit ? "Update Product" : "Save Product"}
        </SaveButton>
      </Actions>
    </Page>
  );
}