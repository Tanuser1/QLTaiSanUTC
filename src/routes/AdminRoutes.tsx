import React, { lazy } from 'react';
import { Route, Outlet, Navigate } from 'react-router-dom';
import { AdminLayout } from '../components/layout/AdminLayout';
import { DeviceCategoryProvider } from '../contexts/DeviceCategoryContext';
import { useAuthContext } from '../contexts/AuthContext';
import type { UserRole } from '../types/auth.types';

// ── Pages ──────────────────────────────────────────────────────────
const DashboardPage                = lazy(() => import('../pages/Dashboard/DashboardPage'));
const DeviceByCategoryPage         = lazy(() => import('../pages/DeviceManagement/DeviceByCategoryPage'));
const AssetDetailPage              = lazy(() => import('../pages/DeviceManagement/AssetDetailPage'));
const RoomListPage                 = lazy(() => import('../pages/RoomManagement/RoomListPage'));
const RepairRoomPage               = lazy(() => import('../pages/RoomManagement/RepairRoomPage'));
const DeviceRequestPage            = lazy(() => import('../pages/RoomManagement/DeviceRequestPage'));
const SupplierManagementPage       = lazy(() => import('../pages/TaskManagement/SupplierManagementPage'));
const UserManagementPage           = lazy(() => import('../pages/TaskManagement/UserManagementPage'));
const DeviceCategoryManagementPage = lazy(() => import('../pages/TaskManagement/DeviceCategoryManagementPage'));
const StatByDeviceTypePage         = lazy(() => import('../pages/Reports/StatByDeviceTypePage'));
const StatByDepartmentPage         = lazy(() => import('../pages/Reports/StatByDepartmentPage'));
const MaintenanceHistoryPage       = lazy(() => import('../pages/Reports/MaintenanceHistoryPage'));
const LiquidatedDevicePage         = lazy(() => import('../pages/Reports/LiquidatedDevicePage'));
const StatByRoomPage               = lazy(() => import('../pages/Reports/StatByRoomPage'));

// ─────────────────────────────────────────────────────────────────────────────
// ProtectedLayout
// Bảo vệ routes: kiểm tra đăng nhập + vai trò.
// Props:
//   allowedRoles — nếu undefined thì chỉ yêu cầu đăng nhập, không check role
// ─────────────────────────────────────────────────────────────────────────────
interface ProtectedLayoutProps {
  allowedRoles?: UserRole[];
}

export const ProtectedLayout: React.FC<ProtectedLayoutProps> = ({ allowedRoles }) => {
  const { user, homeRoute } = useAuthContext();

  // Chưa đăng nhập → login
  if (!user) return <Navigate to="/login" replace />;

  // Vào route không có quyền → redirect về dashboard của role hiện tại
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={homeRoute} replace />;
  }

  return (
    <DeviceCategoryProvider>
      <AdminLayout>
        <Outlet />
      </AdminLayout>
    </DeviceCategoryProvider>
  );
};

export const adminRouteElements = (
  <>
    <Route path="/dashboard"             element={<DashboardPage />} />

    {/* Thiết bị */}
    <Route path="/assets"                element={<DeviceByCategoryPage />} />
    <Route path="/assets/:id"            element={<AssetDetailPage />} />

    {/* Phòng & Khoa */}
    <Route path="/departments"           element={<RoomListPage />} />

    {/* Yêu cầu hỗ trợ */}
    <Route path="/requests"              element={<DeviceRequestPage />} />

    {/* Biên bản sửa chữa */}
    <Route path="/maintenance"           element={<RepairRoomPage />} />

    {/* Quản lý */}
    <Route path="/tasks/suppliers"       element={<SupplierManagementPage />} />
    <Route path="/tasks/categories"      element={<DeviceCategoryManagementPage />} />

    {/* Báo cáo */}
    <Route path="/reports/by-type"       element={<StatByDeviceTypePage />} />
    <Route path="/reports/by-department" element={<StatByDepartmentPage />} />
    <Route path="/reports/by-room"       element={<StatByRoomPage />} />
    <Route path="/reports/maintenance"   element={<MaintenanceHistoryPage />} />
    <Route path="/reports/disposal"      element={<LiquidatedDevicePage />} />

    {/* Người dùng */}
    <Route path="/users"                 element={<UserManagementPage />} />
  </>
);
