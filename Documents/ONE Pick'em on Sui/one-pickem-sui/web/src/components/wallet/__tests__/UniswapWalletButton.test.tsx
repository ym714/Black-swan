/**
 * TDD: UniswapWalletButton Tests
 * 
 * Tests for the Uniswap-style wallet button component
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UniswapWalletButton } from '../UniswapWalletButton';

// Mock dapp-kit
const mockUseCurrentAccount = vi.fn(() => null);

vi.mock('@mysten/dapp-kit', () => ({
  useCurrentAccount: () => mockUseCurrentAccount(),
}));

// Mock UniswapWalletModal
vi.mock('../UniswapWalletModal', () => ({
  UniswapWalletModal: ({ isOpen, onClose }: any) => {
    if (!isOpen) return null;
    return (
      <div data-testid="uniswap-wallet-modal">
        <button onClick={onClose}>Close Modal</button>
      </div>
    );
  },
}));

describe('UniswapWalletButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCurrentAccount.mockReturnValue(null);
  });

  it('should render "Connect Wallet" button when not connected', () => {
    render(<UniswapWalletButton />);
    
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
    expect(screen.getByTestId('uniswap-wallet-button')).toBeInTheDocument();
  });

  it('should display shortened address when connected', () => {
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    
    render(<UniswapWalletButton />);
    
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
    expect(screen.getByText(/cdef/)).toBeInTheDocument();
    expect(screen.queryByText('Connect Wallet')).not.toBeInTheDocument();
  });

  it('should open modal when button is clicked', async () => {
    const user = userEvent.setup();
    render(<UniswapWalletButton />);
    
    const button = screen.getByTestId('uniswap-wallet-button');
    await user.click(button);
    
    expect(screen.getByTestId('uniswap-wallet-modal')).toBeInTheDocument();
  });

  it('should display connection indicator when connected', () => {
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    
    render(<UniswapWalletButton />);
    
    const indicator = document.querySelector('.uniswap-wallet-button-indicator');
    expect(indicator).toBeInTheDocument();
  });

  it('should not display connection indicator when not connected', () => {
    render(<UniswapWalletButton />);
    
    const indicator = document.querySelector('.uniswap-wallet-button-indicator');
    expect(indicator).not.toBeInTheDocument();
  });

  it('should handle empty address gracefully', () => {
    mockUseCurrentAccount.mockReturnValue({
      address: '',
    });
    
    render(<UniswapWalletButton />);
    
    // Should not crash and should show connect button
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
  });

  it('should update when account changes', () => {
    const { rerender } = render(<UniswapWalletButton />);
    
    // Initially not connected
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
    
    // Connect account
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    rerender(<UniswapWalletButton />);
    
    // Should show address
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
  });
});

