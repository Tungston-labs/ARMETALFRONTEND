import React from "react";
import styled from "styled-components";
import { FiChevronDown, FiPlus, FiX } from "react-icons/fi";

import {
  InvoiceContainer,
  InvoiceForm,
  SectionTitle,
  FormGrid,
  FormGroup,
  Label,
  Input,
  SelectWrapper,
  Select,
  CalendarInput,
  InvoiceItemsHeader,
  AddItemButton,
  InvoiceTableWrapper,
  InvoiceTable,
  DeleteButton,
  PaymentSection,
  PaymentRight,
  SummaryRow,
  TotalAmount,
  ButtonWrapper,
  CancelButton,
  PreviewButton,
} from "./AddingPurchaseOrder.styles";

import ReusableHeader from "../../../../../Components/ReusableTable/ReusableHeader";
import useAddingPurchaseOrder, {
  PAYMENT_TERMS,
  ORDER_STATUSES,
} from "./Useaddingpurchaseorder";

const errorStyle = { borderColor: "#c0392b" };

const ErrorText = ({ children }) =>
  children ? (
    <span
      style={{
        display: "block",
        color: "#c0392b",
        fontSize: "12px",
        marginTop: "4px",
      }}
    >
      {children}
    </span>
  ) : null;

// Label + native <select> with the chevron used across the app
const SelectField = ({
  label,
  name,
  value,
  onChange,
  options,
  placeholder,
  error,
}) => (
  <FormGroup>
    <Label>{label}</Label>
    <SelectWrapper>
      <Select
        name={name}
        value={value}
        onChange={onChange}
        style={error ? errorStyle : undefined}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <FiChevronDown />
    </SelectWrapper>
    <ErrorText>{error}</ErrorText>
  </FormGroup>
);

