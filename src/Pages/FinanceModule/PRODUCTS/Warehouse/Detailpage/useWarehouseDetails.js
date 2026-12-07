import { useEffect, useMemo, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    buildWarehousePayload,
    mapWarehouseToForm,
    formatApiError,
} from "../modal/warehouseMapper";

import {
    fetchWarehouseById,
    updateWarehouse,
    deleteWarehouse,
    clearWarehouseDetail,
    clearUpdateWarehouseError,
    clearDeleteWarehouseError,
} from "../../../../../Redux/finance/Product/warehouseSlice";

import {
    capitalize,
    formatDate,
    formatCapacityValue,
} from "./warehouseDetails.utils";

const WAREHOUSE_LIST_PATH = "/product/warehouse";

export const useWarehouseDetails = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { id } = useParams();

    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isDeleteOpen, setIsDeleteOpen] = useState(false);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState("");
    const {
        warehouseDetail,
        detailLoading,
        detailError,
        updating,
        updateError,
        deleteError,
    } = useSelector((state) => state.warehouse);

    /* ---------- fetch + cleanup ---------- */
    useEffect(() => {
        if (!id) return undefined;
        dispatch(fetchWarehouseById(id));
        return () => {
            dispatch(clearWarehouseDetail());
            dispatch(clearUpdateWarehouseError());
            dispatch(clearDeleteWarehouseError());
        };
    }, [dispatch, id]);

    /* ---------- derived data ---------- */
    const warehouse = useMemo(() => {
        const d = warehouseDetail || {};
        const addressParts = [
            d.postal_code ? `PO Box ${d.postal_code}` : "",
            d.address_line_1 || d.address_line1 || d.address || "",
            d.address_line_2 || d.address_line2 || "",
        ].filter(Boolean);

        const cityCountry = [d.city || "", d.country || ""]
            .filter(Boolean)
            .join(", ");

        return {
            code: d.code || "",
            name: d.warehouse_name || "Warehouse",
            type: capitalize(d.warehouse_type),
            status: capitalize(d.status),
            operatingSince: formatDate(d.operating_since || d.created_at),
            manager:
                (typeof d.manager === "string" ? d.manager : "") ||
                d.manager_name ||
                d.manager?.name ||
                d.manager?.full_name ||
                "-",
            phoneNumber: d.phone_number || "-",
            email: d.email || "-",
            storageCapacity: formatCapacityValue(d.storage_capacity),
            companyName: d.company_name || d.company?.name || "-",
            addressLine: addressParts.join(", ") || "-",
            cityCountry: cityCountry || d.location || "-",
            totalProducts: d.total_products ?? 0,
            stockQuantity: d.stock_quantity ?? d.total_units ?? 0,
            lowStock: d.low_stock_products ?? 0,
            outOfStock: d.out_of_stock_products ?? 0,
        };
    }, [warehouseDetail]);

    const headerSubtitle = useMemo(
        () =>
            [
                warehouse.code,
                warehouse.operatingSince
                    ? `Created On : ${warehouse.operatingSince}`
                    : "",
            ]
                .filter(Boolean)
                .join(" , "),
        [warehouse],
    );

    const productRows = useMemo(() => {
        const list =
            warehouseDetail?.products ||
            warehouseDetail?.stock_items ||
            warehouseDetail?.inventory ||
            [];

        return (Array.isArray(list) ? list : []).map((p, index) => {
            const inStock = Number(p.in_stock ?? p.quantity ?? p.stock_quantity ?? 0);
            const reserved = Number(p.reserved_quantity ?? p.reserved ?? 0);
            const available = Number(
                p.available_quantity ?? p.available ?? inStock - reserved,
            );

            return {
                id: p.id ?? `product-${index}`,
                name: p.product_name || p.name || "-",
                sku: p.sku || p.product_code || p.code || "-",
                category: p.category_name || p.category?.name || p.category || "-",
                batch: p.batch || p.batch_number || "-",
                in_stock: inStock,
                reserved,
                unit: p.unit || p.uom || "-",
                available,
                reorder_level: p.reorder_level ?? "-",
                stock_value: p.stock_value ?? "-",
                status: p.status || (inStock > 0 ? "in_stock" : "out_of_stock"),
            };
        });
    }, [warehouseDetail]);

    const filteredProductRows = useMemo(() => {
        const term = search.trim().toLowerCase();

        return productRows.filter((row) => {
            const matchesSearch =
                !term ||
                [row.name, row.sku, row.category, row.batch].some((v) =>
                    String(v ?? "").toLowerCase().includes(term),
                );

            const matchesStatus =
                !status || status === "All" || capitalize(row.status) === status;

            return matchesSearch && matchesStatus;
        });
    }, [productRows, search, status]);

    const handleUpdateProduct = useCallback(() => {
        // TODO: replace with your real route or modal
        navigate(`/product/warehouse/${id}/update-products`);
    }, [navigate, id]);

    const editInitialData = useMemo(
        () => (warehouseDetail ? mapWarehouseToForm(warehouseDetail) : undefined),
        [warehouseDetail],
    );

    /* ---------- handlers ---------- */
    const goBack = useCallback(() => navigate(WAREHOUSE_LIST_PATH), [navigate]);

    const openEdit = useCallback(() => {
        dispatch(clearUpdateWarehouseError());
        setIsEditOpen(true);
    }, [dispatch]);

    const closeEdit = useCallback(() => {
        if (updating) return;
        setIsEditOpen(false);
        dispatch(clearUpdateWarehouseError());
    }, [dispatch, updating]);

    const handleUpdate = useCallback(
        async (formData) => {
            try {
                await dispatch(
                    updateWarehouse({
                        id,
                        warehouseData: buildWarehousePayload(formData),
                    }),
                ).unwrap();

                setIsEditOpen(false);
                dispatch(fetchWarehouseById(id));
            } catch {
                /* updateError is stored in Redux and displayed in the modal */
            }
        },
        [dispatch, id],
    );

    const openDelete = useCallback(() => {
        dispatch(clearDeleteWarehouseError());
        setIsDeleteOpen(true);
    }, [dispatch]);

    const closeDelete = useCallback(() => setIsDeleteOpen(false), []);

    const handleConfirmDelete = useCallback(async () => {
        try {
            await dispatch(deleteWarehouse(id)).unwrap();
            setIsDeleteOpen(false);
            navigate(WAREHOUSE_LIST_PATH);
        } catch {
            setIsDeleteOpen(false);
        }
    }, [dispatch, id, navigate]);

    return {
        // data
        warehouse,
        warehouseDetail,
        headerSubtitle,
        productRows,
        editInitialData,

        // status
        detailLoading,
        detailError,
        updating,
        isEditOpen,
        isDeleteOpen,

        // errors (already formatted for display)
        detailErrorMessage: formatApiError(detailError) || "Warehouse not found.",
        updateErrorMessage: formatApiError(updateError),
        deleteErrorMessage: deleteError ? formatApiError(deleteError) : "",

        // actions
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
        handleUpdateProduct,
    };
};

export default useWarehouseDetails;