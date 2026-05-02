import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

type StoredAdminUser = {
  id?: string;
  _id?: string;
  email?: string;
  name?: string;
  role?: string;
};

const getStoredAdminUser = (): StoredAdminUser | null => {
  try {
    const rawUser = localStorage.getItem("adminUser");
    if (!rawUser) return null;

    return JSON.parse(rawUser) as StoredAdminUser;
  } catch {
    localStorage.removeItem("adminUser");
    localStorage.removeItem("adminAccessToken");
    return null;
  }
};

const AdminProtectedRoute: React.FC = () => {
  const location = useLocation();

  const token = localStorage.getItem("adminAccessToken");
  const user = getStoredAdminUser();

  const isAdmin = String(user?.role || "").toLowerCase() === "admin";

  if (!token || !user || !isAdmin) {
    localStorage.removeItem("adminAccessToken");
    localStorage.removeItem("adminUser");

    return (
      <Navigate
        to="/auth/signin"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
};

export default AdminProtectedRoute;