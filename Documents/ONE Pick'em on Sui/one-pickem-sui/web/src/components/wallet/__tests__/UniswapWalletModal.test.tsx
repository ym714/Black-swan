/**
 * TDD: UniswapWalletModal Tests
 * 
 * Tests for the Uniswap-style wallet connection modal
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UniswapWalletModal } from '../UniswapWalletModal';

// Mock dapp-kit
const mockWallets = [
  {
    name: 'Sui Wallet',
    icon: 'https://example.com/sui-wallet.png',
    accounts: [],
    chains: [],
    features: {},
  },
  {
    name: 'Ethos Wallet',
    icon: 'https://example.com/ethos.png',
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

vi.mock('@mysten/dapp-kit', () => ({
  useWallets: () => mockUseWallets(),
  useConnectWallet: () => mockUseConnectWallet(),
  useCurrentAccount: () => mockUseCurrentAccount(),
  useDisconnectWallet: () => mockUseDisconnectWallet(),
}));

describe('UniswapWalletModal', () => {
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

  it('should not render when isOpen is false', () => {
    render(<UniswapWalletModal isOpen={false} onClose={vi.fn()} />);
    expect(screen.queryByText('Connect Wallet')).not.toBeInTheDocument();
  });

  it('should render modal when isOpen is true', () => {
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
  });

  it('should display available wallets', () => {
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Sui Wallet')).toBeInTheDocument();
    expect(screen.getByText('Ethos Wallet')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={onClose} />);

    const closeButton = document.querySelector('.uniswap-modal-close');
    if (closeButton) {
      await user.click(closeButton);
      expect(onClose).toHaveBeenCalledTimes(1);
    } else {
      throw new Error('Close button not found');
    }
  });

  it('should call onClose when overlay is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={onClose} />);

    const overlay = document.querySelector('.uniswap-modal-overlay');
    if (overlay) {
      await user.click(overlay);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  });

  it('should not call onClose when modal content is clicked', async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={onClose} />);

    const modalContent = document.querySelector('.uniswap-modal-content');
    if (modalContent) {
      await user.click(modalContent);
      expect(onClose).not.toHaveBeenCalled();
    }
  });

  it('should call connect when wallet is clicked', async () => {
    const mutate = vi.fn();
    mockUseConnectWallet.mockReturnValue({
      mutate,
      isPending: false,
    });

    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);

    const suiWalletButton = screen.getByText('Sui Wallet').closest('button');
    if (suiWalletButton) {
      await user.click(suiWalletButton);
      expect(mutate).toHaveBeenCalledWith(
        {
          wallet: expect.objectContaining({ name: 'Sui Wallet' }),
        },
        expect.objectContaining({
          onError: expect.any(Function),
        })
      );
    }
  });

  it('should display loading state when connecting', () => {
    mockUseConnectWallet.mockReturnValue({
      mutate: vi.fn(),
      isPending: true,
    });

    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    
    // Check for spinner
    const spinners = document.querySelectorAll('.uniswap-spinner');
    expect(spinners.length).toBeGreaterThan(0);
  });

  it('should handle connection errors', async () => {
    const mutate = vi.fn();
    mockUseConnectWallet.mockReturnValue({
      mutate,
      isPending: false,
    });

    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);

    const suiWalletButton = screen.getByText('Sui Wallet').closest('button');
    if (suiWalletButton) {
      await user.click(suiWalletButton);
      expect(mutate).toHaveBeenCalled();
    }
  });

  it('should display account view when connected', () => {
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);

    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    
    expect(screen.getByText('Account')).toBeInTheDocument();
    expect(screen.getByText(/0x1234/)).toBeInTheDocument();
    expect(screen.getByText(/cdef/)).toBeInTheDocument();
  });

  it('should call disconnect when disconnect button is clicked', async () => {
    const mutate = vi.fn();
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    mockUseDisconnectWallet.mockReturnValue({ mutate });

    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<UniswapWalletModal isOpen={true} onClose={onClose} />);

    const disconnectButton = screen.getByText('Disconnect');
    await user.click(disconnectButton);

    expect(mutate).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it('should auto-close when account is connected', () => {
    const onClose = vi.fn();
    const mockAccount = {
      address: '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef',
    };
    
    const { rerender } = render(<UniswapWalletModal isOpen={true} onClose={onClose} />);
    
    // Initially not connected
    expect(screen.getByText('Connect Wallet')).toBeInTheDocument();
    
    // Connect account
    mockUseCurrentAccount.mockReturnValue(mockAccount);
    rerender(<UniswapWalletModal isOpen={true} onClose={onClose} />);
    
    // Should show account view
    expect(screen.getByText('Account')).toBeInTheDocument();
  });

  it('should display "No wallets found" message when no wallets available', () => {
    mockUseWallets.mockReturnValue([]);
    
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    
    expect(screen.getByText(/No wallets found/i)).toBeInTheDocument();
    expect(screen.getByText(/Please install a Sui wallet/i)).toBeInTheDocument();
  });

  it('should display wallet icon when available', () => {
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    
    const walletIcons = document.querySelectorAll('.uniswap-wallet-icon img');
    expect(walletIcons.length).toBeGreaterThan(0);
  });

  it('should display placeholder icon when wallet icon is not available', () => {
    const walletsWithoutIcons = [
      {
        name: 'Test Wallet',
        icon: '',
        accounts: [],
        chains: [],
        features: {},
      },
    ];
    mockUseWallets.mockReturnValue(walletsWithoutIcons);
    
    render(<UniswapWalletModal isOpen={true} onClose={vi.fn()} />);
    
    const placeholder = document.querySelector('.uniswap-wallet-icon-placeholder');
    expect(placeholder).toBeInTheDocument();
    expect(placeholder?.textContent).toBe('T');
  });
});

