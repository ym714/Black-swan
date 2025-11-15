/**
 * TDD: Uniswap Wallet Integration Tests
 * 
 * Integration tests for the complete Uniswap-style wallet flow
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UniswapWalletButton } from '../UniswapWalletButton';
import { WalletStatusCard } from '../WalletStatusCard';

// Mock dapp-kit
const mockWallets = [
  {
    name: 'Sui Wallet',
    icon: 'https://example.com/sui-wallet.png',
    accounts: [],
    chains: [],
    features: {},
  },
];

const mockUseWallets = vi.fn(() => mockWallets);
const mockUseConnectWallet = vi.fn(() => ({
  mutate: vi.fn(),
  isPending: false,
}));
const mockUseCurrentAccount = vi.fn(() => null);
const mockUseDisconnectWallet = vi.fn(() => ({
  mutate: vi.fn(),
}));

vi.mock('@mysten/dapp-kit', async () => {
  const actual = await vi.importActual('@mysten/dapp-kit');
  return {
    ...actual,
    useWallets: () => mockUseWallets(),
    useConnectWallet: () => mockUseConnectWallet(),
    useCurrentAccount: () => mockUseCurrentAccount(),
    useDisconnectWallet: () => mockUseDisconnectWallet(),
  };
});

// Mock UniswapWalletModal
vi.mock('../UniswapWalletModal', () => ({
  UniswapWalletModal: ({ isOpen, onClose }: any) => {
    if (!isOpen) return null;
    return (
      <div data-testid="uniswap-wallet-modal">
        <h2>Connect Wallet</h2>
        <button onClick={onClose}>Close</button>
        <button onClick={() => {
          const wallets = mockUseWallets();
          if (wallets.length > 0) {
            const mutate = mockUseConnectWallet().mutate;
            mutate({ wallet: wallets[0] });
          }
        }}>Sui Wallet</button>
      </div>
    );
  },
}));

describe('Uniswap Wallet Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseWallets.mockReturnValue(mockWallets);
    mockUseConnectWallet.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });
    mockUseCurrentAccount.mockReturnValue(null);
    mockUseDisconnectWallet.mockReturnValue({
      mutate: vi.fn(),
    });
  });

  it('should integrate UniswapWalletButton with WalletStatusCard', () => {
    render(<WalletStatusCard />);
    
    expect(screen.getByTestId('wallet-status-card')).toBeInTheDocument();
    expect(screen.getByTestId('uniswap-wallet-button')).toBeInTheDocument();
  });

  it('should open modal when button in WalletStatusCard is clicked', async () => {
    const user = userEvent.setup();
    render(<WalletStatusCard />);
    
    const button = screen.getByTestId('uniswap-wallet-button');
    await user.click(button);
    
    await waitFor(() => {
      expect(screen.getByTestId('uniswap-wallet-modal')).toBeInTheDocument();
    });
  });

  it('should display wallet list in modal', async () => {
    const user = userEvent.setup();
    render(<UniswapWalletButton />);
    
    const button = screen.getByTestId('uniswap-wallet-button');
    await user.click(button);
    
    await waitFor(() => {
      expect(screen.getByTestId('uniswap-wallet-modal')).toBeInTheDocument();
    });
  });

  it('should update WalletStatusCard when account connects', () => {
    // Initially not connected
    mockUseCurrentAccount.mockReturnValue(null);
    const { rerender } = render(<WalletStatusCard />);
    
    expect(screen.getByText('Not connected')).toBeInTheDocument();
    
    // Connect account
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    rerender(<WalletStatusCard />);
    
    // Should show address in wallet-card__address
    const addressElement = screen.getByTestId('wallet-address');
    expect(addressElement.textContent).toContain('0x1234');
    expect(addressElement.textContent).toContain('cdef');
  });

  it('should handle complete wallet connection flow', async () => {
    const mutate = vi.fn();
    mockUseConnectWallet.mockReturnValue({
      mutate,
      isPending: false,
    });

    const user = userEvent.setup();
    render(<UniswapWalletButton />);
    
    // Click connect button
    const button = screen.getByTestId('uniswap-wallet-button');
    await user.click(button);
    
    // Modal should open
    await waitFor(() => {
      expect(screen.getByTestId('uniswap-wallet-modal')).toBeInTheDocument();
    });
    
    // Click wallet option in mocked modal
    const walletButton = screen.getByText('Sui Wallet');
    await user.click(walletButton);
    
    // mutate should be called
    expect(mutate).toHaveBeenCalled();
  });
});

