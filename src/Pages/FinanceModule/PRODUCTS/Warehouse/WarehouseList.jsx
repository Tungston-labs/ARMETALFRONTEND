import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  FiBox,
  FiCreditCard,
  FiEdit,
  FiInfo,
  FiPackage,
  FiUpload,
} from "react-icons/fi";
import ReusableHeader from "../../../../Components/ReusableTable/ReusableHeader";
import ReusableTable from "../../../../Components/ReusableTable/ReusableTable";
import ReusablePagination from "../../../../Components/Pagination/ReusablePagination";
import ReusableFilter from "../../../../Components/ReusableTable/ReusableFilter";
import StatsCards from "../../../../Components/StatsCards/StatsCards";
import WarehouseModal from "./modal/WarehouseModal";
import UploadStockModal from "./modal/UploadStockModal";
import { buildWarehousePayload, formatApiError } from "./modal/warehouseMapper";
import {
  fetchWarehouses,
  fetchWarehouseKpi,
  addWarehouse,
  exportWarehouses,
  downloadStockTemplate,
  uploadWarehouseStock,
  clearWarehouseError,
  clearCreateWarehouseError,
  clearExportError,
  clearTemplateError,
  clearUploadState,
} from "../../../../Redux/finance/Product/warehouseSlice";
import {
  ActionIconButton,
  ExportButton,
  FilterTag,
  FilterTagBar,
  PageContainer,
  StatusBadge,
  UpdateButton,
} from "./WarehouseList.styles";

const PAGE_SIZE = 20;

const formatTwoDigits = (value) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num < 0) return "00";
  return num < 10 ? `0${Math.trunc(num)}` : String(Math.trunc(num));
};

const formatUnits = (value) => {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return "0";
  if (Number.isInteger(num)) {
    return num > 0 && num < 10 ? `0${num}` : String(num);
  }
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
};

