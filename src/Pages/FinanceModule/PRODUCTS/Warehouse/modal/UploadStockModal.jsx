import React, { useEffect, useRef, useState } from "react";
import { PiFileXls, PiUploadSimple, PiX } from "react-icons/pi";
import {
  Overlay, Modal, Header, Title, Subtitle, CloseButton,
  Section, SectionIcon, SectionBody, SectionTitle, Hint,
  OutlineButton, PrimaryButton,
  DropZone, UploadCircle, DropTitle, Or, Note, FileChip, RemoveFile, ErrorText,
  Footer,
} from "./UploadStockModalStyles";

const MAX_SIZE = 5 * 1024 * 1024; // 5 MB
const ALLOWED = /\.(xlsx|xls)$/i;

const validateFile = (file) => {
  if (!ALLOWED.test(file.name)) return "Only .xlsx or .xls files are allowed.";
  if (file.size > MAX_SIZE) return "File is larger than 5 MB.";
  return "";
};

export default function UploadStockModal({
  show,
  onClose,
  onDownloadTemplate,   // () => void
  onUpload,             // (file) => void | Promise
  loading = false,      // upload in progress
  templateLoading = false, // template download in progress
  error: serverError = "", // upload / template error message from the API
}) {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);

  // reset everything whenever the modal closes
  useEffect(() => {
    if (!show) {
      setFile(null);
      setError("");
      setDragging(false);
    }
  }, [show]);

  // close on Escape
  useEffect(() => {
    if (!show) return;
    const onKey = (e) => e.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [show, onClose]);

  if (!show) return null;

  const pickFile = (picked) => {
    if (!picked) return;
    const message = validateFile(picked);
    setError(message);
    setFile(message ? null : picked);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files?.[0]);
  };

  const handleInputChange = (e) => {
    pickFile(e.target.files?.[0]);
    e.target.value = ""; // allow choosing the same file again
  };

  const handleUpload = async () => {
    if (!file || loading) return;
    await onUpload?.(file);
  };

  return (
    <Overlay onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <Modal role="dialog" aria-modal="true" aria-labelledby="stock-upload-title">
        {/* ---------- Header ---------- */}
        <Header>
          <div>
            <Title id="stock-upload-title">Update stock from Excel</Title>
            <Subtitle>Bulk update product stock across warehouses.</Subtitle>
          </div>
          <CloseButton type="button" onClick={onClose} aria-label="Close">
            <PiX />
          </CloseButton>
        </Header>

        {/* ---------- Download template ---------- */}
        <Section>
          <SectionIcon><PiFileXls /></SectionIcon>
          <SectionBody>
            <SectionTitle>Download the template</SectionTitle>
            <Hint>
              Fill it in without changing the column names: Product code, Item,
              Warehouse, Batch, Qty.
            </Hint>
            <OutlineButton
              type="button"
              onClick={onDownloadTemplate}
              disabled={templateLoading}
            >
              <PiFileXls /> {templateLoading ? "Downloading..." : "Download template"}
            </OutlineButton>
          </SectionBody>
        </Section>

        {/* ---------- Upload file ---------- */}
        <Section>
          <SectionIcon><PiFileXls /></SectionIcon>
          <SectionBody>
            <SectionTitle>Upload your file</SectionTitle>

            <DropZone
              $active={dragging}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <UploadCircle><PiUploadSimple /></UploadCircle>

              {file ? (
                <FileChip>
                  <PiFileXls />
                  <span>{file.name}</span>
                  <RemoveFile
                    type="button"
                    onClick={() => setFile(null)}
                    disabled={loading}
                    aria-label="Remove file"
                  >
                    <PiX />
                  </RemoveFile>
                </FileChip>
              ) : (
                <>
                  <DropTitle>Drag and drop your Excel file here</DropTitle>
                  <Or>Or</Or>
                </>
              )}

              <OutlineButton
                type="button"
                onClick={() => inputRef.current?.click()}
                disabled={loading}
              >
                {file ? "Choose another file" : "Choose a file"}
              </OutlineButton>

              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls"
                hidden
                onChange={handleInputChange}
              />

              {error ? <ErrorText>{error}</ErrorText> : <Note>.xlsx or .xls, up to 5 MB</Note>}
            </DropZone>

            {/* Error returned by the server (bad rows, unknown warehouse, etc.) */}
            {serverError && (
              <ErrorText role="alert" style={{ marginTop: 12, whiteSpace: "pre-line" }}>
                {serverError}
              </ErrorText>
            )}
          </SectionBody>
        </Section>

        {/* ---------- Actions ---------- */}
        <Footer>
          <OutlineButton type="button" $dark onClick={onClose} disabled={loading}>
            Cancel
          </OutlineButton>
          <PrimaryButton type="button" disabled={!file || loading} onClick={handleUpload}>
            <PiFileXls />
            {loading ? "Uploading..." : "Upload & Update"}
          </PrimaryButton>
        </Footer>
      </Modal>
    </Overlay>
  );
}