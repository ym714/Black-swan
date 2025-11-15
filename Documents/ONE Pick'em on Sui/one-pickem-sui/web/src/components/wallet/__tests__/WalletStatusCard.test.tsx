/**
 * TDD: WalletStatusCard Tests
 * 
 * Tests for the wallet status UI component that displays connection state
 * and integrates ConnectButton from @mysten/dapp-kit
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { WalletStatusCard } from '../WalletStatusCard';

// Create a mock function for useCurrentAccount
const mockUseCurrentAccount = vi.fn(() => null);

// Mock @mysten/dapp-kit
vi.mock('@mysten/dapp-kit', () => ({
  useCurrentAccount: () => mockUseCurrentAccount(),
}));

// Mock UniswapWalletButton
vi.mock('../UniswapWalletButton', () => ({
  UniswapWalletButton: () => (
    <button data-testid="uniswap-wallet-button">Connect Wallet</button>
  ),
}));

describe('WalletStatusCard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCurrentAccount.mockReturnValue(null);
  });

  it('should render UniswapWalletButton when not connected', () => {
    mockUseCurrentAccount.mockReturnValue(null);

    render(<WalletStatusCard />);

    expect(screen.getByTestId('uniswap-wallet-button')).toBeInTheDocument();
  });

  it('should display "Not connected" when wallet is not connected', () => {
    mockUseCurrentAccount.mockReturnValue(null);

    render(<WalletStatusCard />);

    expect(screen.getByText(/not connected/i)).toBeInTheDocument();
  });

  it('should display shortened address when connected', () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });

    render(<WalletStatusCard />);

    // Should display shortened address: 0x1234...cdef
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
    expect(screen.getByText(/cdef/)).toBeInTheDocument();
  });

  it('should display hint message', () => {
    render(<WalletStatusCard />);

    expect(screen.getByText(/connect your wallet to mint a fan passport/i)).toBeInTheDocument();
  });

  it('should update when wallet connection state changes', () => {
    // Initially not connected
    mockUseCurrentAccount.mockReturnValue(null);
    const { rerender } = render(<WalletStatusCard />);
    
    expect(screen.getByText(/not connected/i)).toBeInTheDocument();

    // Then connected
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    
    rerender(<WalletStatusCard />);
    
    expect(screen.queryByText(/not connected/i)).not.toBeInTheDocument();
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
  });

  it('should handle address shortening correctly', () => {
    // Test with a long address
    const longAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: longAddress,
    });

    render(<WalletStatusCard />);

    // Should show first 6 chars and last 4 chars
    const addressText = screen.getByText(/0x1234/).textContent;
    expect(addressText).toContain('0x1234');
    expect(addressText).toContain('cdef');
  });

  it('should handle empty address gracefully', () => {
    mockUseCurrentAccount.mockReturnValue({
      address: '',
    });

    render(<WalletStatusCard />);

    // Should not crash and should show some state
    expect(screen.getByTestId('uniswap-wallet-button')).toBeInTheDocument();
  });
});

