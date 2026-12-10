import React, { useEffect, useRef, useState } from "react";

import {
    ModalOverlay,
    ModalContainer,
    ModalHeader,
    ModalTitle,
    ModalSubtitle,
    FormRow,
    FormGroup,
    Label,
    Input,
    SelectWrapper,
    Select,
    ButtonRow,
    CancelButton,
    SaveButton,
    ComboBoxWrapper,
    ComboBoxInput,
    ComboBoxDropdown,
    ComboBoxOption,
    NoCategory,
} from "./CategoryModal.styles";

import { FiSave, FiChevronDown } from "react-icons/fi";

const BACKEND_FIELD_MAP = {
    code: "code",
    category_name: "categoryName",
    parent_category: "parentCategory",
    category_type: "categoryType",
    status: "status",
};

const EMPTY_FORM = {
    categoryName: "",
    parentCategory: "",
    categoryType: "",
    status: "",
};

const errorStyle = { color: "#e53935", fontSize: 12 };

/* "text" | ["text"] | [{...}] -> first readable string */
const firstMessage = (value) => {
    if (Array.isArray(value)) return firstMessage(value[0]);
    if (value && typeof value === "object") {
        return firstMessage(Object.values(value)[0]);
    }
    return value ? String(value) : "";
};

const CategoryModal = ({
    isOpen,
    onClose,
    onSave,
    categories = [],
    parentCategories = [],
    initialData = null,
    mode = "add",
}) => {
    const isEdit = mode === "edit" && !!initialData;

    const [formData, setFormData] = useState(EMPTY_FORM);
    const [errors, setErrors] = useState({});
    const [parentSearch, setParentSearch] = useState("");
    const [showParentDropdown, setShowParentDropdown] = useState(false);
    const [saving, setSaving] = useState(false);
    const [submitError, setSubmitError] = useState(null);
    const comboBoxRef = useRef(null);

    useEffect(() => {
        if (isOpen) {
            if (isEdit) {
                setFormData({
                    categoryName: initialData.category_name ?? "",
                    parentCategory:
                        initialData.parent_category ??
                        initialData.parent_category_id ??
                        "",
                    categoryType: initialData.category_type ?? "",
                    status: initialData.status ?? "",
                });
                setParentSearch(initialData.parent_category_name ?? "");
            } else {
                setFormData(EMPTY_FORM);
                setParentSearch("");
            }

            setErrors({});
            setShowParentDropdown(false);
            setSubmitError(null);
        }
    }, [isOpen, isEdit, initialData]);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (
                comboBoxRef.current &&
                !comboBoxRef.current.contains(event.target)
            ) {
                setShowParentDropdown(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    const clearError = (field) => {
        setErrors((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        clearError(name);
    };

    const handleParentSearch = (e) => {
        setParentSearch(e.target.value);
        setFormData((prev) => ({ ...prev, parentCategory: "" }));
        clearError("parentCategory");
        setShowParentDropdown(true);
    };

    const handleSelectParent = (category) => {
        setParentSearch(category.category_name);
        setFormData((prev) => ({ ...prev, parentCategory: category.id }));
        clearError("parentCategory");
        setShowParentDropdown(false);
    };

    const filteredCategories = parentCategories.filter((category) =>
        category.category_name
            ?.toLowerCase()
            .includes(parentSearch.toLowerCase()),
    );

    const exactMatch = parentCategories.some(
        (category) =>
            category.category_name?.toLowerCase() ===
            parentSearch.trim().toLowerCase(),
    );

    const validate = () => {
        const nextErrors = {};

        const name = formData.categoryName.trim();

        const otherCategories = isEdit
            ? categories.filter((c) => c.id !== initialData.id)
            : categories;

        // --- NAME ---
        if (!name) {
            nextErrors.categoryName = "Category name is required";
        } else if (name.length < 2) {
            nextErrors.categoryName =
                "Category name must be at least 2 characters";
        } else if (
            otherCategories.some(
                (c) => c.category_name?.toLowerCase() === name.toLowerCase(),
            )
        ) {
            nextErrors.categoryName =
                "A category with this name already exists";
        }

        // --- PARENT ---
        if (parentSearch.trim() && !formData.parentCategory) {
            nextErrors.parentCategory = exactMatch
                ? "Please select the matching category from the list"
                : "No matching category — clear this field or pick one from the list";
        }

        // --- CATEGORY TYPE ---
        if (!formData.categoryType) {
            nextErrors.categoryType = "Please select a category type";
        }

        // --- STATUS ---
        if (!formData.status) {
            nextErrors.status = "Please select a status";
        }

        setErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!validate()) return;

        // Code is auto-generated by the backend, so it is only sent when editing
     const categoryData = {
    category_name: formData.categoryName.trim(),
    parent_category: formData.parentCategory || null,
    category_type: formData.categoryType,
    status: formData.status,
};

        try {
            setSaving(true);
            setSubmitError(null);

            if (onSave) {
                await onSave(categoryData);
            }
        } catch (err) {
            // Works for both a wrapped error ({ errors, message })
            // and the raw API body from .unwrap() ({ category_name: [...] })
            const fieldErrors =
                err?.errors && typeof err.errors === "object"
                    ? err.errors
                    : err && typeof err === "object"
                      ? err
                      : null;

            if (fieldErrors) {
                const mapped = {};

                Object.entries(fieldErrors).forEach(([field, messages]) => {
                    const key = BACKEND_FIELD_MAP[field];
                    if (key) mapped[key] = firstMessage(messages);
                });

                if (Object.keys(mapped).length) {
                    setErrors((prev) => ({ ...prev, ...mapped }));
                }
            }

            setSubmitError(
                (typeof err === "string" ? err : "") ||
                    firstMessage(err?.message) ||
                    firstMessage(err?.detail) ||
                    firstMessage(err?.non_field_errors) ||
                    "Something went wrong while saving. Please try again.",
            );
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <ModalOverlay>
            <ModalContainer>
                <ModalHeader>
                    <ModalTitle>
                        {isEdit ? "Edit Category" : "Add New Category"}
                    </ModalTitle>

                    <ModalSubtitle>
                        {isEdit
                            ? "Update this product or service category"
                            : "Create a new product or services category"}
                    </ModalSubtitle>
                </ModalHeader>

                <form onSubmit={handleSubmit} noValidate>
                    <FormRow>
                        {/* CODE (read-only, generated by the backend) */}
                        <FormGroup>
                            <Label>CODE</Label>
                            <Input
                                type="text"
                                value={isEdit ? (initialData.code ?? "") : ""}
                                placeholder="Auto-generated"
                                disabled
                                readOnly
                            />
                            {errors.code && (
                                <span style={errorStyle}>{errors.code}</span>
                            )}
                        </FormGroup>

                        {/* NAME */}
                        <FormGroup>
                            <Label>CATEGORY NAME</Label>
                            <Input
                                type="text"
                                name="categoryName"
                                value={formData.categoryName}
                                onChange={handleChange}
                                placeholder="Enter name"
                                aria-invalid={!!errors.categoryName}
                            />
                            {errors.categoryName && (
                                <span style={errorStyle}>
                                    {errors.categoryName}
                                </span>
                            )}
                        </FormGroup>

                        {/* PARENT */}
                        <FormGroup ref={comboBoxRef}>
                            <Label>PARENT CATEGORY</Label>

                            <ComboBoxWrapper>
                                <ComboBoxInput
                                    type="text"
                                    value={parentSearch}
                                    onChange={handleParentSearch}
                                    onFocus={() => setShowParentDropdown(true)}
                                    placeholder="Select Parent Category"
                                    aria-invalid={!!errors.parentCategory}
                                />

                                <FiChevronDown
                                    onClick={() =>
                                        setShowParentDropdown((prev) => !prev)
                                    }
                                />

                                {showParentDropdown && (
                                    <ComboBoxDropdown>
                                        {filteredCategories.map((category) => (
                                            <ComboBoxOption
                                                key={category.id}
                                                onClick={() =>
                                                    handleSelectParent(category)
                                                }
                                            >
                                                {category.category_name}
                                            </ComboBoxOption>
                                        ))}

                                        {filteredCategories.length === 0 &&
                                            parentSearch.trim() && (
                                                <NoCategory>
                                                    No existing category found
                                                </NoCategory>
                                            )}
                                    </ComboBoxDropdown>
                                )}
                            </ComboBoxWrapper>

                            {errors.parentCategory && (
                                <span style={errorStyle}>
                                    {errors.parentCategory}
                                </span>
                            )}
                        </FormGroup>

                        {/* TYPE */}
                        <FormGroup>
                            <Label>CATEGORY TYPE</Label>

                            <SelectWrapper>
                                <Select
                                    name="categoryType"
                                    value={formData.categoryType}
                                    onChange={handleChange}
                                    aria-invalid={!!errors.categoryType}
                                >
                                    <option value="">Product/Service</option>
                                    <option value="product">Product</option>
                                    <option value="service">Service</option>
                                </Select>

                                <FiChevronDown />
                            </SelectWrapper>

                            {errors.categoryType && (
                                <span style={errorStyle}>
                                    {errors.categoryType}
                                </span>
                            )}
                        </FormGroup>

                        {/* STATUS */}
                        <FormGroup>
                            <Label>STATUS</Label>

                            <SelectWrapper>
                                <Select
                                    name="status"
                                    value={formData.status}
                                    onChange={handleChange}
                                    aria-invalid={!!errors.status}
                                >
                                    <option value="">Active/Inactive</option>
                                    <option value="active">Active</option>
                                    <option value="inactive">Inactive</option>
                                </Select>

                                <FiChevronDown />
                            </SelectWrapper>

                            {errors.status && (
                                <span style={errorStyle}>{errors.status}</span>
                            )}
                        </FormGroup>
                    </FormRow>

                    {submitError && (
                        <div
                            role="alert"
                            style={{ color: "#e53935", fontSize: 13, marginTop: 8 }}
                        >
                            {submitError}
                        </div>
                    )}

                    <ButtonRow>
                        <CancelButton
                            type="button"
                            onClick={onClose}
                            disabled={saving}
                        >
                            CANCEL
                        </CancelButton>

                        <SaveButton type="submit" disabled={saving}>
                            <FiSave />
                            {saving
                                ? "SAVING..."
                                : isEdit
                                  ? "UPDATE CATEGORY"
                                  : "SAVE CATEGORY"}
                        </SaveButton>
                    </ButtonRow>
                </form>
            </ModalContainer>
        </ModalOverlay>
    );
};

export default CategoryModal;