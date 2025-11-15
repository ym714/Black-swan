import React from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import AppRoutes from './AppRoutes';
import { UniswapWalletButton } from './components/wallet/UniswapWalletButton';
import './App.css';

function AppContent() {
  const location = useLocation();
  const isDashboard = location.pathname === '/dashboard' || location.pathname === '/';

  return (
    <div className="App">
      {!isDashboard && (
        <header className="app-header">
          <div className="header-content">
            <h1 className="app-title">ONE Pick'em</h1>
            <UniswapWalletButton />
          </div>
        </header>
      )}
      <AppRoutes />
    </div>
  );
}

function App() {
  return (
    <BrowserRouter
      future={{
        v7_startTransition: true,
        v7_relativeSplatPath: true,
      }}
    >
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
