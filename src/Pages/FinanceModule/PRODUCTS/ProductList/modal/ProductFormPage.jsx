import React, { useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import ProductForm from "./ProductForm";
import { buildProductPayload, formatProductError } from "./productFormMapper";
import {
  addProduct,
  editProduct,
  getProductById,
  clearSelectedProduct,
  clearCreateProductError,
  clearUpdateProductError,
  selectSelectedProduct,
  selectProductDetailsLoading,
  selectProductDetailsError,
  selectProductCreateLoading,
  selectProductUpdateLoading,
  selectProductCreateError,
  selectProductUpdateError,
} from "../../../../../Redux/finance/Product/ProductSlice.js";
import { getCategories } from "../../../../../Redux/finance/Product/categorySlice.js";
import { fetchWarehouses } from "../../../../../Redux/finance/Product/warehouseSlice";

/*
  Routes (same component for both):
    /products/add
    /products/edit/:id
*/

const LIST_PATH = "/product/Product-List";

const ProductFormPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams(); // present only on /products/edit/:id

  const isEdit = Boolean(id);
  const mode = isEdit ? "edit" : "add";

  const createLoading = useSelector(selectProductCreateLoading);
  const updateLoading = useSelector(selectProductUpdateLoading);
  const createError = useSelector(selectProductCreateError);
  const updateError = useSelector(selectProductUpdateError);

  const selectedProduct = useSelector(selectSelectedProduct);
  const detailLoading = useSelector(selectProductDetailsLoading);
  const detailError = useSelector(selectProductDetailsError);

  const categories = useSelector((state) => state.category?.categories);
  const warehouses = useSelector((state) => state.warehouse?.warehouses);
  /* Ignore a product left in the store from a previous visit */
  const editingProduct =
    isEdit && selectedProduct && String(selectedProduct.id) === String(id)
      ? selectedProduct
      : null;

  /* ---------- load data ---------- */

  useEffect(() => {
    dispatch(getCategories({ page: 1, page_size: 100 }));
    dispatch(fetchWarehouses({ page: 1, page_size: 100, status: "active" }));
  }, [dispatch]);

  useEffect(() => {
    if (isEdit) dispatch(getProductById(id));
  }, [dispatch, isEdit, id]);

  useEffect(() => {
    dispatch(clearCreateProductError());
    dispatch(clearUpdateProductError());

    return () => {
      dispatch(clearCreateProductError());
      dispatch(clearUpdateProductError());
      dispatch(clearSelectedProduct());
    };
  }, [dispatch]);

  /* ---------- dropdown options ---------- */

  const categoryOptions = useMemo(
    () =>
      (categories || []).map((c) => ({
        label: c.category_name || c.name || `Category ${c.id}`,
        value: c.id,
      })),
    [categories],
  );

  const warehouseOptions = useMemo(
    () =>
      (warehouses || []).map((w) => ({
        label: w.warehouse_name || w.code || `Warehouse ${w.id}`,
        value: w.id,
      })),
    [warehouses],
  );

  const errorMessage = useMemo(
    () => formatProductError(isEdit ? updateError : createError),
    [isEdit, updateError, createError],
  );

  /* ---------- save ---------- */

  const handleSave = async (formData) => {
    const productData = buildProductPayload(formData, { isEdit });

    try {
      if (isEdit) {
        await dispatch(editProduct({ id, productData })).unwrap();
      } else {
        await dispatch(addProduct(productData)).unwrap();
      }
      navigate(LIST_PATH);
    } catch {
      /* createError / updateError are in Redux and shown inside the form */
    }
  };

  /* ---------- edit page states ---------- */

  if (isEdit && !editingProduct) {
    if (detailError && !detailLoading) {
      return (
        <div style={{ padding: 24 }}>
          <div
            role="alert"
            style={{
              padding: 15,
              borderRadius: 6,
              background: "#FDEAEA",
              color: "#D64545",
              fontSize: 13,
              whiteSpace: "pre-line",
            }}
          >
            {formatProductError(detailError) || "Product not found."}
          </div>
          <button
            type="button"
            style={{ marginTop: 12 }}
            onClick={() => navigate(LIST_PATH, { replace: true })}
          >
            Back to products
          </button>
        </div>
      );
    }

    return <div style={{ padding: 24 }}>Loading product…</div>;
  }

  return (
    <ProductForm
      mode={mode}
      initialData={editingProduct}
      loading={isEdit ? updateLoading : createLoading}
      error={errorMessage}
      categoryOptions={categoryOptions}
      warehouseOptions={warehouseOptions}
      onSave={handleSave}
      onCancel={() => navigate(LIST_PATH)}
    />
  );
};

export default ProductFormPage;
