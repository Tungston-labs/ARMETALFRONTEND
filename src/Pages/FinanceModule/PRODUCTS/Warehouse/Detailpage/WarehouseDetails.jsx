import React, { useMemo } from "react";
import {
  FiChevronLeft,
  FiEdit2,
  FiTrash2,
  FiBox,
  FiCreditCard,
  FiPackage,
  FiUser,
  FiPhone,
  FiMail,
  FiLayers,
  FiEdit,
} from "react-icons/fi";

import StatsCards from "../../../../../Components/StatsCards/StatsCards";
import ReusableTable from "../../../../../Components/ReusableTable/ReusableTable";
import ReusableConfirmModal from "../../../../../Components/modals/ReusableConfirmModal";
import ReusableFilter from "../../../../../Components/ReusableTable/ReusableFilter";
import WarehouseModal from "../modal/WarehouseModal";
import UploadStockModal from "../modal/UploadStockModal";

import useWarehouseDetails from "./useWarehouseDetails";
import {
  capitalize,
  formatCount,
  formatUnitsValue,
} from "./warehouseDetails.utils";

import {
  Page,
  Header,
  HeaderBrand,
  BackChevronButton,
  HeaderLeft,
  Title,
  HeaderSubtitle,
  HeaderActions,
  EditButton,
  DeleteButton,
  HeaderWrapper,
  TopSection,
  CompanyCard,
  CompanyDetails,
  CompanyName,
  CompanyText,
  ContactCard,
  ContactItem,
  ContactTitle,
  ContactValue,
  UpdateButton,
} from "./WarehouseDetails.styles";

const errorBoxStyle = {
  padding: 12,
  borderRadius: 6,
  background: "#FDEAEA",
  color: "#D64545",
  fontSize: 13,
};

const successBoxStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  margin: "12px 0",
  padding: "10px 14px",
  fontSize: 13,
  borderRadius: 8,
  color: "#166534",
  background: "#f0fdf4",
  border: "1px solid #bbf7d0",
};

const bannerCloseStyle = {
  background: "none",
  border: "none",
  cursor: "pointer",
  fontSize: 16,
  lineHeight: 1,
  color: "inherit",
};

/* Table columns are pure UI config, so they live outside the component */
const PRODUCT_COLUMNS = [
  { accessor: "name", header: "Product Name" },
  { accessor: "sku", header: "Product Code" },
  { accessor: "category", header: "Category" },
  { accessor: "batch", header: "Batch" },
  {
    accessor: "in_stock",
    header: "In Stock",
    render: (row) => formatUnitsValue(row.in_stock),
  },
  {
    accessor: "reserved",
    header: "Reserved Quantity",
    render: (row) => formatUnitsValue(row.reserved),
  },
  { accessor: "unit", header: "Unit" },
  {
    accessor: "available",
    header: "Available",
    render: (row) => formatUnitsValue(row.available),
  },
  { accessor: "reorder_level", header: "Reorder Level" },
  { accessor: "stock_value", header: "Stock Value" },
  {
    accessor: "status",
    header: "Stock Status",
    render: (row) => capitalize(row.status),
  },
];

