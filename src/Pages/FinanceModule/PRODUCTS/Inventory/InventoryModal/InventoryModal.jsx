import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { FiSave } from "react-icons/fi";

import {
  fetchAdjustmentOptions,
  clearAdjustmentOptions,
} from "../../../../../Redux/finance/Product/inventorySlice"; 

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
  ButtonGroup,
  CancelButton,
  SaveButton,
} from "./InventoryModal.style";

const DEFAULT_FORM_DATA = {
  adjustmentNumber: "",
  product: "",
  warehouse: "",
  batch: "",
  adjustmentType: "",
  reason: "",
  adjustmentDate: "",
  adjustmentQuantity: "",
  note: "",
  attachment: null,
};

/* =======================================================
   HELPERS
======================================================= */

/* Group the backend adjustment types by what they do to the stock */
const INCREASE_TYPES = ["add_stock", "addition"];
const DECREASE_TYPES = ["reduce_stock", "remove_stock", "subtraction"];
const SET_TYPES = ["set_exact_quantity"];

const toNumberOrNull = (value) => {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const calculateAdjustedStock = (current, quantity, type) => {
  if (current === null || quantity === null) return "";

  if (SET_TYPES.includes(type)) return quantity;
  if (INCREASE_TYPES.includes(type)) return current + quantity;
  if (DECREASE_TYPES.includes(type)) return current - quantity;

  return "";
};

const sameId = (a, b) => String(a) === String(b);

/* =======================================================
   VALIDATION
======================================================= */

const validateForm = (data, { batchRequired, currentStock }) => {
  const errors = {};

  if (!data.product) errors.product = "Product is required";
  if (!data.warehouse) errors.warehouse = "Warehouse is required";
  if (batchRequired && !data.batch) errors.batch = "Batch is required";
  if (!data.adjustmentType) {
    errors.adjustmentType = "Adjustment type is required";
  }

  const quantity = toNumberOrNull(data.adjustmentQuantity);
  const isSet = SET_TYPES.includes(data.adjustmentType);

  if (quantity === null) {
    errors.adjustmentQuantity = "Quantity is required";
  } else if (isSet && quantity < 0) {
    errors.adjustmentQuantity = "Quantity cannot be negative";
  } else if (!isSet && quantity <= 0) {
    errors.adjustmentQuantity = "Quantity must be greater than 0";
  } else if (
    DECREASE_TYPES.includes(data.adjustmentType) &&
    currentStock !== null &&
    quantity > currentStock
  ) {
    errors.adjustmentQuantity = "Quantity cannot exceed current stock";
  }

  // with batches, the stock comes from the chosen batch (already required above)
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
  products = [], // [{ id, name, unit }] (batches are no longer needed)
}) => {
  const dispatch = useDispatch();

  const options = useSelector((state) => state.inventory.adjustmentOptions);
  const optionsLoading = useSelector((state) => state.inventory.optionsLoading);
  const optionsError = useSelector((state) => state.inventory.optionsError);

  const [formData, setFormData] = useState({
    ...DEFAULT_FORM_DATA,
    ...(initialData || {}),
  });

  const [errors, setErrors] = useState({});

  /* ---------- reset when opened ---------- */

  useEffect(() => {
    if (!isOpen) return;

    setFormData({ ...DEFAULT_FORM_DATA, ...(initialData || {}) });
    setErrors({});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialData?.id]);

  /* ---------- Escape closes ---------- */

  useEffect(() => {
    if (!isOpen) return undefined;

    const handleEscape = (event) => {
      if (event.key === "Escape" && !submitting) onClose();
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [isOpen, onClose, submitting]);

  /* ---------- options from the backend ---------- */

  // product chosen -> load its warehouses (clear when closed or no product)
  useEffect(() => {
    if (!isOpen || !formData.product) {
      dispatch(clearAdjustmentOptions());
      return;
    }

    dispatch(fetchAdjustmentOptions({ productId: formData.product }));
  }, [dispatch, isOpen, formData.product]);

  // options in the store belong to the product shown in the form
  const optionsReady =
    options.productId !== null && sameId(options.productId, formData.product);

  const warehouseOptions = optionsReady ? options.warehouses : [];
  const batchRequired = optionsReady && options.batchRequired;

  // warehouse chosen -> load that warehouse's batches
  useEffect(() => {
    if (!isOpen || !formData.product || !formData.warehouse) return;
    if (!batchRequired) return;

    dispatch(
      fetchAdjustmentOptions({
        productId: formData.product,
        warehouse: formData.warehouse,
      }),
    );
  }, [dispatch, isOpen, formData.product, formData.warehouse, batchRequired]);

  // only batches that belong to the chosen warehouse (hides stale ones while loading)
  const batchOptions = optionsReady
    ? options.batches.filter((b) =>
        sameId(b.warehouse?.id ?? b.warehouse, formData.warehouse),
      )
    : [];

  // a product without batches has exactly one warehouse: pick it automatically
  useEffect(() => {
    if (
      optionsReady &&
      !batchRequired &&
      !formData.warehouse &&
      warehouseOptions.length === 1
    ) {
      setFormData((prev) => ({ ...prev, warehouse: warehouseOptions[0].id }));
    }
  }, [optionsReady, batchRequired, formData.warehouse, warehouseOptions]);

  /* ---------- derived stock values ---------- */

  const selectedProduct = products.find((p) =>
    sameId(p.id ?? p.value, formData.product),
  );

  const unit = selectedProduct?.unit || "PCS";

  const selectedBatch = batchOptions.find((b) => sameId(b.id, formData.batch));

  const currentStock = batchRequired
    ? toNumberOrNull(selectedBatch?.current_stock)
    : toNumberOrNull(optionsReady ? options.currentStock : null);

  const adjustedStock = calculateAdjustedStock(
    currentStock,
    toNumberOrNull(formData.adjustmentQuantity),
    formData.adjustmentType,
  );

  /* ---------- handlers ---------- */

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => {
      const updated = { ...previous, [name]: value };

      // a new product / warehouse invalidates everything below it
      if (name === "product") {
        updated.warehouse = "";
        updated.batch = "";
      } else if (name === "warehouse") {
        updated.batch = "";
      }

      return updated;
    });

    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];

      if (name === "product") {
        delete next.warehouse;
        delete next.batch;
        delete next.adjustmentQuantity;
      } else if (name === "warehouse") {
        delete next.batch;
        delete next.adjustmentQuantity;
      } else if (name === "batch" || name === "adjustmentType") {
        delete next.adjustmentQuantity;
      }

      return next;
    });
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!onSubmit || submitting) return;

    const validationErrors = validateForm(formData, {
      batchRequired,
      currentStock,
    });

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    onSubmit({
      ...formData,
      currentStock: currentStock ?? "",
      adjustedStock,
    });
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

        <Form onSubmit={handleSubmit} noValidate autoComplete="off">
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
                disabled={submitting || !formData.product || !optionsReady}
                $hasError={Boolean(errors.warehouse)}
              >
                <option value="">
                  {!formData.product
                    ? "Select product first"
                    : !optionsReady && optionsLoading
                      ? "Loading..."
                      : "Select warehouse"}
                </option>

                {warehouseOptions.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.warehouse_name}
                    {w.code ? ` (${w.code})` : ""}
                  </option>
                ))}
              </Select>

              {errors.warehouse && <ErrorText>{errors.warehouse}</ErrorText>}
            </Field>

            {/* 3. BATCH */}
            <Field>
              <Label htmlFor="batch">
                BATCH{batchRequired && <RequiredStar>*</RequiredStar>}
              </Label>

              <Select
                id="batch"
                name="batch"
                value={formData.batch ?? ""}
                onChange={handleChange}
                disabled={
                  submitting ||
                  !formData.warehouse ||
                  !batchRequired ||
                  optionsLoading
                }
                $hasError={Boolean(errors.batch)}
              >
                <option value="">
                  {!formData.warehouse
                    ? "Select warehouse first"
                    : !batchRequired
                      ? "No batches for this product"
                      : optionsLoading
                        ? "Loading..."
                        : "Select batch"}
                </option>

                {batchOptions.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.batch_number} (Stock: {b.current_stock})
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
                <option value="inventory_count">
                  Inventory Count Reconciliation
                </option>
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
                autoComplete="off"
              />
            </Field>

            {/* CURRENT STOCK (read-only, from the batch / product) */}
            <Field>
              <Label htmlFor="currentStock">CURRENT STOCK</Label>

              <UnitInput>
                <Input
                  id="currentStock"
                  name="currentStock"
                  type="number"
                  value={currentStock ?? ""}
                  placeholder={batchRequired ? "Select a batch" : "-"}
                  readOnly
                  disabled
                />

                <UnitText>{unit}</UnitText>
              </UnitInput>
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
                  autoComplete="off"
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
                  value={adjustedStock}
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
          </FormGrid>

          {optionsError && (
            <div
              role="alert"
              style={{ color: "#e53935", fontSize: 13, marginTop: 8 }}
            >
              {typeof optionsError === "string"
                ? optionsError
                : "Could not load warehouse and batch options."}
            </div>
          )}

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