import styled, { css } from "styled-components";

const colors = {
  primary: "#F78926",
  primaryHover: "#e87814",
  border: "#ECECEC",
  text: "#2D2D2D",
  secondaryText: "#7B7B7B",
  background: "#FFFFFF",
  hover: "#FFF8F1",
  success: "#16A34A",
  danger: "#EF4444",
  warning: "#F59E0B",
};

export const Container = styled.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 0;
  background: ${colors.background};
`;

/* =========================================================
   SINGLE SCROLL WRAPPER
   (both horizontal AND vertical scroll happen here now,
   so the header and body always move together)
========================================================= */

export const TableScrollContainer = styled.div`
  width: 100%;
  max-height: 100vh;
  overflow-x: auto;
  overflow-y: auto;

  border-radius: 5px;
  background: ${colors.background};

  /* Firefox */
  scrollbar-width: thin;
  scrollbar-color: #d7d7d7 transparent;

  /* Chrome / Edge / Safari */
  &::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: #d7d7d7;
    border-radius: 10px;
  }
`;

/* =========================================================
   TABLE
========================================================= */

export const StyledTable = styled.table`
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  table-layout: ${({ $autoLayout }) => ($autoLayout ? "auto" : "fixed")};
  min-width: ${({ $autoLayout }) => ($autoLayout ? "100%" : "1200px")};
`;

/* =========================================================
   HEADER
========================================================= */

export const Thead = styled.thead`
  position: sticky;
  top: 0;
  z-index: 10;
`;

export const Tbody = styled.tbody``;

/* =========================================================
   ROW
========================================================= */

export const Tr = styled.tr`
  transition: 0.3s;

  &:hover {
    background: ${colors.hover};
  }
`;

/* =========================================================
   HEADER CELL
========================================================= */

export const Th = styled.th`
  background: #DD6F02;
  color: white;

  padding: 10px 8px;

  text-align: left;

  font-size: 13px;
  font-weight: 600;

  white-space: normal;
  vertical-align: middle;

  position: sticky;
  top: 0;
  z-index: 10;

  &:first-child {
    border-radius: 5px 0 0 0;
  }

  &:last-child {
    border-radius: 0 5px 0 0;
  }
`;

/* =========================================================
   TABLE CELL
========================================================= */

export const Td = styled.td`
  padding: 10px 8px;

  border-bottom: 1px solid ${colors.border};
  text-align: left;

  font-size: 14px;
  color: ${colors.text};
  font-weight: 400;

  /* show the standard width, cut the rest with "..." */
  max-width: ${({ $maxWidth }) => $maxWidth || "220px"};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
/* =========================================================
   EMPTY STATE
========================================================= */

export const EmptyState = styled.div`
  width: 100%;
  text-align: center;
  padding: 50px;
  color: #888;
`;

/* =========================================================
   EMPLOYEE
========================================================= */

export const EmployeeCell = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

export const EmployeeInfo = styled.div`
  display: flex;
  flex-direction: column;
`;

export const EmployeeName = styled.div`
  font-size: 15px;
  font-weight: 500;
  color: ${colors.text};
`;

export const EmployeeEmail = styled.div`
  font-size: 12px;
  color: ${colors.secondaryText};
  margin-top: 3px;
`;

/* =========================================================
   STATUS
========================================================= */

export const Status = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;

  min-width: 80px;

  padding: 6px 12px;

  border-radius: 20px;

  font-size: 12px;
  font-weight: 600;

  white-space: nowrap;

  ${({ $status }) =>
    $status === "Present" &&
    css`
      color: #15803d;
      background: #dcfce7;
    `}

  ${({ $status }) =>
    $status === "Absent" &&
    css`
      color: #dc2626;
      background: #fee2e2;
    `}

  ${({ $status }) =>
    $status === "On Leave" &&
    css`
      color: #d97706;
      background: #fef3c7;
    `}

  ${({ $status }) =>
    $status === "Half Day" &&
    css`
      color: #2563eb;
      background: #dbeafe;
    `}

  ${({ $status }) =>
    $status === "N/A" &&
    css`
      color: #6b7280;
      background: #f3f4f6;
    `}
`;

/* =========================================================
   ACTIONS
========================================================= */

export const ActionWrapper = styled.div`
  display: flex;
  gap: 8px;
`;

export const IconButton = styled.button`
  width: 34px;
  height: 34px;

  border-radius: 8px;
  border: 1px solid ${colors.border};

  background: white;

  display: flex;
  align-items: center;
  justify-content: center;

  cursor: pointer;

  transition: 0.25s;

  &:hover {
    background: #f5f5f5;
  }

  svg {
    font-size: 15px;
  }
`;

export const LoadingState = styled.div`
  min-height: 180px;

  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
`;

export const LoadingContent = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;

  gap: 10px;

  color: #6b7280;

  font-size: 14px;
  font-weight: 500;
`;
export const TotalRow = styled.tr`
  background: #f8e5d1;

  td {
    padding: 10px 8px;
    font-size: 13px;
    font-weight: 700;
    color: ${colors.text};
    border-bottom: none;
    border-top: 1px solid #e5c9a3;
  }

  &:hover {
    background: #f8e5d1;
  }
`;

export const TotalDebit = styled.span`
  color: ${colors.danger};
`;

export const TotalCredit = styled.span`
  color: ${colors.success};
`;

export const TotalBalance = styled.span`
  color: ${colors.warning};
`;
export const ExpandToggle = styled.button`
  width: 26px;
  height: 26px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  border: 1px solid ${colors.border};
  border-radius: 6px;
  color: ${colors.text};
  cursor: pointer;

  &:hover {
    background: #f5f5f5;
  }

  svg {
    transition: transform 0.2s ease;
    transform: rotate(${({ $open }) => ($open ? "90deg" : "0deg")});
  }
`;

export const ExpandedTr = styled.tr`
  &:hover {
    background: transparent;
  }
`;

export const ExpandedTd = styled.td`
  padding: 0;
  background: #fffaf4;
  border-bottom: 1px solid ${colors.border};
  white-space: normal;
`;