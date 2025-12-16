import { Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { adminProtectedRoutes, publicRoutes } from "./routes";
import AdminLayout from "./layouts/AdminLayout";
import RequireAdminAuth from "./RequireAdminAuth";

const Skeleton = () => <div>Loading…</div>;

const Router = () => {
  return (
    <Routes>
      {/* 🔓 PUBLIC / AUTH ROUTES */}
      {publicRoutes.map((route, i) => (
        <Route
          key={`public-${i}`}
          path={route.path}
          element={
            <Suspense fallback={<Skeleton />}>
              <route.element />
            </Suspense>
          }
        />
      ))}

      {/* 🔐 PROTECTED ADMIN TREE */}
      <Route 
      // element={<RequireAdminAuth />
        
      // }
      >
        <Route element={<AdminLayout />}>
          {adminProtectedRoutes.map((route, i) => (
            <Route
              key={`admin-${i}`}
              path={route.path}
              element={
                <Suspense fallback={<Skeleton />}>
                  <route.element />
                </Suspense>
              }
            />
          ))}
        </Route>
      </Route>

      {/* DEFAULT REDIRECT */}
      <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />

      {/* 404 → LOGIN */}
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
};

export default Router;
