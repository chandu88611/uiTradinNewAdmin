import React from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { isAdminUser, useGetProfileQuery } from "../services/userApi";

const RequireAdminAuth: React.FC = () => {
  const location = useLocation();

  const {
    data: profile,
    isLoading,
    isFetching,
    isError,
  } = useGetProfileQuery();

  if (isLoading || isFetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-slate-100">
        Validating admin session…
      </div>
    );
  }

  if (isError || !profile || !isAdminUser(profile)) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
};

export default RequireAdminAuth;