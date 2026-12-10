import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    getProducts,
    selectProducts,
    selectProductPagination,
    selectProductLoading,
    selectProductKPI,
} from "../../../../Redux/finance/Product/ProductSlice";

const rowsPerPage = 10;

export const useProductList = () => {
    const dispatch = useDispatch();

    const products = useSelector(selectProducts);
    const pagination = useSelector(selectProductPagination);
    const loading = useSelector(selectProductLoading);
    const kpi = useSelector(selectProductKPI);

    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("");
    const [status, setStatus] = useState("");
    const [type, setType] = useState("");
    const [warehouse, setWarehouse] = useState("");
    const [batch, setBatch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);

    // Batch numbers seen so far. They accumulate, so picking a batch
    // (which shrinks the list) doesn't remove the other batch options.
    const [batchOptions, setBatchOptions] = useState([]);

    useEffect(() => {
        const found = [];
        (products || []).forEach((p) =>
            (p.batches || []).forEach((b) => {
                if (b.batch_number) found.push(b.batch_number);
            }),
        );
        if (!found.length) return;

        setBatchOptions((prev) => {
            const merged = new Set([...prev.map((o) => o.value), ...found]);
            if (merged.size === prev.length) return prev;
            return [...merged].sort().map((n) => ({ label: n, value: n }));
        });
    }, [products]);

    const loadProducts = useCallback(() => {
        const params = {
            page: currentPage,
            page_size: rowsPerPage,
        };

        if (search.trim()) params.search = search.trim();
        if (category) params.category = category;
        if (status) params.status = status.toLowerCase();
        if (type) params.product_type = type.toLowerCase();
        if (warehouse) params.warehouse = warehouse;
        if (batch) params.batch_number = batch;

        dispatch(getProducts(params));
    }, [dispatch, currentPage, search, category, status, type, warehouse, batch]);

    useEffect(() => {
        loadProducts();
    }, [loadProducts]);

    const resetPageAnd = (setter) => (value) => {
        setter(value);
        setCurrentPage(1);
    };

    const handleSearch = resetPageAnd(setSearch);
    const handleCategory = resetPageAnd(setCategory);
    const handleStatus = resetPageAnd(setStatus);
    const handleType = resetPageAnd(setType);
    const handleWarehouse = resetPageAnd(setWarehouse);
    const handleBatch = resetPageAnd(setBatch);

    const handlePageChange = (page) => setCurrentPage(page);

    const totalPages = pagination?.totalPages || 0;

    return {
        search,
        category,
        status,
        type,
        warehouse,
        batch,
        batchOptions,
        currentPage,
        products,
        paginatedData: products,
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
    };
};