import React from "react";

const QunicLogo = ({ size = "100%", className = "" }) => {
  const uid = React.useId ? React.useId().replace(/:/g, "") : "qunic";
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="QunicApp Logo"
      style={{ display: "block", width: size, height: size, flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="45%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#0b2545" />
        </linearGradient>
        <linearGradient id={`${uid}-ring`} x1="16" y1="14" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
        <linearGradient id={`${uid}-tail`} x1="37" y1="37" x2="49" y2="49" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>

      {/* Rounded App Badge */}
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${uid}-bg)`} />
      <rect
        x="2.75"
        y="2.75"
        width="58.5"
        height="58.5"
        rx="15.25"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />

      {/* Geometric Q Ring */}
      <circle
        cx="30.5"
        cy="30.5"
        r="15.5"
        stroke={`url(#${uid}-ring)`}
        strokeWidth="5.2"
      />

      {/* Q Tail Accent */}
      <path
        d="M39.5 39.5L48.5 48.5"
        stroke={`url(#${uid}-tail)`}
        strokeWidth="5.4"
        strokeLinecap="round"
      />

      {/* Smart Inventory Isometric Cube Inside Q */}
      <path
        d="M30.5 21.5L38 25.7L30.5 29.9L23 25.7L30.5 21.5Z"
        fill="#ffffff"
      />
      <path
        d="M23 25.7L30.5 29.9V38.3L23 34.1V25.7Z"
        fill="#bfdbfe"
      />
      <path
        d="M38 25.7L30.5 29.9V38.3L38 34.1V25.7Z"
        fill="#38bdf8"
      />
    </svg>
  );
};

export default QunicLogo;
