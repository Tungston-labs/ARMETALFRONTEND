import React from "react";
import { PiDownloadSimple, PiEraser } from "react-icons/pi";
import { FiX } from "react-icons/fi";

import { ActionWrapper, IconButton } from "./CategoryActions.styles";

/* Each button shows only when its handler is passed, so a row can have
   just Download, or Edit + Delete, or all three. */
const CategoryActions = ({ row, onDownload, onEdit, onDelete }) => {
    const run = (handler) => (e) => {
        e.stopPropagation();
        handler?.(row);
    };

    return (
        <ActionWrapper>
            {onDownload && (
                <IconButton
                    type="button"
                    title="Download"
                    aria-label="Download"
                    onClick={run(onDownload)}
                >
                    <PiDownloadSimple size={18} />
                </IconButton>
            )}

            {onEdit && (
                <IconButton
                    type="button"
                    title="Edit"
                    aria-label="Edit"
                    onClick={run(onEdit)}
                >
                    <PiEraser size={14} />
                </IconButton>
            )}

            {onDelete && (
                <IconButton
                    type="button"
                    title="Delete"
                    $variant="danger"
                    aria-label="Delete"
                    $danger
                    onClick={run(onDelete)}
                >
                    <FiX size={14} />
                </IconButton>
            )}
        </ActionWrapper>
    );
};

export default CategoryActions;