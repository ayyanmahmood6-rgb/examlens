import React from "react";

export default function FivePetalAsterisk({
  className = "",
  color = "currentColor",
  style,
}) {
  const angles = [0, 72, 144, 216, 288];
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <g fill={color}>
        {angles.map((deg) => (
          <path
            key={deg}
            d="M50 47 C45.2 35 41.5 22 44.5 13 C46.4 7.5 53.6 7.5 55.5 13 C58.5 22 54.8 35 50 47 Z"
            transform={`rotate(${deg} 50 50)`}
          />
        ))}
        <circle cx="50" cy="50" r="6.5" />
      </g>
    </svg>
  );
}
