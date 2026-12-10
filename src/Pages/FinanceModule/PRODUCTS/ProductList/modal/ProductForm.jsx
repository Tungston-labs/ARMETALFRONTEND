import React, { useState, useEffect, useMemo } from "react";
import { PiPlus, PiFloppyDisk, PiCaretDown } from "react-icons/pi";
import {
  Page, SectionTitle, Card, Grid, Field, Label, Required,
  Input, Select, SelectWrapper, SelectIcon,
  BatchRow, AddButton, RemoveButton, Actions, CancelButton, SaveButton,
} from "./Styles";
import ReusableHeader from "../../../../../Components/ReusableTable/ReusableHeader";
import { mapProductToForm } from "./productFormMapper";

const basicFields = [
  {
    name: "type", label: "Type", component: "select", required: true,
    placeholder: "Select type",
    options: [
      { label: "Product", value: "product" },
      { label: "Service", value: "service" },
    ],
  },
  { name: "name", label: "Product Name", required: true },
  { name: "code", label: "Product Code", readOnly: true, placeholder: "Auto-generated" },
  {
    name: "category", label: "Category", component: "select", required: true,
    placeholder: "Select category",
    options: [],
  },
  { name: "brand", label: "Brand", placeholder: "DBB" },
  {
    name: "unit",
    label: "Unit",
    component: "select",
    required: true,
    placeholder: "Select unit",
    options: [
      { label: "Piece (PCS)", value: "PCS" },
      { label: "Box", value: "Box" },
      { label: "Pack", value: "Pack" },
      { label: "Month", value: "Month" },
      { label: "Project", value: "Project" },
      { label: "Set", value: "Set" },
      { label: "Kilogram (Kg)", value: "Kg" },
      { label: "Meter", value: "Meter" },
      { label: "Other", value: "Other" },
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
  { name: "costPrice", label: "Cost Price (SAR)", type: "number", min: 0, step: "0.01", placeholder: "1000", required: true },
  { name: "sellingPrice", label: "Selling Price", type: "number", min: 0, step: "0.01", placeholder: "1500", required: true },
  {
    name: "warehouse", label: "Warehouse", component: "select", required: true,
    placeholder: "Select warehouse",
    options: [],
  },
  { name: "expiry", label: "Expiry (Optional)", type: "date" },
  { name: "openingStock", label: "Opening Stock Quantity", type: "number", min: 0, placeholder: "100", required: true },
{ name: "currentQuantity", label: "Current Quantity", type: "number", readOnly: true, editOnly: true },];

/* A service has no batches, just one price row */
const SERVICE_PRICE_FIELDS = ["costPrice", "sellingPrice"];

/* ------------------------------------------------------------------
   isNew = true  -> editable row (new batch)
   isNew = false -> existing batch from the server (locked in edit mode)
------------------------------------------------------------------- */
const buildEmpty = (fields) =>
  fields.reduce((acc, f) => ({ ...acc, [f.name]: "" }), {});

const emptyBatch = { ...buildEmpty(batchFields), isNew: true };
const initialProduct = buildEmpty(basicFields);

/* ------------------------------------------------------------------
   One reusable field renderer (label + input/select)
------------------------------------------------------------------- */
const FormField = ({ field, value, onChange, id, small, disabled }) => {
  const {
    name, label, component, required, options = [], placeholder, span,
    editOnly, // eslint-disable-line no-unused-vars
    ...rest
  } = field;

  return (
    <Field $span={span}>
      <Label htmlFor={id} $small={small}>
        {label}
        {required && <Required>*</Required>}
      </Label>

      {component === "select" ? (
        <SelectWrapper>
          <Select
            id={id} name={name} value={value ?? ""} onChange={onChange}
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
          value={value ?? ""}
          onChange={onChange}
          placeholder={placeholder}
          required={required}
          disabled={disabled}
          {...rest}  /* type, min, step, readOnly */
        />
      )}
    </Field>
  );
};

/* ------------------------------------------------------------------ */

export default function ProductForm({
  mode = "add",             // "add" | "edit"
  initialData = null,       // API product when editing
  loading = false,
  error = "",               // formatted API error text
  categoryOptions = [],     // [{ label, value }]
  warehouseOptions = [],    // [{ label, value }]
  onSave,
  onCancel,
}) {
  const isEdit = mode === "edit";

  const [product, setProduct] = useState(initialProduct);
  // Edit mode starts with no rows; the load effect fills existing batches,
  // and "Add New" appends editable ones.
  const [batches, setBatches] = useState(isEdit ? [] : [{ ...emptyBatch }]);

  // Edit mode: fill the form from the API product (mapper does the conversion)
  useEffect(() => {
    if (isEdit && initialData) {
      const form = mapProductToForm(initialData);
      setProduct({ ...initialProduct, ...form.product });
      setBatches(form.batches); // no empty fallback row
    }
  }, [isEdit, initialData]);

  const isService = product.type === "service";

  // Inject the real dropdown options into the field configs
  const basicFieldList = useMemo(
    () =>
      basicFields.map((f) => {
        if (f.name === "category") return { ...f, options: categoryOptions };
        if (f.name === "type") return { ...f, disabled: isEdit }; // type is fixed once created
        return f;
      }),
    [categoryOptions, isEdit],
  );

  const batchFieldList = useMemo(() => {
    let list = batchFields.map((f) =>
      f.name === "warehouse" ? { ...f, options: warehouseOptions } : f,
    );

    if (isService) {
      return list.filter((f) => SERVICE_PRICE_FIELDS.includes(f.name));
    }
    if (!isEdit) {
      list = list.filter((f) => !f.editOnly); // no current quantity when adding
    }
    return list;
  }, [warehouseOptions, isService, isEdit]);

  const handleProductChange = (e) =>
    setProduct((p) => ({ ...p, [e.target.name]: e.target.value }));

  const handleBatchChange = (index, e) => {
    const { name, value } = e.target;
    setBatches((list) =>
      list.map((b, i) => (i === index ? { ...b, [name]: value } : b)),
    );
  };

  // Product edit mode only
  const addBatch = () => setBatches((list) => [...list, { ...emptyBatch }]);

  // Only unsaved (new) rows can be removed
  const removeBatch = (index) =>
    setBatches((list) => list.filter((_, i) => i !== index));

  const handleSubmit = (e) => {
    e.preventDefault();

    const clean = ({ isNew, ...batch }) => batch;

    let batchesToSend;
    if (isService) {
      batchesToSend = [clean(batches[0] || emptyBatch)]; // single price row
    } else if (isEdit) {
      batchesToSend = batches.filter((b) => b.isNew).map(clean); // new batches only
    } else {
      batchesToSend = batches.map(clean);
    }

    onSave?.({ ...product, batches: batchesToSend });
  };

  // Service: only one row
  const visibleBatches = isService ? batches.slice(0, 1) : batches;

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
          {basicFieldList.map(({ disabled, ...field }) => (
            <FormField
              key={field.name}
              id={field.name}
              field={field}
              value={product[field.name]}
              onChange={handleProductChange}
              disabled={disabled}
            />
          ))}
        </Grid>
      </Card>

      {/* ---------- Batch / price information ---------- */}
      <SectionTitle>{isService ? "Price Information" : "Batch Information"}</SectionTitle>
      <Card>
        {visibleBatches.map((batch, i) => {
          // current quantity is meaningless for a batch that doesn't exist yet
          const rowFields = batchFieldList.filter(
            (f) => !(f.name === "currentQuantity" && batch.isNew),
          );
          const cols = isService ? 4 : rowFields.length;

         return (
  <BatchRow key={i}>
    <Grid $cols={cols} $gap="14px 16px">
      {rowFields.map((field) => (
        <FormField
          key={field.name}
          id={`${field.name}-${i}`}
          field={field}
          value={batch[field.name]}
          onChange={(e) => handleBatchChange(i, e)}
          disabled={!batch.isNew || field.readOnly}
          small
        />
      ))}
    </Grid>

    {isEdit && !isService && batch.isNew && (
      <div style={{ marginTop: 8, textAlign: "right" }}>
        <RemoveButton type="button" onClick={() => removeBatch(i)}>
          Remove
        </RemoveButton>
      </div>
    )}
  </BatchRow>
);
         
        })}

        {/* "Add New" only for products being edited; adding allows a single batch */}
        {isEdit && !isService && (
          <AddButton type="button" onClick={addBatch}>
            <PiPlus /> Add New
          </AddButton>
        )}
      </Card>

      {/* ---------- API errors ---------- */}
      {error && (
        <div
          role="alert"
          style={{
            margin: "16px 0",
            padding: 15,
            borderRadius: 6,
            background: "#FDEAEA",
            color: "#D64545",
            fontSize: 13,
            whiteSpace: "pre-line",
          }}
        >
          {error}
        </div>
      )}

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