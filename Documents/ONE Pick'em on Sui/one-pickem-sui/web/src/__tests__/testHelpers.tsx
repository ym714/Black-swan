/**
 * Test Helpers
 * 
 * Common utilities for testing React components
 */

import React, { ReactElement } from 'react';
import { WalletProvider } from '../lib/walletContext';

/**
 * Wrapper component that provides WalletProvider for tests
 */
export function TestWrapper({ children }: { children: React.ReactNode }) {
  return <WalletProvider>{children}</WalletProvider>;
}

/**
 * Render a component with WalletProvider
 */
export function renderWithWalletProvider(component: ReactElement) {
  const { render } = require('@testing-library/react');
  return render(<TestWrapper>{component}</TestWrapper>);
}