const AddingPurchaseOrder = () => {
  const {
    form,
    errors,
    saveError,
    rows,
    summary,
    isSaving,
    isEdit,
    isLoading,
    vendorOptions,
    setField,
    handleVendorChange,
    addItem,
    removeItem,
    updateItem,
    handleSave,
    handleCancel,
    handleDownload,
  } = useAddingPurchaseOrder();

  const onSelect = (e) => setField(e.target.name, e.target.value);

  return (
    <InvoiceContainer>
      <ReusableHeader
        title={isEdit ? "Edit Purchase Order" : "Create Purchase Order"}
        breadcrumbs={["Purchases", "Purchase Orders"]}
        showBack
        onBack={handleCancel}
      />

      {saveError && (
        <div
          role="alert"
          style={{
            margin: "12px 0 0",
            padding: "10px 14px",
            borderRadius: 6,
            background: "#FDEEEE",
            color: "#B00020",
            fontSize: 14,
          }}
        >
          {saveError}
        </div>
      )}

      {isLoading ? (
        <p style={{ padding: "24px" }}>Loading purchase order...</p>
      ) : (
        <InvoiceForm>
          <FormGrid>
            <FormGroup>
              <Label>PO NUMBER</Label>
              <Input
                name="poNumber"
                placeholder="Auto-generated"
                value={form.poNumber}
                readOnly
              />
            </FormGroup>

            <FormGroup>
              <Label>ORDER DATE</Label>
              <CalendarInput>
                <Input
                  type="date"
                  value={form.orderDate}
                  max={form.expectedDate || undefined}
                  onChange={(e) => setField("orderDate", e.target.value)}
                  style={errors.orderDate ? errorStyle : undefined}
                />
              </CalendarInput>
              <ErrorText>{errors.orderDate}</ErrorText>
            </FormGroup>

            <FormGroup>
              <Label>EXPECTED DELIVERY DATE</Label>
              <CalendarInput>
                <Input
                  type="date"
                  value={form.expectedDate}
                  min={form.orderDate || undefined}
                  onChange={(e) => setField("expectedDate", e.target.value)}
                  style={errors.expectedDate ? errorStyle : undefined}
                />
              </CalendarInput>
              <ErrorText>{errors.expectedDate}</ErrorText>
            </FormGroup>

            <SelectField
              label="STATUS"
              name="orderStatus"
              value={form.orderStatus}
              onChange={onSelect}
              options={ORDER_STATUSES}
              placeholder="Select Order Status"
              error={errors.orderStatus}
            />

            <SelectField
              label="PAYMENT TERMS"
              name="paymentTerm"
              value={form.paymentTerm}
              onChange={onSelect}
              options={PAYMENT_TERMS}
              placeholder="Select Payment Terms"
              error={errors.paymentTerm}
            />

            <FormGroup>
              <Label>CREDIT LIMIT</Label>
              <Input
                name="creditLimit"
                placeholder="Credit limit"
                value={form.creditLimit}
                onChange={(e) => setField("creditLimit", e.target.value)}
              />
            </FormGroup>

            <FormGroup>
              <Label>FROM</Label>
              <Input
                name="fromName"
                placeholder="From"
                value={form.fromName}
                onChange={(e) => setField("fromName", e.target.value)}
              />
            </FormGroup>

            <FormGroup>
              <Label>ADDRESS</Label>
              <Input
                name="fromAddress"
                placeholder="Address"
                value={form.fromAddress}
                onChange={(e) => setField("fromAddress", e.target.value)}
              />
            </FormGroup>

            <FormGroup>
              <Label>PHONE NUMBER</Label>
              <Input
                name="fromPhone"
                placeholder="Phone number"
                value={form.fromPhone}
                onChange={(e) => setField("fromPhone", e.target.value)}
              />
            </FormGroup>

            <FormGroup>
              <Label>EMAIL ID</Label>
              <Input
                name="fromEmail"
                placeholder="Email ID"
                value={form.fromEmail}
                onChange={(e) => setField("fromEmail", e.target.value)}
              />
            </FormGroup>

            <SelectField
              label="VENDOR NAME"
              name="vendorId"
              value={form.vendorId}
              onChange={handleVendorChange}
              options={vendorOptions}
              placeholder="Select Vendor"
              error={errors.vendorId}
            />

            {/* Filled automatically when a vendor is selected */}
            <FormGroup>
              <Label>ADDRESS</Label>
              <Input
                name="vendorAddress"
                placeholder="Vendor address"
                value={form.vendorAddress}
                readOnly
              />
            </FormGroup>

            <FormGroup>
              <Label>PHONE NUMBER</Label>
              <Input
                name="vendorPhone"
                placeholder="Vendor phone"
                value={form.vendorPhone}
                readOnly
              />
            </FormGroup>

            <FormGroup>
              <Label>FINANCE CONTACT EMAIL</Label>
              <Input
                name="financeEmail"
                placeholder="Finance email"
                value={form.financeEmail}
                readOnly
              />
            </FormGroup>
          </FormGrid>

          {/* ---------- Items ---------- */}
          <InvoiceItemsHeader>
            <SectionTitle>ORDER ITEMS</SectionTitle>
            <AddItemButton type="button" onClick={addItem}>
              <FiPlus />
              ADD ITEM
            </AddItemButton>
          </InvoiceItemsHeader>

          <InvoiceTableWrapper>
            <InvoiceTable>
              <thead>
                <tr>
                  <th>SL No</th>
                  <th>Product</th>
                  <th>Description</th>
                  <th>QTY</th>
                  <th>HS Code</th>
                  <th>Rate</th>
                  <th>VAT (%)</th>
                  <th>VAT</th>
                  <th>Amount</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {rows.map((row) => {
                  const rowErrors = errors.items?.[row.id] || {};
                  return (
                    <tr key={row.id}>
                      <td>{row.slNo}</td>

                      {/* Typed product name (no product list) */}
                      <td>
                        <input
                          placeholder="Product name"
                          value={row.product}
                          onChange={(e) =>
                            updateItem(row.id, "product", e.target.value)
                          }
                          style={rowErrors.product ? errorStyle : undefined}
                        />
                        <ErrorText>{rowErrors.product}</ErrorText>
                      </td>

                      <td>
                        <input
                          placeholder="Description"
                          value={row.description}
                          onChange={(e) =>
                            updateItem(row.id, "description", e.target.value)
                          }
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.qty}
                          onChange={(e) =>
                            updateItem(row.id, "qty", e.target.value)
                          }
                          style={rowErrors.qty ? errorStyle : undefined}
                        />
                        <ErrorText>{rowErrors.qty}</ErrorText>
                      </td>

                      <td>
                        <input
                          placeholder="HS code"
                          value={row.hsCode}
                          onChange={(e) =>
                            updateItem(row.id, "hsCode", e.target.value)
                          }
                        />
                      </td>

                      <td>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.rate}
                          onChange={(e) =>
                            updateItem(row.id, "rate", e.target.value)
                          }
                          style={rowErrors.rate ? errorStyle : undefined}
                        />
                        <ErrorText>{rowErrors.rate}</ErrorText>
                      </td>

                      <td>
                        <input
                          type="number"
                          min="0"
                          value={row.vat}
                          onChange={(e) =>
                            updateItem(row.id, "vat", e.target.value)
                          }
                        />
                      </td>

                      {/* Calculated, so read-only */}
                      <td>
                        <input value={row.vatAmount} readOnly />
                      </td>
                      <td>
                        <input value={row.amount} readOnly />
                      </td>

                      <td>
                        <DeleteButton
                          type="button"
                          onClick={() => removeItem(row.id)}
                          aria-label="Remove item"
                        >
                          <FiX />
                        </DeleteButton>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </InvoiceTable>
          </InvoiceTableWrapper>

          {/* ---------- Summary ---------- */}
          <PaymentSection>
            <PaymentRight>
              <SummaryRow>
                <span>Sub Total</span>
                <strong>{summary.subTotal}</strong>
              </SummaryRow>
              <SummaryRow>
                <span>Total VAT</span>
                <strong>{summary.vat}</strong>
              </SummaryRow>
              <SummaryRow>
                <span>Discount</span>
                <strong className="discount">{summary.discount}</strong>
              </SummaryRow>
              <SummaryRow>
                <span>Round Off</span>
                <strong>{summary.roundOff}</strong>
              </SummaryRow>
              <TotalAmount>
                <span>TOTAL AMOUNT</span>
                <strong>{summary.total}</strong>
              </TotalAmount>
            </PaymentRight>
          </PaymentSection>

          <ButtonWrapper>
            <CancelButton
              type="button"
              onClick={handleCancel}
              disabled={isSaving}
            >
              CANCEL
            </CancelButton>

            <CancelButton
              type="button"
              onClick={() => handleSave("draft")}
              disabled={isSaving}
            >
              SAVE DRAFT
            </CancelButton>

            <CancelButton
              type="button"
              onClick={handleDownload}
              disabled={isSaving}
            >
              DOWNLOAD
            </CancelButton>

            <PreviewButton
              type="button"
              onClick={() => handleSave("sent_to_vendor")}
              disabled={isSaving}
            >
              {isSaving ? "SAVING..." : "SEND"}
            </PreviewButton>
          </ButtonWrapper>
        </InvoiceForm>
      )}
    </InvoiceContainer>
  );
};

export default AddingPurchaseOrder;