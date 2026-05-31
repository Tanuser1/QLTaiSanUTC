import React, { lazy } from 'react';
import { Route, Navigate } from 'react-router-dom';

const KTVDashboard = lazy(() => import('../pages/KTV/KTVDashboard'));
const KTVLapBienBan = lazy(() => import('../pages/KTV/KTVLapBienBan'));
const KTVBienBan = lazy(() => import('../pages/KTV/KTVBienBan'));

export const ktvRouteElements = (
  <React.Fragment>
    <Route path="dashboard" element={<Navigate to="../yeucau" replace />} />
    <Route path="yeucau" element={<KTVDashboard />} />
    <Route path="yeucau/:id/lap-bien-ban" element={<KTVLapBienBan />} />
    <Route path="bienban" element={<KTVBienBan />} />
  </React.Fragment>
);
