import React from "react";
import { Navigate } from "react-router-dom";
import Cookies from "js-cookie";
import { clearAdminSession, isTokenValidAndUnexpired } from "./sessionUtils";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const token = Cookies.get("token");
  const hasValidToken = isTokenValidAndUnexpired(token);

  if (!hasValidToken) {
    if (token) {
      clearAdminSession();
    }
    return <Navigate to="/login" replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const role = (Cookies.get("role") || "").trim().toLowerCase();
    const normalizedAllowed = allowedRoles.map((r) => String(r).trim().toLowerCase());
    if (!role) {
      return <Navigate to="/login" replace />;
    }
    if (!normalizedAllowed.includes(role)) {
      return <Navigate to="/dashboard" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;