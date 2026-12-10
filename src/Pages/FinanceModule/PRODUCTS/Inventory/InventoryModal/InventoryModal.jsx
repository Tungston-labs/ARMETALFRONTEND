import React, { useEffect, useState } from "react";
import { FiSave, FiUpload } from "react-icons/fi";

import {
  Overlay,
  ModalContainer,
  Header,
  Title,
  Description,
  Form,
  FormGrid,
  Field,
  Label,
  RequiredStar,
  ErrorText,
  Input,
  Select,
  UnitInput,
  UnitText,
  AttachmentWrapper,
  AttachmentInput,
  UploadLabel,
  HiddenFileInput,
  ButtonGroup,
  CancelButton,
  SaveButton,
} from "./InventoryModal.style";

const DEFAULT_FORM_DATA = {
  adjustmentNumber: "",
  product: "",
  warehouse: "",
  batch: "",
  adjustmentType: "Reduce Stock",
  reason: "Damaged Goods",
  adjustmentDate: "",
  currentStock: "",
  adjustmentQuantity: "",
  adjustedStock: "",
  note: "",
  attachment: null,
};

/* =======================================================
   HELPERS
======================================================= */

const calculateAdjustedStock = (
  currentStock,
  adjustmentQuantity,
  adjustmentType,
) => {
  if (
    currentStock === "" ||
    currentStock === null ||
    adjustmentQuantity === "" ||
    adjustmentQuantity === null
  ) {
    return "";
  }

  const current = Number(currentStock);
  const quantity = Number(adjustmentQuantity);

  if (!Number.isFinite(current) || !Number.isFinite(quantity)) {
    return "";
  }

  return adjustmentType === "Add Stock" ? current + quantity : current - quantity;
};

/* Batch shape from the API: { id, batch_number, warehouse, current_stock, ... } */
const batchId = (b) => b.id ?? b.value;
const batchLabel = (b) => b.batch_number ?? b.batchNumber ?? b.label;
const batchWarehouse = (b) => b.warehouse?.id ?? b.warehouse;
const batchStock = (b) =>
  b.current_stock ?? b.currentStock ?? b.current_quantity ?? 0;

const sameId = (a, b) => String(a) === String(b);

/* =======================================================
   VALIDATION (single source of truth)
======================================================= */

const validateForm = (data, { batchRequired }) => {
  const errors = {};

  if (!data.product) errors.product = "Product is required";
  if (!data.warehouse) errors.warehouse = "Warehouse is required";
  if (batchRequired && !data.batch) errors.batch = "Batch is required";
  if (!data.adjustmentType) {
    errors.adjustmentType = "Adjustment type is required";
  }

  const current = Number(data.currentStock);
  const quantity = Number(data.adjustmentQuantity);

  if (data.adjustmentQuantity === "" || data.adjustmentQuantity === null) {
    errors.adjustmentQuantity = "Quantity is required";
  } else if (!Number.isFinite(quantity) || quantity <= 0) {
    errors.adjustmentQuantity = "Quantity must be greater than 0";
  } else if (
    data.adjustmentType === "Reduce Stock" &&
    Number.isFinite(current) &&
    quantity > current
  ) {
    errors.adjustmentQuantity = "Quantity cannot exceed current stock";
  }

  if (data.currentStock === "" || !Number.isFinite(current) || current < 0) {
    errors.currentStock = "Select a batch to load the current stock";
  }

  return errors;
};

/* =======================================================
   COMPONENT
======================================================= */

