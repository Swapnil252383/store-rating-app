import React, { useState } from 'react';

export default function StarRating({ value = 0, onRate, disabled = false }) {
  const [hovered, setHovered] = useState(0);

  return (
    <span className="stars">
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className="star"
          onMouseEnter={() => !disabled && setHovered(n)}
          onMouseLeave={() => !disabled && setHovered(0)}
          onClick={() => !disabled && onRate && onRate(n)}
          style={{ cursor: disabled ? 'default' : 'pointer' }}
        >
          {(hovered || value) >= n ? '★' : '☆'}
        </span>
      ))}
    </span>
  );
}
