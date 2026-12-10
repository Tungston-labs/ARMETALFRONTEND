import React, { useMemo, useState, useEffect } from "react";

import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { PiPackage } from "react-icons/pi";
import {
    LuPackageCheck,
    LuPackageMinus,
    LuPackageX,
    LuWalletMinimal,
} from "react-icons/lu";
import { fetchWarehouses } from "../../../../Redux/finance/Product/warehouseSlice";
import { getProductColumns } from "./columns.jsx";
import ReusableHeader from "../../../../Components/ReusableTable/ReusableHeader";
import ReusableFilter from "../../../../Components/ReusableTable/ReusableFilter";
import ReusableTable from "../../../../Components/ReusableTable/ReusableTable";
import ReusablePagination from "../../../../Components/Pagination/ReusablePagination";
import StatsCards from "../../../../Components/StatsCards/StatsCards.jsx";
import ReusableConfirmModal from "../../../../Components/modals/ReusableConfirmModal.jsx";
import ProductBatches from "./ProductBatches";
import {
    removeProduct,
    selectProductDeleteLoading,
} from "../../../../Redux/finance/Product/ProductSlice.js";
import { getCategories } from "../../../../Redux/finance/Product/categorySlice.js";

import { useProductList } from "./productHooks";

const ProductList = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [deleteTarget, setDeleteTarget] = useState(null);

    const deleteLoading = useSelector(selectProductDeleteLoading);

    const categoryOptions = useSelector(
        (state) => state.category?.categories || []
    );
    useEffect(() => {
        dispatch(
            getCategories({
                page: 1,
                page_size: 100,
            })
        );
    }, [dispatch]);
    const warehouseOptions = useSelector(
        (state) => state.warehouse?.warehouses || [],
    );

    useEffect(() => {
        dispatch(fetchWarehouses({ page: 1, page_size: 100, status: "active" }));
    }, [dispatch]);
    // categories are only needed for the filter dropdown now


    const {
        search,
        category,
        status,
        type,
        warehouse,
        batch,
        batchOptions,
        currentPage,
        paginatedData,
        totalPages,
        loading,
        kpi,
        handleSearch,
        handleCategory,
        handleStatus,
        handleType,
        handleWarehouse,
        handleBatch,
        handlePageChange,
        loadProducts,
    } = useProductList();

    const refreshList = () => {
        loadProducts();
    };

    // add / edit now open the ProductForm page
    const handleOpenAdd = () => navigate("/products/add");

    const handleEdit = (row) => {
        const product = row?.original ?? row; // works with either row shape
        navigate(`/products/edit/${product.id}`, { state: { product } });
    };

    const handleDeleteClick = (row) => {
        setDeleteTarget(row);
    };

    const handleCancelDelete = () => {
        setDeleteTarget(null);
    };

    const handleConfirmDelete = async () => {
        if (!deleteTarget) return;

        try {
            await dispatch(removeProduct(deleteTarget.id)).unwrap();
            refreshList();
        } catch (error) {
            console.error("Delete product failed:", error);
        } finally {
            setDeleteTarget(null);
        }
    };

    const columns = useMemo(
        () =>
            getProductColumns({
                onEdit: handleEdit,
                onDelete: handleDeleteClick,
            }),
        // eslint-disable-next-line react-hooks/exhaustive-deps
        []
    );

    const statsCards = [
        {
            title: "Total Products",
            count: kpi?.total_products || 0,
            icon: <PiPackage />,
            backgroundColor: "#E8F1FF",
            iconColor: "#2563EB",
        },
        // {
        //     title: "Active Products",
        //     count: kpi?.active_products || 0,
        //     icon: <LuPackageCheck />,
        //     backgroundColor: "#E8F8EF",
        //     iconColor: "#16A34A",
        // },
        // {
        //     title: "Inactive Products",
        //     count: kpi?.inactive_products || 0,
        //     icon: <LuPackageMinus />,
        //     backgroundColor: "#FFF4E5",
        //     iconColor: "#EA580C",
        // },
        {
            title: "Out of Stock",
            count: kpi?.out_of_stock || 0,
            icon: <LuPackageX />,
            backgroundColor: "#FFF1F2",
            iconColor: "#DC2626",
        },
        {
            title: "Total Categories",
            count: kpi?.total_categories || 0,
            icon: <LuWalletMinimal />,
            backgroundColor: "#F3F0FF",
            iconColor: "#7C3AED",
        },
    ];

    return (
        <>
            <div style={{ padding: 20 }}>
                <ReusableHeader
                    title="Product List"
                    breadcrumbs={["Products", "Product List"]}
                    buttonText="+ADD NEW PRODUCT"
                    onButtonClick={handleOpenAdd}
                />

                <StatsCards cards={statsCards} loading={loading} />

                <ReusableFilter
                    search={search}
                    onSearch={handleSearch}
                    searchPlaceholder="Search Product/Service"
                    showSearch
                    filters={[
                        {
                            key: "category",
                            value: category,
                            onChange: handleCategory,
                            options: categoryOptions.map((c) => ({
                                label: c.category_name,
                                value: c.id,
                            })),
                            placeholder: "All Category",
                        },
                        {
                            key: "type",
                            value: type,
                            onChange: handleType,
                            options: [
                                { label: "Product", value: "product" },
                                { label: "Service", value: "service" },
                            ],
                            placeholder: "All Type",
                        },
                        {
                            key: "warehouse",
                            value: warehouse,
                            onChange: handleWarehouse,
                            options: warehouseOptions.map((w) => ({
                                label: w.warehouse_name || w.code,
                                value: w.id,
                            })),
                            placeholder: "All Warehouse",
                        },
                        {
                            key: "batch",
                            value: batch,
                            onChange: handleBatch,
                            options: batchOptions,
                            placeholder: "All Batch",
                        },
                    ]}
                />
              <ReusableTable
    columns={columns}
    data={paginatedData}
    loading={loading}
    autoLayout
    renderExpandedRow={(row) => <ProductBatches product={row} />}
    canExpand={(row) => (row.batches?.length || 0) > 0}
/>

                <ReusablePagination
                    currentPage={currentPage}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                />
            </div>

            <ReusableConfirmModal
                show={!!deleteTarget}
                title="Delete Product"
                message={
                    deleteTarget
                        ? `Are you sure you want to delete "${deleteTarget.product_name}"? This action cannot be undone.`
                        : ""
                }
                confirmText="Delete"
                cancelText="Cancel"
                confirmVariant="danger"
                loadingText="Deleting..."
                onClose={handleCancelDelete}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
};

export default ProductList;