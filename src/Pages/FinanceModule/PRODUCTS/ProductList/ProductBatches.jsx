import React from "react";
import styled from "styled-components";

const num = (v) => Number(v) || 0;
const fmt = (v) =>
  num(v).toLocaleString(undefined, { maximumFractionDigits: 2 });

/* expired / expiring within 30 days */
const expiryState = (date) => {
  if (!date) return null;
  const days = Math.ceil((new Date(date) - new Date()) / 86400000);
  if (days < 0) return "expired";
  if (days <= 30) return "soon";
  return null;
};

const ProductBatches = ({ product }) => {
  const batches = product.batches || [];

  const totalStock = batches.reduce((s, b) => s + num(b.current_stock), 0);
  const totalReserved = batches.reduce((s, b) => s + num(b.reserved_qty), 0);
  const warehouses = new Set(batches.map((b) => b.warehouse)).size;

  const summary = [
    { label: "Batches", value: product.total_batches ?? batches.length },
    { label: "Warehouses", value: warehouses },
    { label: "Total Stock", value: `${fmt(product.total_stock ?? totalStock)} ${product.unit || ""}` },
    { label: "Reserved", value: fmt(product.total_reserved_stock ?? totalReserved) },
    { label: "Available", value: fmt(totalStock - totalReserved) },
    { label: "Inventory Value", value: fmt(product.inventory_value) },
  ];

  return (
    <Panel>
      <Summary>
        {summary.map((s) => (
          <Chip key={s.label}>
            <span>{s.label}</span>
            <strong>{s.value}</strong>
          </Chip>
        ))}
      </Summary>

      <Scroll>
        <Inner>
          <thead>
            <tr>
              <th>Batch No.</th>
              <th>Warehouse</th>
              <th>Expiry</th>
              <th>Cost</th>
              <th>Selling</th>
              <th>Opening</th>
              <th>Current</th>
              <th>Reserved</th>
              <th>Available</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => {
              const expiry = expiryState(b.expiry_date);
              return (
                <tr key={b.id}>
                  <td>{b.batch_number}</td>
                  <td>
                    {b.warehouse_name}
                    {b.warehouse_code ? ` (${b.warehouse_code})` : ""}
                  </td>
                  <td>
                    {b.expiry_date || "—"}
                    {expiry === "expired" && <Tag $c="#dc2626">Expired</Tag>}
                    {expiry === "soon" && <Tag $c="#d97706">Expiring</Tag>}
                  </td>
                  <td>{fmt(b.cost_price)}</td>
                  <td>{fmt(b.selling_price)}</td>
                  <td>{fmt(b.opening_stock_qty)}</td>
                  <td>{fmt(b.current_stock)}</td>
                  <td>{fmt(b.reserved_qty)}</td>
                  <td>{fmt(b.available_quantity)}</td>
                  <td>
                    <Tag $c={b.status === "active" ? "#16a34a" : "#6b7280"}>
                      {b.status}
                    </Tag>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Inner>
      </Scroll>
    </Panel>
  );
};

export default ProductBatches;

/* ---------- styles ---------- */

const Panel = styled.div`
  padding: 14px 16px 16px 56px;

  @media (max-width: 600px) {
    padding: 12px;
  }
`;

const Summary = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 12px;
`;

const Chip = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 110px;
  padding: 8px 12px;
  background: #fff;
  border: 1px solid #ececec;
  border-radius: 6px;

  span {
    font-size: 11px;
    text-transform: uppercase;
    color: #7b7b7b;
  }
  strong {
    font-size: 14px;
    color: #2d2d2d;
  }
`;

const Scroll = styled.div`
  overflow-x: auto;
  background: #fff;
  border: 1px solid #ececec;
  border-radius: 6px;
`;

const Inner = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 13px;

  th,
  td {
    padding: 8px 10px;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid #f0f0f0;
  }
  th {
    font-size: 12px;
    font-weight: 600;
    color: #555;
    background: #fafafa;
  }
  tbody tr:last-child td {
    border-bottom: none;
  }
`;

const Tag = styled.span`
  display: inline-block;
  margin-left: 6px;
  padding: 2px 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: capitalize;
  color: ${({ $c }) => $c};
  background: ${({ $c }) => `${$c}1a`};
  border-radius: 10px;
`;