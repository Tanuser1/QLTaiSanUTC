import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { ProtectedLayout, adminRouteElements } from './AdminRoutes';
import { giaoVienRouteElements } from './GiaoVienRoutes';
import { ktvRouteElements } from './KTVRoutes';
import { bghRouteElements } from './BGHRoutes';

const LoginPage = lazy(() => import('../pages/Auth/LoginPage'));

/**
 * AppRoutes – cấu hình routing toàn ứng dụng.
 *
 * Cấu trúc:
 *   /              → redirect /login
 *   /login         → LoginPage (AuthLayout bên trong)
 *   /dashboard/*   → ProtectedLayout (Admin only — allowedRoles=['admin'])
 *   /bgh/*         → ProtectedLayout (BGH — sẽ thêm ở bước sau)
 *   /ktv/*         → ProtectedLayout (KyThuat — sẽ thêm ở bước sau)
 *   /giaovien/*    → ProtectedLayout (GiaoVien — sẽ thêm ở bước sau)
 *   *              → redirect /login
 *
 * AuthProvider wrap toàn bộ để mọi component đều dùng được useAuthContext().
 */
const AppRoutes: React.FC = () => {
  return (
    <AuthProvider>
      <Suspense fallback={<div className="min-h-screen bg-[#f8f9fa]" />}>
      <Routes>
        {/* ── AUTH ── */}
        <Route path="/"        element={<Navigate to="/login" replace />} />
        <Route path="/login"    element={<LoginPage />} />

        {/* ── ADMIN (admin only) ── */}
        <Route element={<ProtectedLayout allowedRoles={['admin']} />}>
          {adminRouteElements}
        </Route>

        {/* ── GIAO VIEN (teacher only) ── */}
        <Route path="/giaovien" element={<ProtectedLayout allowedRoles={['teacher']} />}>
          {giaoVienRouteElements}
        </Route>

        {/* ── KTV (technician only) ── */}
        <Route path="/ktv" element={<ProtectedLayout allowedRoles={['technician']} />}>
          {ktvRouteElements}
        </Route>

        {/* ── BGH (bgh only) ── */}
        <Route path="/bgh" element={<ProtectedLayout allowedRoles={['bgh']} />}>
          {bghRouteElements}
        </Route>

        {/* ── CATCH-ALL ── */}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
      </Suspense>
    </AuthProvider>
  );
};

export default AppRoutes;

