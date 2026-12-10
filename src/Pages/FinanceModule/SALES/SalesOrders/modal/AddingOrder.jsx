import React, { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { getCompanySelf } from "../../../../../Redux/companySlice";
import {
  FiChevronDown,
  FiPlus,
  FiX,
  FiUpload,
  FiEdit3,
} from "react-icons/fi";

import {
  InvoiceContainer as OrderContainer,
  InvoiceForm as OrderForm,
  SectionTitle,
  FormGrid,
  FormGroup,
  Label,
  Input,
  SelectWrapper,
  Select,
  CalendarInput,
  InvoiceItemsHeader as OrderItemsHeader,
  AddItemButton,
  InvoiceTableWrapper as OrderTableWrapper,
  InvoiceTable as OrderTable,
  DeleteButton,
  PaymentSection,
  PaymentLeft,
  PaymentRight,
  SummaryRow,
  TotalAmount,
  ButtonWrapper,
  CancelButton,
  Required,
  ErrorText,
  DraftButton,
  DownloadButton,
  SendButton,
  NotesTitle,
  NotesBox,
} from "./AddingOrder.styles";
import ReusableHeader from "../../../../../Components/ReusableTable/ReusableHeader";

import {
  getSalesOrderById,
  addSalesOrder,
  editSalesOrder,
  getCustomers,
  getCompanies,
  getWarehouses,
  getAvailableQuotations,
  getQuotationById,
  clearSelectedSalesOrder,
  clearSelectedQuotation,
  clearSalesOrderError,
  selectSelectedSalesOrder,
  selectSalesOrderDetailLoading,
  selectSalesOrderCreateLoading,
  selectSalesOrderUpdateLoading,
  selectSalesOrderError,
  selectCompanies,
  selectCustomers,
  selectWarehouses,
  selectAvailableQuotations,
  selectSelectedQuotation,
  updateSalesOrderPartial,
} from "../../../../../Redux/finance/Sales/Salesorderslice";

import {
  getProducts,
  selectProducts,
} from "../../../../../Redux/finance/Product/ProductSlice";
import { Hourglass } from "lucide-react";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{7,20}$/;

const defaultItem = () => ({
  id: Date.now(),
  slNo: "01",
  product: "",
  service: "",
  particular: "",
  qty: "",
  hsCode: "",
  rate: "",
  vat: "",
  vatAmount: "",
  amount: "",
});

const emptyForm = {
  orderNumber: "",
  soNumber: "",
  orderStatus: "",
  paymentTerms: "",
  warehouse: "",
  from: { name: "", address: "", phone: "", email: "" },
  billTo: { client: "", address: "", phone: "", email: "" },
  payment: { accountHolder: "", accountNumber: "", iban: "" },
  summary: { subTotal: "", vat: "", discount: "", roundOff: "", total: "" },
  items: [defaultItem()],
};

const extractErrorMessage = (err) => {
  if (!err) return "";
  if (typeof err === "string") return err;
  if (typeof err?.detail === "string") return err.detail;
  if (typeof err?.message === "string") return err.message;
  if (Array.isArray(err?.detail) && typeof err.detail[0] === "string")
    return err.detail[0];
  if (
    Array.isArray(err?.order_status) &&
    typeof err.order_status[0] === "string"
  )
    return err.order_status[0];
  if (err?.non_field_errors) {
    const msg = Array.isArray(err.non_field_errors)
      ? err.non_field_errors[0]
      : String(err.non_field_errors);
    if (
      msg.includes("company, quotation must make a unique set") ||
      msg.includes("unique_sales_order_per_quotation")
    ) {
      return "A Sales Order has already been created for this quotation. Each quotation can only be converted into one Sales Order.";
    }
    return msg;
  }
  if (typeof err === "object") {
    const messages = [];
    for (const [key, val] of Object.entries(err)) {
      if (typeof val === "string") messages.push(`${key}: ${val}`);
      else if (Array.isArray(val) && typeof val[0] === "string") {
        if (val[0].includes("company, quotation must make a unique set")) {
          return "A Sales Order has already been created for this quotation. Each quotation can only be converted into one Sales Order.";
        }
        messages.push(`${key}: ${val[0]}`);
      } else if (typeof val === "object" && val !== null) {
        messages.push(`${key}: ${JSON.stringify(val)}`);
      }
    }
    if (messages.length > 0) return messages.join(" | ");
    try {
      return JSON.stringify(err);
    } catch {
      return "An unexpected error occurred.";
    }
  }
  return "Unable to save Sales Order. Please try again.";
};

const mapOrderToFormData = (order) => {
  if (!order) return null;

  return {
    orderNumber:
      order.quote_reference ||
      order.quote_number ||
      order.quotation_number ||
      order.order_number ||
      "",
    soNumber: order.so_number || "",
    orderDate: order.order_date || "",
    deliveryDate: order.delivery_date || "",
    dueDate: order.due_date || "",
    paymentTerms: order.payment_terms || "",
    warehouse: order.warehouse || "",
    orderStatus: (order.order_status || order.status || "").toLowerCase(),

    from: {
      name:
        order?.from?.name ||
        order.company_name ||
        order.from_company_name ||
        order.from_name ||
        "",
      address:
        order?.from?.address ||
        order.company_address ||
        order.from_address ||
        "",
      phone:
        order?.from?.phone ||
        order.company_phone ||
        order.from_phone_number ||
        order.from_phone ||
        "",
      email:
        order?.from?.email ||
        order.company_email ||
        order.from_email ||
        "",
    },

    billTo: {
      client: order?.bill_to?.client || order.customer || "",
      address: order?.bill_to?.address || order.customer_address || "",
      phone: order?.bill_to?.phone || order.customer_phone || "",
      email: order?.bill_to?.email || order.customer_email || "",
    },

    payment: {
      accountHolder: order?.payment?.account_holder || "",
      accountNumber: order?.payment?.account_number || "",
      iban: order?.payment?.iban || "",
    },

    summary: {
      subTotal: order.subtotal ?? "",
      vat: order.total_vat ?? "",
      discount: order.discount ?? "",
      roundOff: order.round_off ?? "",
      total: order.order_value ?? "",
    },

    items:
      Array.isArray(order.items) && order.items.length > 0
        ? order.items.map((item, idx) => ({
            id: item.id ?? Date.now() + idx,
            slNo: String(idx + 1).padStart(2, "0"),
            product: item.product ?? "",
            service: item.service_name || "",
            particular: item.description || "",
            qty: item.quantity ?? "",
            hsCode: item.hs_code || "",
            rate: item.rate || "",
            vat: item.vat_percentage || "",
            vatAmount: item.vat_amount || "",
            amount: item.amount || "",
          }))
        : [defaultItem()],
  };
};

const AddingOrder = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const isEditMode = Boolean(id);
  const today = new Date().toISOString().split("T")[0];

  const selectedSalesOrder = useSelector(selectSelectedSalesOrder);
  const orderLoading = useSelector(selectSalesOrderDetailLoading);
  const createLoading = useSelector(selectSalesOrderCreateLoading);
  const updateLoading = useSelector(selectSalesOrderUpdateLoading);
  const saveError = useSelector(selectSalesOrderError);
  const companies = useSelector(selectCompanies) || [];
  const rawCustomers = useSelector(selectCustomers);
  const customers = Array.isArray(rawCustomers) ? rawCustomers : [];
  const warehouses = useSelector(selectWarehouses) || [];
  const availableQuotations = useSelector(selectAvailableQuotations) || [];
  const selectedQuotation = useSelector(selectSelectedQuotation);
  const rawProducts = useSelector(selectProducts);
  const products = Array.isArray(rawProducts) ? rawProducts : [];

  const [quotationId, setQuotationId] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [orderNumber, setOrderNumber] = useState(emptyForm.orderNumber);
  const [soNumber, setSoNumber] = useState(emptyForm.soNumber);
  const [orderDate, setOrderDate] = useState(today);
  const [deliveryDate, setDeliveryDate] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [paymentTerms, setPaymentTerms] = useState(emptyForm.paymentTerms);
  const [warehouse, setWarehouse] = useState(emptyForm.warehouse);
  const [orderStatus, setOrderStatus] = useState(emptyForm.orderStatus);
  const [from, setFrom] = useState(emptyForm.from);
  const [billTo, setBillTo] = useState(emptyForm.billTo);
  // eslint-disable-next-line no-unused-vars
  const [payment, setPayment] = useState(emptyForm.payment);
  const [summary, setSummary] = useState(emptyForm.summary);
  const [items, setItems] = useState(emptyForm.items);
  const [submitError, setSubmitError] = useState(null);
  const company = useSelector((state) => state.company.company);

  const [errors, setErrors] = useState({});

  const clearError = (field) =>
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });

  const handleSaveAsDraft = async () => {
    setSubmitError(null);
    if (!isEditMode && !validate()) return;
    const payload = buildPayload("pending");

    try {
      if (isEditMode) {
        await dispatch(
          updateSalesOrderPartial({
            id,
            salesOrderData: payload,
          })
        ).unwrap();
      } else {
        await dispatch(addSalesOrder(payload)).unwrap();
      }
      navigate("/sales/orders");
    } catch (err) {
      console.error("Failed to save draft:", err);
      setSubmitError(err);
    }
  };
  const handleSaveDraft = handleSaveAsDraft;

  const handleSendForApproval = async () => {
    setSubmitError(null);
    if (!isEditMode && !validate()) return;
    const payload = buildPayload("confirmed");

    try {
      if (isEditMode) {
        await dispatch(
          updateSalesOrderPartial({
            id,
            salesOrderData: payload,
          })
        ).unwrap();
      } else {
        await dispatch(addSalesOrder(payload)).unwrap();
      }
      navigate("/sales/orders");
    } catch (err) {
      console.error("Failed to submit sales order:", err);
      setSubmitError(err);
    }
  };

  useEffect(() => {
    dispatch(getCompanySelf());
    dispatch(getCompanies());
    dispatch(getCustomers());
    dispatch(getWarehouses());
    // The product list is paginated, so ask for a large page
    dispatch(getProducts({ page_size: 1000 }));

    if (!isEditMode) {
      dispatch(getAvailableQuotations());
    }
  }, [dispatch, isEditMode]);

  useEffect(() => {
    if (isEditMode) {
      dispatch(clearSalesOrderError());
      dispatch(getSalesOrderById(id));
    }
    return () => {
      dispatch(clearSelectedSalesOrder());
      dispatch(clearSelectedQuotation());
    };
  }, [dispatch, id, isEditMode]);

  // Edit mode: load the existing order into the form
  useEffect(() => {
    if (!isEditMode || !selectedSalesOrder) return;

    const mapped = mapOrderToFormData(selectedSalesOrder);
    setQuotationId(selectedSalesOrder.quotation ?? "");
    setCompanyId(selectedSalesOrder.company ?? "");
    setOrderNumber(mapped.orderNumber);
    setSoNumber(mapped.soNumber);
    setOrderDate(mapped.orderDate || today);
    setDeliveryDate(mapped.deliveryDate);
    setDueDate(mapped.dueDate);
    setPaymentTerms(mapped.paymentTerms);
    setWarehouse(mapped.warehouse);
    setOrderStatus(mapped.orderStatus);
    setFrom(mapped.from);
    setBillTo({
      ...mapped.billTo,
      client: selectedSalesOrder.customer ?? mapped.billTo.client,
    });
    setCustomerName(
      selectedSalesOrder.customer_name ||
        selectedSalesOrder.bill_to_name ||
        ""
    );
    setPayment(mapped.payment);
    setSummary(mapped.summary);
    setItems(mapped.items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSalesOrder]);

  // Create mode: fill the "From" block from the logged-in company
  useEffect(() => {
    if (!company || isEditMode) return;

    setFrom({
      name: company.name || "",
      address: company.address || "",
      phone: company.contact_number || "",
      email: company.email || "",
    });
  }, [company, isEditMode]);

  // Create mode: a quotation was picked, so fill the form from it
  useEffect(() => {
    if (isEditMode || !selectedQuotation) return;

    const q = selectedQuotation;

    setCompanyId(q.company ?? "");

    setFrom((prev) => ({
      ...prev,
      name: q.from_company_name || prev.name,
      address: q.from_address || prev.address,
      phone: q.from_phone_number || prev.phone,
      email: q.from_email || prev.email,
    }));

    const custId = q.customer ? String(q.customer) : "";
    const custName = q.customer_name || q.bill_to_name || "";
    setCustomerName(custName);

    const matchedCust = customers.find(
      (c) => String(c.id) === String(custId)
    );

    setBillTo((prev) => ({
      ...prev,
      client: custId || prev.client,
      address:
        q.bill_to_address ||
        q.customer_address ||
        matchedCust?.billing_address ||
        matchedCust?.address ||
        prev.address,
      phone:
        q.bill_to_phone ||
        q.customer_phone ||
        matchedCust?.phno ||
        matchedCust?.phone ||
        prev.phone,
      email:
        q.finance_contact_email ||
        q.customer_email ||
        matchedCust?.financial_email ||
        matchedCust?.email ||
        prev.email,
    }));
    setWarehouse(q.warehouse ?? "");

    const terms = String(q.payment_terms ?? "")
      .toLowerCase()
      .replace(/\s+/g, "_");
    if (terms) setPaymentTerms(terms);

    [
      "billTo",
      "billToAddress",
      "billToPhone",
      "billToEmail",
      "paymentTerms",
      "warehouse",
    ].forEach(clearError);

    const quoteDiscount =
      Number(selectedQuotation.discount) > 0
        ? String(selectedQuotation.discount)
        : Number(selectedQuotation.negotiation_amount) > 0
        ? String(selectedQuotation.negotiation_amount)
        : "";

    const quoteRoundOff = selectedQuotation.round_off
      ? String(selectedQuotation.round_off)
      : "";

    setSummary((prev) => ({
      ...prev,
      discount: quoteDiscount || prev.discount || "",
      roundOff: quoteRoundOff || prev.roundOff || "",
    }));

    if (
      Array.isArray(selectedQuotation.items) &&
      selectedQuotation.items.length > 0
    ) {
      setItems(
        selectedQuotation.items.map((item, idx) => {
          const qty = item.quantity ?? item.qty ?? "";
          const rate = item.rate ?? "";
          const vat = item.vat_percentage ?? item.vat ?? "";
          const qNum = Number(qty) || 0;
          const rNum = Number(rate) || 0;
          const vNum = Number(vat) || 0;
          const base = qNum * rNum;
          const vatAmt =
            item.vat_amount !== undefined &&
            item.vat_amount !== null &&
            item.vat_amount !== ""
              ? item.vat_amount
              : ((base * vNum) / 100).toFixed(2);
          const totalAmt =
            item.amount !== undefined &&
            item.amount !== null &&
            item.amount !== ""
              ? item.amount
              : (base + Number(vatAmt)).toFixed(2);

          return {
            id: item.id ?? Date.now() + idx,
            quotation_item: item.id,
            product: item.product,
            slNo: String(idx + 1).padStart(2, "0"),
            service: item.service_name || item.service || "",
            particular: item.description || item.particular || "",
            qty: String(qty),
            hsCode: item.hs_code || "",
            rate: String(rate),
            vat: String(vat),
            vatAmount: String(vatAmt),
            amount: String(totalAmt),
          };
        })
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedQuotation, isEditMode, customers]);

  const handleQuotationChange = (e) => {
    const value = e.target.value;

    // Quotation is optional: going back to "none" clears the stored quotation
    if (!value) {
      dispatch(clearSelectedQuotation());
    }

    setQuotationId(value);
    const picked = availableQuotations.find(
      (q) => String(q.id) === String(value)
    );
    setOrderNumber(
      picked?.quote_number ||
        picked?.quotation_number ||
        picked?.number ||
        ""
    );
    if (picked?.customer) {
      const custId = String(picked.customer);
      const custName = picked.customer_name || "";
      setCustomerName(custName);
      const matchedCust = customers.find(
        (c) => String(c.id) === String(custId)
      );
      setBillTo((prev) => ({
        ...prev,
        client: custId,
        address:
          matchedCust?.billing_address ||
          matchedCust?.address ||
          prev.address,
        phone: matchedCust?.phno || matchedCust?.phone || prev.phone,
        email:
          matchedCust?.financial_email ||
          matchedCust?.email ||
          prev.email,
      }));
      clearError("billTo");
    }
    if (value) {
      dispatch(getQuotationById(value));
    }
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        id: Date.now(),
        slNo: String(prev.length + 1).padStart(2, "0"),
        product: "",
        service: "",
        particular: "",
        qty: "",
        hsCode: "",
        rate: "",
        vat: "",
        vatAmount: "",
        amount: "",
      },
    ]);
  };

  const removeItem = (itemId) => {
    setItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const updateItem = (itemId, field, value) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const next = { ...item, [field]: value };
        if (field === "qty" || field === "rate" || field === "vat") {
          const q = Number(field === "qty" ? value : next.qty) || 0;
          const r = Number(field === "rate" ? value : next.rate) || 0;
          const v = Number(field === "vat" ? value : next.vat) || 0;
          const base = q * r;
          const vatAmt = (base * v) / 100;
          next.vatAmount = vatAmt ? vatAmt.toFixed(2) : "0.00";
          next.amount = base + vatAmt ? (base + vatAmt).toFixed(2) : "0.00";
        }
        return next;
      })
    );
  };

  // Choosing a product from the dropdown fills the row from the product record.
  // Field names (selling_price, vat_percentage, hs_code, ...) are best guesses:
  // adjust them to match your product API.
  const handleProductSelect = (itemId, productId) => {
    const p = products.find((x) => String(x.id) === String(productId));
    if (!p) return;

    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;

        const qty = item.qty || "1";
        const rate = String(
          p.selling_price ?? p.price ?? p.rate ?? item.rate ?? ""
        );
        const vat = String(p.vat_percentage ?? p.vat ?? item.vat ?? "");

        const base = (Number(qty) || 0) * (Number(rate) || 0);
        const vatAmt = (base * (Number(vat) || 0)) / 100;

        return {
          ...item,
          product: p.id,
          service: p.name || p.product_name || "",
          particular: p.description || item.particular,
          hsCode: p.hs_code || item.hsCode,
          qty,
          rate,
          vat,
          vatAmount: vatAmt.toFixed(2),
          amount: (base + vatAmt).toFixed(2),
        };
      })
    );
  };

  const handleCancel = () => navigate("/sales/orders");

  const toDecimal = (value) => {
    if (value === "" || value === null || value === undefined)
      return undefined;
    const num = Number(value);
    return Number.isNaN(num) ? undefined : num;
  };

  const handleDownload = () => {
    // Download order handler
  };

  // ============================================================
  // VALIDATION
  // ============================================================

  const validate = () => {
    const e = {};
    const t = (v) => String(v ?? "").trim();

    if (!orderDate) e.orderDate = "Order date is required";

    if (!deliveryDate) e.deliveryDate = "Delivery date is required";
    else if (orderDate && deliveryDate < orderDate)
      e.deliveryDate = "Delivery date cannot be before order date";

    if (!warehouse) e.warehouse = "Please select a warehouse";
    if (!paymentTerms) e.paymentTerms = "Please select payment terms";
    if (!billTo.client) e.billTo = "Please select a client";
    if (!t(billTo.address)) e.billToAddress = "Address is required";

    if (!t(billTo.phone)) e.billToPhone = "Phone number is required";
    else if (!PHONE_PATTERN.test(t(billTo.phone)))
      e.billToPhone = "Enter a valid phone number";

    if (!t(billTo.email)) e.billToEmail = "Finance email is required";
    else if (!EMAIL_PATTERN.test(t(billTo.email)))
      e.billToEmail = "Enter a valid email address";

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  // ============================================================
  // PAYLOAD
  // ============================================================

  const buildApiPayload = () => {
    // so_number is generated by the backend, so it is never sent.
    const payload = {
      quotation: quotationId || null,
      company: companyId || null,
      customer: billTo.client || null,
      warehouse: warehouse || null,
      order_date: orderDate,
      delivery_date: deliveryDate || undefined,
      due_date: dueDate || undefined,
      payment_terms: paymentTerms || undefined,
      order_status: orderStatus || undefined,
      company_name: from.name || undefined,
      company_email: from.email || undefined,
      company_phone: from.phone || undefined,
      company_address: from.address || undefined,
      customer_email: billTo.email || undefined,
      customer_phone: billTo.phone || undefined,
      customer_address: billTo.address || undefined,
      discount: toDecimal(summary.discount),
      round_off: toDecimal(summary.roundOff),
      items: items.map((item) => ({
        product: item.product || undefined,
        quotation_item: item.quotation_item || undefined,
        service_name: item.service,
        description: item.particular,
        quantity: toDecimal(item.qty),
        hs_code: item.hsCode || undefined,
        rate: toDecimal(item.rate),
        vat_percentage: toDecimal(item.vat),
      })),
    };

    Object.keys(payload).forEach((key) => {
      if (payload[key] === undefined) delete payload[key];
    });
    payload.items = payload.items.map((item) => {
      const cleaned = { ...item };
      Object.keys(cleaned).forEach((key) => {
        if (cleaned[key] === undefined) delete cleaned[key];
      });
      return cleaned;
    });

    return payload;
  };

  const buildPayload = (status) => {
    const payload = buildApiPayload();
    if (status) {
      payload.order_status = status.toLowerCase().replace(/[\s-]+/g, "_");
    }
    return payload;
  };

  // eslint-disable-next-line no-unused-vars
  const handleSave = () => {
    // In edit mode the validated fields are read-only, so only validate on create.
    if (!isEditMode && !validate()) return;

    const payload = buildApiPayload();

    const action = isEditMode
      ? editSalesOrder({ id, salesOrderData: payload })
      : addSalesOrder(payload);

    dispatch(action).then((result) => {
      if (!result.error) {
        navigate("/sales/orders");
      }
    });
  };

  const totals = useMemo(() => {
    let subTotal = 0;
    let totalVat = 0;

    items.forEach((item) => {
      const q = Number(item.qty) || 0;
      const r = Number(item.rate) || 0;
      const v = Number(item.vat) || 0;
      const lineBase = q * r;
      const lineVat =
        item.vatAmount !== "" &&
        item.vatAmount !== undefined &&
        item.vatAmount !== null
          ? Number(item.vatAmount) || 0
          : (lineBase * v) / 100;

      subTotal += lineBase;
      totalVat += lineVat;
    });

    const discount = Number(summary.discount) || 0;
    const roundOff = Number(summary.roundOff) || 0;
    const total = Math.max(0, subTotal + totalVat - discount + roundOff);

    return {
      subTotal,
      totalVat,
      discount,
      roundOff,
      total,
    };
  }, [items, summary.discount, summary.roundOff]);

  const currency =
    selectedQuotation?.currency || selectedSalesOrder?.currency || "SAR";

  const formatAmount = (val) =>
    Number(val || 0).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const isSaving = isEditMode ? updateLoading : createLoading;
  const notFound =
    isEditMode && !orderLoading && !selectedSalesOrder && Boolean(saveError);

  if (orderLoading && isEditMode && !selectedSalesOrder) {
    return (
      <OrderContainer>
        <ReusableHeader
          title="Edit Sales Order"
          breadcrumbs={["Sales", "Orders"]}
          showBack
          onBack={() => navigate("/sales/orders")}
        />
        <div style={{ padding: 20 }}>Loading order...</div>
      </OrderContainer>
    );
  }

  if (notFound) {
    return (
      <OrderContainer>
        <ReusableHeader
          title="Order not found"
          breadcrumbs={["Sales", "Orders"]}
          showBack
          onBack={() => navigate("/sales/orders")}
        />
        <div style={{ padding: 20 }}>
          No order found for id "{id}".{" "}
          <button onClick={handleCancel}>Back to Orders</button>
        </div>
      </OrderContainer>
    );
  }

  return (
    <OrderContainer>
      <ReusableHeader
        title={isEditMode ? "Edit Sales Order" : "Generate New Sales Order"}
        breadcrumbs={["Sales", "Orders"]}
        showBack
        onBack={() => navigate("/sales/orders")}
      ></ReusableHeader>

      {(submitError || saveError) && (
        <div
          style={{
            margin: "0 20px 16px",
            padding: "12px 16px",
            borderRadius: "6px",
            backgroundColor: "#fff1f0",
            border: "1px solid #ffccc7",
            color: "#c0392b",
            fontSize: "14px",
          }}
        >
          {extractErrorMessage(submitError || saveError)}
        </div>
      )}

      <OrderForm>
        <FormGrid>
          {/* QUOTE REFERENCE: optional */}
          <FormGroup>
            <Label>QUOTE REFERENCE</Label>
            {isEditMode ? (
              <Input value={orderNumber} readOnly />
            ) : (
              <SelectWrapper>
                <Select value={quotationId} onChange={handleQuotationChange}>
                  <option value="">
                    {availableQuotations.length === 0
                      ? "No converted quotations"
                      : "Select Quotation (optional)"}
                  </option>
                  {availableQuotations.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.quote_number ||
                        q.quotation_number ||
                        q.number ||
                        `Quotation #${q.id}`}
                    </option>
                  ))}
                </Select>
                <FiChevronDown />
              </SelectWrapper>
            )}
          </FormGroup>

          {/* SO NUMBER: auto-generated by the backend */}
          <FormGroup>
            <Label>SO NUMBER</Label>
            <Input
              placeholder="Auto-generated after save"
              value={soNumber}
              readOnly
              disabled
            />
          </FormGroup>

          <FormGroup>
            <Label>
              ORDER DATE <Required />
            </Label>
            <CalendarInput>
              <Input
                type="date"
                value={orderDate}
                onChange={(e) => {
                  setOrderDate(e.target.value);
                  clearError("orderDate");
                }}
                readOnly={isEditMode}
                disabled={isEditMode}
              />
            </CalendarInput>
            {errors.orderDate && <ErrorText>{errors.orderDate}</ErrorText>}
          </FormGroup>

          <FormGroup>
            <Label>ORDER STATUS</Label>
            <SelectWrapper>
              <Select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
              >
                <option value="" disabled>
                  Select Order Status
                </option>
                <option value="draft">Draft</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
              </Select>
              <FiChevronDown />
            </SelectWrapper>
          </FormGroup>

          <FormGroup>
            <Label>
              DELIVERY DATE <Required />
            </Label>
            <CalendarInput>
              <Input
                type="date"
                value={deliveryDate}
                min={orderDate}
                onChange={(e) => {
                  setDeliveryDate(e.target.value);
                  clearError("deliveryDate");
                }}
                readOnly={isEditMode}
                disabled={isEditMode}
              />
            </CalendarInput>
            {errors.deliveryDate && (
              <ErrorText>{errors.deliveryDate}</ErrorText>
            )}
          </FormGroup>

          <FormGroup>
            <Label>
              PAYMENT TERMS <Required />
            </Label>
            <SelectWrapper>
              <Select
                value={paymentTerms}
                onChange={(e) => {
                  setPaymentTerms(e.target.value);
                  clearError("paymentTerms");
                }}
                disabled={isEditMode}
              >
                <option value="" disabled>
                  Select Payment Terms
                </option>
                <option value="due_on_receipt">Due on Receipt</option>
                <option value="net_7">Net 7</option>
                <option value="net_15">Net 15</option>
                <option value="net_30">Net 30</option>
                <option value="net_45">Net 45</option>
                <option value="net_60">Net 60</option>
              </Select>
              <FiChevronDown />
            </SelectWrapper>
            {errors.paymentTerms && (
              <ErrorText>{errors.paymentTerms}</ErrorText>
            )}
          </FormGroup>

          <FormGroup>
            <Label>
              WAREHOUSE <Required />
            </Label>
            <SelectWrapper>
              <Select
                value={warehouse}
                onChange={(e) => {
                  setWarehouse(e.target.value);
                  clearError("warehouse");
                }}
                disabled={isEditMode}
              >
                <option value="" disabled>
                  Select Warehouse
                </option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name || w.warehouse_name || `Warehouse #${w.id}`}
                  </option>
                ))}
              </Select>
              <FiChevronDown />
            </SelectWrapper>
            {errors.warehouse && <ErrorText>{errors.warehouse}</ErrorText>}
          </FormGroup>
          <br />
          <FormGroup>
            <Label>FROM</Label>
            {isEditMode ? (
              <Input value={from.name} readOnly />
            ) : (
              <SelectWrapper>
                <Select
                  value={companyId}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCompanyId(value);
                    const picked = companies.find(
                      (c) => String(c.id) === String(value)
                    );
                    setFrom((prev) => ({
                      ...prev,
                      name: picked?.name || picked?.company_name || "",
                      address: picked?.address || prev.address,
                      phone: picked?.phone || prev.phone,
                      email: picked?.email || prev.email,
                    }));
                  }}
                >
                  <option value="" disabled>
                    Select Company
                  </option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name || c.company_name || `Company #${c.id}`}
                    </option>
                  ))}
                </Select>
                <FiChevronDown />
              </SelectWrapper>
            )}
          </FormGroup>

          <FormGroup>
            <Label>ADDRESS</Label>
            <Input
              placeholder="Tungston Labs, Ullampilly Building,..."
              value={from.address}
              onChange={(e) => setFrom({ ...from, address: e.target.value })}
              readOnly={isEditMode}
            />
          </FormGroup>

          <FormGroup>
            <Label>PHONE NUMBER</Label>
            <Input
              placeholder="+91 97783 77526"
              value={from.phone}
              onChange={(e) => setFrom({ ...from, phone: e.target.value })}
              readOnly={isEditMode}
            />
          </FormGroup>

          <FormGroup>
            <Label>EMAIL ID</Label>
            <Input
              placeholder="info@tungstonlabs.com"
              value={from.email}
              onChange={(e) => setFrom({ ...from, email: e.target.value })}
              readOnly={isEditMode}
            />
          </FormGroup>

          {/* BILL TO */}
          <FormGroup>
            <Label>
              BILL TO <Required />
            </Label>
            <SelectWrapper>
              <Select
                value={String(billTo.client || "")}
                onChange={(e) => {
                  const val = e.target.value;
                  const found = customers.find(
                    (c) => String(c.id) === String(val)
                  );
                  setBillTo({
                    ...billTo,
                    client: val,
                    address:
                      found?.billing_address ||
                      found?.address ||
                      billTo.address,
                    phone: found?.phno || found?.phone || billTo.phone,
                    email:
                      found?.financial_email ||
                      found?.email ||
                      billTo.email,
                  });
                  setCustomerName(found?.customer_name || found?.name || "");
                  clearError("billTo");
                }}
                disabled={isEditMode}
              >
                <option value="" disabled>
                  Company/Client Name
                </option>
                {customers.map((c) => (
                  <option key={c.id} value={String(c.id)}>
                    {c.customer_name || c.name || `Customer #${c.id}`}
                  </option>
                ))}
                {billTo.client &&
                  !customers.some(
                    (c) => String(c.id) === String(billTo.client)
                  ) && (
                    <option value={String(billTo.client)}>
                      {customerName || `Customer #${billTo.client}`}
                    </option>
                  )}
              </Select>
              <FiChevronDown />
            </SelectWrapper>
            {errors.billTo && <ErrorText>{errors.billTo}</ErrorText>}
          </FormGroup>

          <FormGroup>
            <Label>
              ADDRESS <Required />
            </Label>
            <Input
              placeholder="Company/Client ADDRESS"
              value={billTo.address}
              onChange={(e) => {
                setBillTo({ ...billTo, address: e.target.value });
                clearError("billToAddress");
              }}
              readOnly={isEditMode}
            />
            {errors.billToAddress && (
              <ErrorText>{errors.billToAddress}</ErrorText>
            )}
          </FormGroup>

          <FormGroup>
            <Label>
              PHONE NUMBER <Required />
            </Label>
            <Input
              placeholder="Company/Client Phone Number"
              value={billTo.phone}
              onChange={(e) => {
                setBillTo({ ...billTo, phone: e.target.value });
                clearError("billToPhone");
              }}
              readOnly={isEditMode}
            />
            {errors.billToPhone && <ErrorText>{errors.billToPhone}</ErrorText>}
          </FormGroup>

          <FormGroup>
            <Label>
              FINANCE EMAIL ID <Required />
            </Label>
            <Input
              placeholder="Company/Client Email ID"
              value={billTo.email}
              onChange={(e) => {
                setBillTo({ ...billTo, email: e.target.value });
                clearError("billToEmail");
              }}
              readOnly={isEditMode}
            />
            {errors.billToEmail && <ErrorText>{errors.billToEmail}</ErrorText>}
          </FormGroup>
        </FormGrid>

        <OrderItemsHeader>
          <SectionTitle>ORDER ITEMS</SectionTitle>
          {!isEditMode && (
            <AddItemButton onClick={addItem}>
              <FiPlus />
              ADD ITEM
            </AddItemButton>
          )}
        </OrderItemsHeader>

        <OrderTableWrapper>
          <OrderTable>
            <thead>
              <tr>
                <th>SL No</th>
                <th>Product</th>
                <th>Describe</th>
                <th>QTY</th>
                <th>HS Code</th>
                <th>Rate</th>
                <th>VAT (%)</th>
                <th>VAT (SAR)</th>
                <th>Amount</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.slNo}</td>
                  <td>
                    {isEditMode ? (
                      <input value={item.service} readOnly />
                    ) : (
                      <select
                        // style={{ width: "100%", padding: "6px" }}
                        value={item.product ? String(item.product) : ""}
                        onChange={(e) =>
                          handleProductSelect(item.id, e.target.value)
                        }
                      >
                        <option value="" disabled>
                          Select Product
                        </option>
                        {products.map((p) => (
                          <option key={p.id} value={String(p.id)}>
                            {p.name || p.product_name || `Product #${p.id}`}
                          </option>
                        ))}
                        {item.product &&
                          !products.some(
                            (p) => String(p.id) === String(item.product)
                          ) && (
                            <option value={String(item.product)}>
                              {item.service || `Product #${item.product}`}
                            </option>
                          )}
                      </select>
                    )}
                  </td>

                  <td>
                    <input
                      placeholder="Wireframe Of 15 Pages"
                      value={item.particular}
                      onChange={(e) =>
                        updateItem(item.id, "particular", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.qty}
                      onChange={(e) =>
                        updateItem(item.id, "qty", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.hsCode}
                      onChange={(e) =>
                        updateItem(item.id, "hsCode", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.rate}
                      onChange={(e) =>
                        updateItem(item.id, "rate", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.vat}
                      onChange={(e) =>
                        updateItem(item.id, "vat", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.vatAmount}
                      onChange={(e) =>
                        updateItem(item.id, "vatAmount", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    <input
                      value={item.amount}
                      onChange={(e) =>
                        updateItem(item.id, "amount", e.target.value)
                      }
                      readOnly={isEditMode}
                    />
                  </td>
                  <td>
                    {!isEditMode && (
                      <DeleteButton onClick={() => removeItem(item.id)}>
                        <FiX />
                      </DeleteButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </OrderTable>
        </OrderTableWrapper>

        <PaymentSection>
          <PaymentLeft>
            <NotesTitle>NOTES</NotesTitle>
            <NotesBox>
              <span>
                Above information is not an invoice and only an estimate of
                services.
              </span>
              <strong>PLEASE CONFIRM YOUR ACCEPTANCE OF THIS QUOTE</strong>
            </NotesBox>
          </PaymentLeft>
          <PaymentRight>
            <SummaryRow>
              <span>Sub Total</span>
              <strong>
                {currency} {formatAmount(totals.subTotal)}
              </strong>
            </SummaryRow>
            <SummaryRow>
              <span>Total VAT (15%)</span>
              <strong>
                {currency} {formatAmount(totals.totalVat)}
              </strong>
            </SummaryRow>
            <TotalAmount>
              <span>TOTAL AMOUNT</span>
              <strong>
                {currency} {formatAmount(totals.total)}
              </strong>
            </TotalAmount>
          </PaymentRight>
        </PaymentSection>

        <ButtonWrapper>
          <CancelButton type="button" onClick={handleCancel}>
            CANCEL
          </CancelButton>

          <DraftButton
            type="button"
            onClick={handleSaveDraft}
            disabled={isSaving}
          >
            SAVE DRAFT
          </DraftButton>

          <DownloadButton type="button" onClick={handleDownload}>
            DOWNLOAD
          </DownloadButton>

          <SendButton
            type="button"
            onClick={handleSendForApproval}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Hourglass className="loading-icon" />
                SAVING...
              </>
            ) : (
              "SEND FOR APPROVAL"
            )}
          </SendButton>
        </ButtonWrapper>
      </OrderForm>
    </OrderContainer>
  );
};

export default AddingOrder;