const WarehouseDetails = () => {
  const {
    warehouse,
    warehouseDetail,
    headerSubtitle,
    editInitialData,
    detailLoading,
    detailError,
    updating,
    isEditOpen,
    isDeleteOpen,
    detailErrorMessage,
    updateErrorMessage,
    deleteErrorMessage,
    goBack,
    openEdit,
    closeEdit,
    handleUpdate,
    openDelete,
    closeDelete,
    handleConfirmDelete,
    filteredProductRows,
    search,
    setSearch,
    status,
    setStatus,
    isStockModalOpen,
    uploading,
    templateDownloading,
    stockErrorMessage,
    stockRowErrors,
    successMessage,
    openStockModal,
    closeStockModal,
    handleDownloadTemplate,
    handleUploadStock,
    dismissSuccess,
  } = useWarehouseDetails();

  /* icons and colours are UI concerns, so the cards are built here */
  const cards = useMemo(
    () => [
      {
        count: String(warehouse.type),
        title: "Warehouse Type",
        icon: <FiBox size={20} />,
        backgroundColor: "#E8EDFF",
        iconColor: "#3454B9",
      },
      {
        count: formatCount(warehouse.totalProducts),
        title: "Total Products",
        icon: <FiCreditCard size={20} />,
        backgroundColor: "#E4F7FB",
        iconColor: "#22A6C7",
      },
      {
        count: (
          <span>
            {formatUnitsValue(warehouse.stockQuantity)}{" "}
            <small style={{ fontSize: "0.55em", fontWeight: 500 }}>Units</small>
          </span>
        ),
        title: "Total Stock Quantity",
        icon: <FiPackage size={20} />,
        backgroundColor: "#E9F8ED",
        iconColor: "#16A34A",
      },
      {
        count: formatCount(warehouse.lowStock, true),
        title: "Low Stock Products",
        icon: <FiBox size={20} />,
        backgroundColor: "#FFF2E5",
        iconColor: "#FF8500",
      },
      {
        count: formatCount(warehouse.outOfStock, true),
        title: "Out of Stock Products",
        icon: <FiBox size={20} />,
        backgroundColor: "#FFECEC",
        iconColor: "#FF2D2D",
      },
    ],
    [warehouse],
  );

  const contacts = [
    { icon: FiUser, label: "Manager", value: warehouse.manager },
    { icon: FiPhone, label: "Phone Number", value: warehouse.phoneNumber },
    { icon: FiMail, label: "Email ID", value: warehouse.email },
    { icon: FiLayers, label: "Storage Capacity", value: warehouse.storageCapacity },
  ];

  const renderHeader = (showActions = false) => (
    <Header>
      <HeaderBrand>
        <BackChevronButton
          type="button"
          onClick={goBack}
          aria-label="Back to warehouses"
        >
          <FiChevronLeft size={24} strokeWidth={2.2} />
        </BackChevronButton>

        <HeaderLeft>
          <Title>{showActions ? warehouse.name : "Warehouse"}</Title>
          {showActions && headerSubtitle && (
            <HeaderSubtitle>{headerSubtitle}</HeaderSubtitle>
          )}
        </HeaderLeft>
      </HeaderBrand>

      {showActions && (
        <HeaderActions>
          <EditButton type="button" onClick={openEdit} disabled={!warehouseDetail}>
            <FiEdit2 size={14} /> EDIT
          </EditButton>
          <DeleteButton
            type="button"
            onClick={openDelete}
            disabled={!warehouseDetail}
          >
            <FiTrash2 size={14} /> DELETE
          </DeleteButton>
        </HeaderActions>
      )}
    </Header>
  );

  /* ---------- error state ---------- */
  if (!detailLoading && detailError && !warehouseDetail) {
    return (
      <Page>
        {renderHeader(false)}
        <div style={{ ...errorBoxStyle, marginTop: 20, padding: 15 }}>
          {detailErrorMessage}
        </div>
      </Page>
    );
  }

  /* ---------- main view ---------- */
  return (
    <Page>
      {renderHeader(true)}

      {successMessage && (
        <div style={successBoxStyle} role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            style={bannerCloseStyle}
            onClick={dismissSuccess}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {deleteErrorMessage && (
        <div style={{ ...errorBoxStyle, margin: "12px 0" }}>
          {deleteErrorMessage}
        </div>
      )}

      <StatsCards cards={cards} loading={detailLoading} />

      <HeaderWrapper>
        <TopSection>
          <CompanyCard>
            <CompanyDetails>
              <CompanyName title={warehouse.name}>{warehouse.name}</CompanyName>
              <CompanyText title={warehouse.addressLine}>
                {warehouse.addressLine}
              </CompanyText>
              <CompanyText title={warehouse.cityCountry}>
                {warehouse.cityCountry}
              </CompanyText>
            </CompanyDetails>
          </CompanyCard>

          <ContactCard>
            {contacts.map(({ icon: Icon, label, value }) => (
              <ContactItem key={label}>
                <ContactTitle>
                  <Icon size={15} strokeWidth={1.5} />
                  <span>{label}</span>
                </ContactTitle>
                <ContactValue title={String(value)}>{value}</ContactValue>
              </ContactItem>
            ))}
          </ContactCard>
        </TopSection>
      </HeaderWrapper>

      <div style={{ marginTop: 16 }}>
        <ReusableFilter
          search={search}
          onSearch={setSearch}
          searchPlaceholder="Search Product"
          status={status}
          statuses={["In Stock", "Low Stock", "Out Of Stock"]}
          onStatus={setStatus}
          showSearch
          showStatus
          showDepartment={false}
          showDate={false}
          rightAction={
            <UpdateButton type="button" onClick={openStockModal}>
              <FiEdit size={14} />
              UPDATE PRODUCT
            </UpdateButton>
          }
        />
      </div>

      <ReusableTable
        columns={PRODUCT_COLUMNS}
        data={filteredProductRows}
        loading={detailLoading}
        emptyMessage="No products in this warehouse."
      />

      {isEditOpen && editInitialData && (
        <WarehouseModal
          isOpen
          isEdit
          initialData={editInitialData}
          onClose={closeEdit}
          onSave={handleUpdate}
          submitting={updating}
          error={updateErrorMessage}
        />
      )}

      <UploadStockModal
        show={isStockModalOpen}
        onClose={closeStockModal}
        onDownloadTemplate={handleDownloadTemplate}
        onUpload={handleUploadStock}
        loading={uploading}
        templateLoading={templateDownloading}
        error={stockErrorMessage}
        rowErrors={stockRowErrors}
      />

      <ReusableConfirmModal
        show={isDeleteOpen}
        title="Delete Warehouse"
        message={`Are you sure you want to delete "${warehouse.name}"? This action cannot be undone.`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
        loadingText="Deleting..."
        onConfirm={handleConfirmDelete}
        onClose={closeDelete}
      />
    </Page>
  );
};

export default WarehouseDetails;