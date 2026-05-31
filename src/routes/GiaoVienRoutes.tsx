import React, { lazy } from 'react';
import { Route } from 'react-router-dom';

const GVDashboard = lazy(() => import('../pages/GiaoVien/GVDashboard'));
const GVYeuCau = lazy(() => import('../pages/GiaoVien/GVYeuCau'));
const GVGuiYeuCau = lazy(() => import('../pages/GiaoVien/GVGuiYeuCau'));

export const giaoVienRouteElements = (
  <React.Fragment>
    <Route path="dashboard" element={<GVDashboard />} />
    <Route path="yeucau" element={<GVYeuCau />} />
    <Route path="yeucau/tao-moi" element={<GVGuiYeuCau />} />
  </React.Fragment>
);