const formatCurrencyAmount = (value, currency = "SAR") => {
  const num = Number(value ?? 0);
  const safe = Number.isFinite(num) ? num : 0;
  const code = String(currency || "SAR").trim() || "SAR";
  return `${code} ${safe.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

const formatStatusLabel = (value) => {
  if (!value) return "—";
  const text = String(value).trim();
  return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

const bannerStyle = (kind) => ({
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  margin: "12px 0",
  padding: "10px 14px",
  fontSize: 13,
  borderRadius: 8,
  color: kind === "error" ? "#b91c1c" : "#166534",
  background: kind === "error" ? "#fef2f2" : "#f0fdf4",
  border: `1px solid ${kind === "error" ? "#fecaca" : "#bbf7d0"}`,
});

const bannerCloseStyle = {
  background: "none",
  border: "none",
  cursor: "pointer",
  fontSize: 16,
  lineHeight: 1,
  color: "inherit",
};

const WarehouseList = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const {
    warehouses,
    totalPages,
    loading,
    error,
    kpi,
    kpiLoading,
    creating,
    createError,
    exporting,
    exportError,
    templateDownloading,
    templateError,
    uploading,
    uploadError,
  } = useSelector((state) => state.warehouse);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("");
  const [nearFull, setNearFull] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Modals / notices
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 400);

    return () => clearTimeout(timer);
  }, [search]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, status, nearFull]);

  // Fetch warehouses with all filters
  const loadWarehouses = useCallback(
    (page = currentPage) => {
      const params = { page, page_size: PAGE_SIZE };
      if (debouncedSearch) params.search = debouncedSearch;
      if (status) params.status = status.toLowerCase();
      if (nearFull) params.near_full = "true";
      return dispatch(fetchWarehouses(params));
    },
    [dispatch, currentPage, debouncedSearch, status, nearFull],
  );

  // Fetch list whenever filters or page changes
  useEffect(() => {
    loadWarehouses();
  }, [loadWarehouses]);

  // Fetch KPI
  useEffect(() => {
    dispatch(fetchWarehouseKpi());
  }, [dispatch]);

  // Clear errors / upload state on unmount
  useEffect(() => {
    return () => {
      dispatch(clearWarehouseError());
      dispatch(clearCreateWarehouseError());
      dispatch(clearExportError());
      dispatch(clearTemplateError());
      dispatch(clearUploadState());
    };
  }, [dispatch]);

  /* ---------------- Add warehouse ---------------- */

  const openModal = () => {
    dispatch(clearCreateWarehouseError());
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (creating) return;

    setIsModalOpen(false);
    dispatch(clearCreateWarehouseError());
  };

  const handleRowClick = useCallback(
    (row) => {
      if (row?.id === undefined || row?.id === null) return;
      navigate(`/warehouse/${row.id}`);
    },
    [navigate],
  );

  const handleSaveWarehouse = async (formData) => {
    try {
      await dispatch(addWarehouse(buildWarehousePayload(formData))).unwrap();
      setIsModalOpen(false);

      if (currentPage !== 1) {
        setCurrentPage(1);
      } else {
        loadWarehouses(1);
      }

      // Refresh KPI
      dispatch(fetchWarehouseKpi());
    } catch {
      /* createError is stored in Redux and displayed in the modal */
    }
  };

  /* ---------------- Stock upload ---------------- */

  const openStockModal = () => {
    dispatch(clearUploadState());
    dispatch(clearTemplateError());
    setSuccessMessage("");
    setIsStockModalOpen(true);
  };

  const closeStockModal = () => {
    if (uploading) return;
    setIsStockModalOpen(false);
    dispatch(clearUploadState());
    dispatch(clearTemplateError());
  };

  const handleDownloadTemplate = () => {
    if (templateDownloading) return;
    dispatch(clearTemplateError());
    dispatch(downloadStockTemplate());
  };

  const handleUploadStock = async (file) => {
    try {
      const result = await dispatch(uploadWarehouseStock({ file })).unwrap();

      setIsStockModalOpen(false);
      setSuccessMessage(
        (typeof result?.message === "string" && result.message) ||
          (typeof result?.detail === "string" && result.detail) ||
          "Stock updated successfully.",
      );

      // KPI is refreshed inside the thunk; only the list is needed here
      loadWarehouses();
    } catch {
      /* uploadError is stored in Redux and displayed in the modal */
    }
  };

  /* ---------------- Export ---------------- */

  const handleExport = () => {
    if (exporting) return;
    dispatch(clearExportError());
    dispatch(
      exportWarehouses({
        search: debouncedSearch,
        status: status ? status.toLowerCase() : "",
        near_full: nearFull ? "true" : "",
        exportFormat: "csv",
      }),
    );
  };

  /* ---------------- Table / cards ---------------- */

  const warehouseColumns = useMemo(
    () => [
      { accessor: "code", header: "Code" },
      { accessor: "warehouse_name", header: "Warehouse" },
      {
        accessor: "location",
        header: "Location",
        render: (row) => row.location || row.city || row.country || "—",
      },
      {
        accessor: "manager",
        header: "Manager",
        render: (row) => row.manager || row.manager_name || "—",
      },
      {
        accessor: "total_units",
        header: "Total units",
        render: (row) => formatUnits(row.total_units),
      },
      {
        accessor: "stock_value",
        header: "Stock value",
        render: (row) =>
          formatCurrencyAmount(row.stock_value, row.currency || kpi?.currency),
      },
      {
        accessor: "capacity_used",
        header: "Capacity used",
        render: (row) => {
          const text =
            row.capacity_used ||
            (row.storage_capacity ? String(row.storage_capacity) : "—");
          if (row.near_full_capacity) {
            return (
              <span style={{ color: "#dc2626", fontWeight: 500 }}>{text}</span>
            );
          }
          return text;
        },
      },

     {
  accessor: "status",
  header: "Status",
  render: (row) => {
    const statusValue = String(row.status || "").toLowerCase();

    return (
      <StatusBadge $status={statusValue}>
        {formatStatusLabel(row.status)}
      </StatusBadge>
    );
  },
},

      // {
      //   accessor: "action",
      //   header: "Action",
      //   sortable: false,
      //   render: (row) => (
      //     <ActionIconButton
      //       type="button"
      //       title="View Warehouse Details"
      //       aria-label={`View ${row.warehouse_name || "warehouse"} details`}
      //       onClick={(e) => {
      //         e.stopPropagation();
      //         handleRowClick(row);
      //       }}
      //     >
      //       <FiInfo size={14} />
      //     </ActionIconButton>
      //   ),
      // },
    ],
    [handleRowClick, kpi?.currency],
  );

  const statsCards = useMemo(
    () => [
      {
        title: "Total Warehouses",
        count: formatTwoDigits(kpi?.total_warehouses),
        icon: <FiBox size={22} />,
        backgroundColor: "#eff6ff",
        iconColor: "#2563eb",
        onClick: () => {
          setStatus("");
          setNearFull(false);
        },
      },
      {
        title: "Total stock value",
        count: formatCurrencyAmount(kpi?.total_stock_value, kpi?.currency),
        icon: <FiPackage size={22} />,
        backgroundColor: "#ecfdf5",
        iconColor: "#16a34a",
      },
      {
        title: "Active Warehouses",
        count: formatTwoDigits(kpi?.active_warehouses),
        icon: <FiCreditCard size={22} />,
        backgroundColor: "#ecfeff",
        iconColor: "#0891b2",
        onClick: () => {
          setNearFull(false);
          setStatus("Active");
        },
      },
      {
        title: "Average capacity used",
        count: `${Math.round(Number(kpi?.average_capacity_used ?? 0))} %`,
        icon: <FiBox size={22} />,
        backgroundColor: "#fff7ed",
        iconColor: "#ea580c",
      },
      {
        title: "Near full capacity",
        count: formatTwoDigits(kpi?.near_full_capacity),
        icon: <FiBox size={22} />,
        backgroundColor: "#fef2f2",
        iconColor: "#dc2626",
        onClick: () => setNearFull((prev) => !prev),
      },
    ],
    [kpi],
  );

  const createErrorMessage = useMemo(
    () => formatApiError(createError),
    [createError],
  );

  const uploadErrorMessage = useMemo(
    () => (uploadError ? formatApiError(uploadError) : ""),
    [uploadError],
  );

  const templateErrorMessage = useMemo(
    () => (templateError ? formatApiError(templateError) : ""),
    [templateError],
  );

  const exportErrorMessage = useMemo(
    () => (exportError ? formatApiError(exportError) : ""),
    [exportError],
  );

  return (
    <PageContainer>
      <ReusableHeader
        title="Warehouse"
        breadcrumbs={["Products", "Warehouse"]}
        buttonText="+ ADD WAREHOUSE"
        onButtonClick={openModal}
      >
        <ExportButton
          type="button"
          onClick={handleExport}
          disabled={exporting}
        >
          <FiUpload size={14} />
          {exporting ? "EXPORTING..." : "EXPORT"}
        </ExportButton>
      </ReusableHeader>

      <StatsCards cards={statsCards} loading={kpiLoading} />

      <ReusableFilter
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search Warehouse"
        status={status}
        statuses={["Active", "Inactive"]}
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

      {nearFull && (
        <FilterTagBar>
          <FilterTag>
            Near full capacity (&ge; 80%)
            <button
              type="button"
              onClick={() => setNearFull(false)}
              aria-label="Clear near full capacity filter"
            >
              ×
            </button>
          </FilterTag>
        </FilterTagBar>
      )}

      {successMessage && (
        <div style={bannerStyle("success")} role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            style={bannerCloseStyle}
            onClick={() => {
              setSuccessMessage("");
              dispatch(clearUploadState());
            }}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}

      {exportErrorMessage && (
        <div style={bannerStyle("error")} role="alert">
          <span>{exportErrorMessage}</span>
          <button
            type="button"
            style={bannerCloseStyle}
            onClick={() => dispatch(clearExportError())}
            aria-label="Dismiss error"
          >
            ×
          </button>
        </div>
      )}

      {error && (
        <div style={{ color: "#b91c1c", margin: "12px 0", fontSize: 13 }}>
          {typeof error === "string"
            ? error
            : error?.detail || "Something went wrong"}
        </div>
      )}

      <ReusableTable
        columns={warehouseColumns}
        data={warehouses}
        loading={loading}
        loadingMessage="Loading warehouses…"
        emptyMessage="No warehouses found"
        onRowClick={handleRowClick}
        autoLayout
      />

      {/* Pagination */}
      <ReusablePagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={setCurrentPage}
      />

      {isModalOpen && (
        <WarehouseModal
          isOpen={isModalOpen}
          onClose={closeModal}
          onSave={handleSaveWarehouse}
          submitting={creating}
          error={createErrorMessage}
        />
      )}

      <UploadStockModal
        show={isStockModalOpen}
        onClose={closeStockModal}
        onDownloadTemplate={handleDownloadTemplate}
        onUpload={handleUploadStock}
        loading={uploading}
        templateLoading={templateDownloading}
        error={uploadErrorMessage || templateErrorMessage}
      />
    </PageContainer>
  );
};

export default WarehouseList;