import React from "react";

const QunicLogo = ({ size = "100%", className = "", style = {} }) => {
  return (
    <img
      src="/qunic.ico"
      alt="QunicApp Logo"
      className={className}
      style={{
        display: "block",
        width: size,
        height: size,
        objectFit: "contain",
        borderRadius: "8px",
        flexShrink: 0,
        ...style,
      }}
    />
  );
};

export default QunicLogo;