const StockAdjustmentModal = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  isEdit = false,
  submitting = false,
  warehouses = [],
  products = [], // each product should carry its `batches` array
}) => {
  const [formData, setFormData] = useState({
    ...DEFAULT_FORM_DATA,
    ...(initialData || {}),
  });

  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    setFormData({
      ...DEFAULT_FORM_DATA,
      ...(initialData || {}),
    });

    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData?.id]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, submitting]);

  /* ---------- dependent options ---------- */

  const selectedProduct = products.find((p) =>
    sameId(p.id ?? p.value, formData.product),
  );

  const productBatches = selectedProduct?.batches || [];

  /* Warehouses that hold this product (all warehouses if it has no batches) */
  const warehouseOptions = selectedProduct && productBatches.length
    ? warehouses.filter((w) =>
        productBatches.some((b) =>
          sameId(batchWarehouse(b), w.id ?? w.value),
        ),
      )
    : warehouses;

  /* Batches of this product in the chosen warehouse */
  const batchOptions = productBatches.filter((b) =>
    sameId(batchWarehouse(b), formData.warehouse),
  );

  const batchRequired = productBatches.length > 0;

  const unit = selectedProduct?.unit || "PCS";

  /* ---------- handlers ---------- */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {
      const updated = { ...previous, [name]: value };

      if (name === "product") {
        // a new product invalidates everything below it
        updated.warehouse = "";
        updated.batch = "";
        updated.currentStock = "";
        updated.adjustedStock = "";
      } else if (name === "warehouse") {
        updated.batch = "";
        updated.currentStock = "";
        updated.adjustedStock = "";
      } else if (name === "batch") {
        const selected = productBatches.find((b) => sameId(batchId(b), value));
        updated.currentStock = selected ? Number(batchStock(selected)) || 0 : "";
        updated.adjustedStock = calculateAdjustedStock(
          updated.currentStock,
          updated.adjustmentQuantity,
          updated.adjustmentType,
        );
      } else if (name === "adjustmentQuantity" || name === "adjustmentType") {
        updated.adjustedStock = calculateAdjustedStock(
          updated.currentStock,
          updated.adjustmentQuantity,
          updated.adjustmentType,
        );
      }

      return updated;
    });

    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];

      if (name === "product") {
        delete next.warehouse;
        delete next.batch;
        delete next.currentStock;
        delete next.adjustmentQuantity;
      } else if (name === "warehouse") {
        delete next.batch;
        delete next.currentStock;
        delete next.adjustmentQuantity;
      } else if (name === "batch") {
        delete next.currentStock;
        delete next.adjustmentQuantity;
      } else if (name === "adjustmentType") {
        delete next.adjustmentQuantity;
      }

      return next;
    });
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setFormData((previous) => ({ ...previous, attachment: file }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!onSubmit || submitting) return;

    const validationErrors = validateForm(formData, { batchRequired });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit(formData);
  };

  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget && !submitting) onClose();
  };

  if (!isOpen) return null;

  return (
    <Overlay onClick={handleOverlayClick}>
      <ModalContainer
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-adjustment-modal-title"
      >
        <Header>
          <Title id="stock-adjustment-modal-title">Stock Adjustment</Title>

          <Description>
            Adjust the available stock quantity for a product batch in a
            specific warehouse.
          </Description>
        </Header>

        <Form onSubmit={handleSubmit} noValidate>
          <FormGrid>
            {/* 1. PRODUCT * */}
            <Field>
              <Label htmlFor="product">
                PRODUCT<RequiredStar>*</RequiredStar>
              </Label>

              <Select
                id="product"
                name="product"
                value={formData.product ?? ""}
                onChange={handleChange}
                disabled={submitting}
                $hasError={Boolean(errors.product)}
              >
                <option value="">Select</option>

                {products.map((product) => (
                  <option
                    key={product.id ?? product.value}
                    value={product.id ?? product.value}
                  >
                    {product.name ?? product.label}
                  </option>
                ))}
              </Select>

              {errors.product && <ErrorText>{errors.product}</ErrorText>}
            </Field>

            {/* 2. WAREHOUSE * */}
            <Field>
              <Label htmlFor="warehouse">
                WAREHOUSE<RequiredStar>*</RequiredStar>
              </Label>

              <Select
                id="warehouse"
                name="warehouse"
                value={formData.warehouse ?? ""}
                onChange={handleChange}
                disabled={submitting || !formData.product}
                $hasError={Boolean(errors.warehouse)}
              >
                <option value="">
                  {formData.product ? "Select" : "Select product first"}
                </option>

                {warehouseOptions.map((warehouse) => (
                  <option
                    key={warehouse.id ?? warehouse.value}
                    value={warehouse.id ?? warehouse.value}
                  >
                    {warehouse.name ?? warehouse.label ?? warehouse.warehouse_name}
                  </option>
                ))}
              </Select>

              {errors.warehouse && <ErrorText>{errors.warehouse}</ErrorText>}
            </Field>

            {/* 3. BATCH * */}
            <Field>
              <Label htmlFor="batch">
                BATCH{batchRequired && <RequiredStar>*</RequiredStar>}
              </Label>

              <Select
                id="batch"
                name="batch"
                value={formData.batch ?? ""}
                onChange={handleChange}
                disabled={submitting || !formData.warehouse}
                $hasError={Boolean(errors.batch)}
              >
                <option value="">
                  {formData.warehouse ? "Select batch" : "Select warehouse first"}
                </option>

                {batchOptions.map((b) => (
                  <option key={batchId(b)} value={batchId(b)}>
                    {batchLabel(b)} (Stock: {batchStock(b)})
                  </option>
                ))}
              </Select>

              {errors.batch && <ErrorText>{errors.batch}</ErrorText>}
            </Field>

            {/* ADJUSTMENT TYPE * */}
            <Field>
  <Label htmlFor="adjustmentType">
    ADJUSTMENT TYPE<RequiredStar>*</RequiredStar>
  </Label>

  <Select
    id="adjustmentType"
    name="adjustmentType"
    value={formData.adjustmentType ?? ""}
    onChange={handleChange}
    disabled={submitting}
    $hasError={Boolean(errors.adjustmentType)}
  >
    <option value="">Select Adjustment Type</option>
    <option value="add_stock">Add Stock</option>
    <option value="reduce_stock">Reduce Stock</option>
    <option value="remove_stock">Remove Stock</option>
    <option value="set_exact_quantity">Set Exact Quantity</option>
    <option value="addition">Addition (+)</option>
    <option value="subtraction">Subtraction (-)</option>
  </Select>

  {errors.adjustmentType && (
    <ErrorText>{errors.adjustmentType}</ErrorText>
  )}
</Field>

            {/* REASON */}
           <Field>
  <Label htmlFor="reason">REASON</Label>

  <Select
    id="reason"
    name="reason"
    value={formData.reason ?? ""}
    onChange={handleChange}
    disabled={submitting}
  >
    <option value="">Select Reason</option>
    <option value="damaged">Damaged / Defective Stock</option>
    <option value="inventory_count">Inventory Count Reconciliation</option>
    <option value="theft">Stolen / Lost Items</option>
    <option value="correction">Data Entry Correction</option>
    <option value="return">Customer / Supplier Return</option>
    <option value="New Stock Received">New Stock Received</option>
    <option value="Other">Other</option>
  </Select>
</Field>

            {/* ADJUSTMENT DATE */}
            <Field>
              <Label htmlFor="adjustmentDate">ADJUSTMENT DATE</Label>

              <Input
                id="adjustmentDate"
                name="adjustmentDate"
                type="date"
                value={formData.adjustmentDate ?? ""}
                onChange={handleChange}
                disabled={submitting}
              />
            </Field>

            {/* CURRENT STOCK (from the selected batch, read-only) */}
            <Field>
              <Label htmlFor="currentStock">CURRENT STOCK</Label>

              <UnitInput>
                <Input
                  id="currentStock"
                  name="currentStock"
                  type="number"
                  value={formData.currentStock ?? ""}
                  placeholder="Select a batch"
                  readOnly
                  disabled
                  $hasError={Boolean(errors.currentStock)}
                />

                <UnitText>{unit}</UnitText>
              </UnitInput>

              {errors.currentStock && (
                <ErrorText>{errors.currentStock}</ErrorText>
              )}
            </Field>

            {/* ADJUSTMENT QUANTITY * */}
            <Field>
              <Label htmlFor="adjustmentQuantity">
                ADJUSTMENT QUANTITY<RequiredStar>*</RequiredStar>
              </Label>

              <UnitInput>
                <Input
                  id="adjustmentQuantity"
                  name="adjustmentQuantity"
                  type="number"
                  min="0"
                  step="any"
                  value={formData.adjustmentQuantity ?? ""}
                  onChange={handleChange}
                  placeholder="05"
                  disabled={submitting}
                  $hasError={Boolean(errors.adjustmentQuantity)}
                />

                <UnitText>{unit}</UnitText>
              </UnitInput>

              {errors.adjustmentQuantity && (
                <ErrorText>{errors.adjustmentQuantity}</ErrorText>
              )}
            </Field>

            {/* ADJUSTED STOCK (calculated, read-only) */}
            <Field>
              <Label htmlFor="adjustedStock">ADJUSTED STOCK</Label>

              <UnitInput>
                <Input
                  id="adjustedStock"
                  name="adjustedStock"
                  type="number"
                  value={formData.adjustedStock ?? ""}
                  placeholder="Calculated automatically"
                  readOnly
                  disabled
                />

                <UnitText>{unit}</UnitText>
              </UnitInput>
            </Field>

            {/* NOTE */}
            <Field>
              <Label htmlFor="note">NOTE</Label>

              <Select
                id="note"
                name="note"
                value={formData.note ?? ""}
                onChange={handleChange}
                disabled={submitting}
              >
                <option value="">Select Note</option>
                <option value="Damaged Goods">Damaged Goods</option>
                <option value="Returned Stock">Returned Stock</option>
                <option value="Lost/Missing">Lost/Missing</option>
                <option value="New Stock Received">New Stock Received</option>
                <option value="Others">Others</option>
              </Select>
            </Field>

            {/* ATTACHMENT */}
            {/* <Field>
              <Label htmlFor="attachment">ATTACHMENT</Label>

              <AttachmentWrapper>
                <AttachmentInput
                  type="text"
                  value={
                    formData.attachment?.name ||
                    initialData?.attachmentName ||
                    "-"
                  }
                  placeholder="-"
                  readOnly
                  aria-label="Selected attachment"
                />

                <UploadLabel htmlFor="attachment">
                  <FiUpload size={14} />
                </UploadLabel>

                <HiddenFileInput
                  id="attachment"
                  name="attachment"
                  type="file"
                  onChange={handleFileChange}
                  disabled={submitting}
                />
              </AttachmentWrapper>
            </Field> */}
          </FormGrid>

          <ButtonGroup>
            <CancelButton type="button" onClick={onClose} disabled={submitting}>
              CANCEL
            </CancelButton>

            <SaveButton type="submit" disabled={submitting}>
              <FiSave size={13} />

              {submitting
                ? "SAVING..."
                : isEdit
                  ? "UPDATE ADJUSTMENT"
                  : "SAVE ADJUSTMENT"}
            </SaveButton>
          </ButtonGroup>
        </Form>
      </ModalContainer>
    </Overlay>
  );
};

export default StockAdjustmentModal;