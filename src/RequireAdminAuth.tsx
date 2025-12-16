// src/routes/RequireAdminAuth.tsx
import React from "react";
import { useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const RequireAdminAuth: React.FC = () => {
  const location = useLocation();

  const reduxToken = useSelector(
    (state: any) => state.auth?.token
  );

  const storedToken =
    typeof window !== "undefined"
      ? localStorage.getItem("gat_admin_token")
      : null;

  const hasToken = !!(reduxToken || storedToken);

  if (!hasToken) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{ from: location.pathname || "/admin/dashboard" }}
      />
    );
  }

  // ✅ Auth OK → render nested routes (AdminLayout will be one of them)
  return <Outlet />;
};

export default RequireAdminAuth;
