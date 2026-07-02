import React from 'react';

export default function SortableTh({ label, field, sortBy, order, onSort }) {
  const active = sortBy === field;
  return (
    <th onClick={() => onSort(field)}>
      {label}
      {active && <span className="arrow">{order === 'asc' ? '▲' : '▼'}</span>}
    </th>
  );
}
