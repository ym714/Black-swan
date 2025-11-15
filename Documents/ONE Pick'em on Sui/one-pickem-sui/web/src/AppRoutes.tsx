import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Passport from './pages/Passport';
import Picks from './pages/Picks';
import Crystal from './pages/Crystal';
import Predictions from './pages/Predictions';

/**
 * AppRoutes component - Contains all route definitions
 * Separated from App.tsx to allow testing without BrowserRouter
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/passport" element={<Passport />} />
      <Route path="/picks" element={<Picks />} />
      <Route path="/crystal" element={<Crystal />} />
      <Route path="/predictions" element={<Predictions />} />
    </Routes>
  );
}

