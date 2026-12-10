import React, { useMemo, useState } from "react";
import { ClipLoader } from "react-spinners";
import { FiChevronRight } from "react-icons/fi";

import {
  Container,
  TableScrollContainer,
  StyledTable,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  EmptyState,
  LoadingState,
  LoadingContent,
  TotalRow,
  TotalDebit,
  TotalCredit,
  TotalBalance,
  ExpandToggle,
  ExpandedTr,
  ExpandedTd,
} from "./ReusableTable.styles";

const getColumnKey = (column, index) =>
  column.accessor ?? column.key ?? column.id ?? `column-${index}`;

const getAccessor = (column) =>
  column.accessor ?? column.key ?? column.id;

const getColumnLabel = (column) =>
  column.header ?? column.label ?? column.title ?? "";

const getCellValue = (row, column) => {
  const accessor = getAccessor(column);
  if (!accessor) return undefined;

  return String(accessor)
    .split(".")
    .reduce((value, key) => value?.[key], row);
};

/* Shows the browser tooltip only when the text is actually cut off */
const showFullTextOnHover = (event) => {
  const cell = event.currentTarget;

  if (cell.scrollWidth > cell.clientWidth) {
    cell.title = cell.innerText;
  } else {
    cell.removeAttribute("title");
  }
};

const ReusableTable = ({
  columns = [],
  data = [],
  loading = false,
  onRowClick,
  emptyMessage = "No Records Found",
  loadingMessage = "Loading...",
  totalRow,
  totalRowLabel = "TOTAL",
  autoLayout = false,
  renderExpandedRow, // (row) => node. Passing it turns on expandable rows
  canExpand = () => true, // (row) => boolean
}) => {
  const [sortKey, setSortKey] = useState("");
  const [sortDirection, setSortDirection] = useState("asc");
  const [expandedKeys, setExpandedKeys] = useState(() => new Set());

  const expandable = typeof renderExpandedRow === "function";

  const safeColumns = Array.isArray(columns) ? columns : [];
  const safeData = Array.isArray(data) ? data : [];
  const totalCols = Math.max(safeColumns.length + (expandable ? 1 : 0), 1);

  const toggleRow = (key) =>
    setExpandedKeys((previous) => {
      const next = new Set(previous);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const handleSort = (key) => {
    if (!key) return;

    if (sortKey === key) {
      setSortDirection((previous) => (previous === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDirection("asc");
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return safeData;

    return [...safeData].sort((a, b) => {
      const first = getCellValue(a, { accessor: sortKey });
      const second = getCellValue(b, { accessor: sortKey });

      if (first == null && second == null) return 0;
      if (first == null) return 1;
      if (second == null) return -1;

      let result;

      if (typeof first === "number" && typeof second === "number") {
        result = first - second;
      } else {
        result = String(first).localeCompare(String(second), undefined, {
          numeric: true,
          sensitivity: "base",
        });
      }

      return sortDirection === "asc" ? result : -result;
    });
  }, [safeData, sortKey, sortDirection]);

  const renderCell = (column, row, rowIndex) => {
    if (typeof column.render === "function") return column.render(row, rowIndex);
    if (typeof column.cell === "function") return column.cell(row, rowIndex);

    const value = getCellValue(row, column);
    return value == null || value === "" ? "—" : String(value);
  };

  return (
    <Container>
      <TableScrollContainer>
        <StyledTable $autoLayout={autoLayout}>
          <colgroup>
            {expandable && <col style={{ width: 48 }} />}
            {safeColumns.map((column, index) => (
              <col
                key={getColumnKey(column, index)}
                data-priority={column.priority ?? 1}
                style={{ width: column.width || "auto" }}
              />
            ))}
          </colgroup>

          <Thead>
            <Tr>
              {expandable && <Th aria-label="Expand" />}

              {safeColumns.map((column, index) => {
                const accessor = getAccessor(column);
                const sortable = column.sortable !== false && Boolean(accessor);

                return (
                  <Th
                    key={getColumnKey(column, index)}
                    data-priority={column.priority ?? 1}
                    onClick={() => sortable && handleSort(accessor)}
                    style={{ cursor: sortable ? "pointer" : "default" }}
                  >
                    {getColumnLabel(column)}
                    {sortable &&
                      sortKey === accessor &&
                      (sortDirection === "asc" ? " ▲" : " ▼")}
                  </Th>
                );
              })}
            </Tr>
          </Thead>

          <Tbody>
            {loading ? (
              <Tr key="table-loading">
                <Td colSpan={totalCols}>
                  <LoadingState>
                    <LoadingContent>
                      <ClipLoader size={22} color="#F78926" data-testid="clip-loader" />
                      <span>{loadingMessage}</span>
                    </LoadingContent>
                  </LoadingState>
                </Td>
              </Tr>
            ) : sortedData.length === 0 ? (
              <Tr key="table-empty">
                <Td colSpan={totalCols}>
                  <EmptyState>{emptyMessage}</EmptyState>
                </Td>
              </Tr>
            ) : (
              sortedData.map((row, rowIndex) => {
                const rowKey =
                  row.id ??
                  row.pk ??
                  row.uuid ??
                  row.account_number ??
                  row.transaction_id ??
                  `row-${rowIndex}`;

                const isOpen = expandable && expandedKeys.has(rowKey);

                return (
                  <React.Fragment key={rowKey}>
                    <Tr
                      onClick={() => onRowClick?.(row)}
                      style={onRowClick ? { cursor: "pointer" } : undefined}
                    >
                      {expandable && (
                        <Td>
                          {canExpand(row) && (
                            <ExpandToggle
                              type="button"
                              $open={isOpen}
                              aria-expanded={isOpen}
                              aria-label={isOpen ? "Hide details" : "Show details"}
                              onClick={(event) => {
                                event.stopPropagation();
                                toggleRow(rowKey);
                              }}
                            >
                              <FiChevronRight size={16} />
                            </ExpandToggle>
                          )}
                        </Td>
                      )}

                      {safeColumns.map((column, columnIndex) => {
                        const columnKey = getColumnKey(column, columnIndex);

                        return (
                          <Td
                            key={`${rowKey}-${columnKey}`}
                            data-priority={column.priority ?? 1}
                            $maxWidth={column.maxWidth}
                            onMouseEnter={showFullTextOnHover}
                          >
                            {renderCell(column, row, rowIndex)}
                          </Td>
                        );
                      })}
                    </Tr>

                    {isOpen && (
                      <ExpandedTr>
                        <ExpandedTd colSpan={totalCols}>
                          {renderExpandedRow(row, rowIndex)}
                        </ExpandedTd>
                      </ExpandedTr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </Tbody>

          {totalRow && !loading && (
            <tfoot>
              <TotalRow>
                {expandable && <Td />}
                {safeColumns.map((column, index) => {
                  const accessor = column.accessor ?? column.key ?? column.id;
                  const columnKey = getColumnKey(column, index);

                  const value =
                    index === 0 ? totalRowLabel : (totalRow[accessor] ?? "");

                  let content = value;

                  if (accessor === "debit") content = <TotalDebit>{value}</TotalDebit>;
                  else if (accessor === "credit") content = <TotalCredit>{value}</TotalCredit>;
                  else if (accessor === "balance") content = <TotalBalance>{value}</TotalBalance>;

                  return <Td key={`total-${columnKey}`}>{content}</Td>;
                })}
              </TotalRow>
            </tfoot>
          )}
        </StyledTable>
      </TableScrollContainer>
    </Container>
  );
};

export default ReusableTable;