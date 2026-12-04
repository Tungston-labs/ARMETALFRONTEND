import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useParams } from "react-router-dom";

import ProductForm from "./ProductForm";
import {
  addProduct,
  editProduct,
  selectProductCreateLoading,
  selectProductUpdateLoading,
} from "../../../../../Redux/finance/Product/ProductSlice.js";

/*
  Routes (same component for both):
    /products/add
    /products/edit/:id
*/
const ProductFormPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { id } = useParams();          // present only on /products/edit/:id
  const { state } = useLocation();

  // mode comes from the URL, not from the navigate state
  const isEdit = Boolean(id);
  const mode = isEdit ? "edit" : "add";
  const editingProduct = isEdit ? state?.product || null : null;

  const createLoading = useSelector(selectProductCreateLoading);
  const updateLoading = useSelector(selectProductUpdateLoading);

  // Edit page opened directly / refreshed -> the row is not in the state
  useEffect(() => {
    if (isEdit && !editingProduct) {
      // TODO: fetch the product by id here if your API has it,
      // otherwise send the user back to the list.
      navigate("/products", { replace: true }); // change to your list route
    }
  }, [isEdit, editingProduct, navigate]);

  const handleSave = async (data) => {
    try {
      if (isEdit) {
        await dispatch(
          editProduct({ id, productData: data })
        ).unwrap();
      } else {
        await dispatch(addProduct(data)).unwrap();
      }
      navigate(-1); // back to the product list
    } catch (error) {
      console.error(
        isEdit ? "Update product failed:" : "Create product failed:",
        error
      );
    }
  };

  if (isEdit && !editingProduct) return null;

  return (
    <ProductForm
      mode={mode}
      initialData={editingProduct}
      loading={isEdit ? updateLoading : createLoading}
      onSave={handleSave}
      onCancel={() => navigate(-1)}
    />
  );
};

export default ProductFormPage;