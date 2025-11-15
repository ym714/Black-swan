/**
 * TDD: Wallet Compatibility Layer Tests
 * 
 * Tests to ensure backward compatibility with existing walletContext usage
 * while transitioning to dapp-kit
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { useWallet } from '../../lib/walletContext';
import { SuiWalletProvider } from '../SuiWalletProvider';

// Mock dapp-kit
const mockUseCurrentAccount = vi.fn(() => null);
const mockUseSignAndExecuteTransaction = vi.fn(() => ({
  mutate: vi.fn(),
  mutateAsync: vi.fn(),
}));

vi.mock('@mysten/dapp-kit', async () => {
  const actual = await vi.importActual('@mysten/dapp-kit');
  return {
    ...actual,
    SuiClientProvider: ({ children }: any) => <div>{children}</div>,
    WalletProvider: ({ children }: any) => <div>{children}</div>,
    ConnectButton: () => <button>Connect</button>,
    useCurrentAccount: () => mockUseCurrentAccount(),
    useSignAndExecuteTransaction: () => mockUseSignAndExecuteTransaction(),
    createNetworkConfig: vi.fn(() => ({
      networkConfig: { testnet: { url: 'https://testnet.sui.io' } },
    })),
  };
});

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      <SuiWalletProvider>
        {children}
      </SuiWalletProvider>
    </QueryClientProvider>
  );
};

describe('Wallet Compatibility', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCurrentAccount.mockReturnValue(null);
  });

  it('should provide useWallet hook when wrapped with SuiWalletProvider', () => {
    const { result } = renderHook(() => useWallet(), {
      wrapper: createWrapper(),
    });

    // Should not throw error
    expect(result.current).toBeDefined();
    expect(result.current.connected).toBe(false);
    expect(result.current.address).toBeNull();
  });

  it('should return connected=true when wallet is connected', () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });

    const { result } = renderHook(() => useWallet(), {
      wrapper: createWrapper(),
    });

    expect(result.current.connected).toBe(true);
    expect(result.current.address).toBe(mockAddress);
  });

  it('should provide signAndExecuteTransaction function', () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });

    const { result } = renderHook(() => useWallet(), {
      wrapper: createWrapper(),
    });

    expect(result.current.signAndExecuteTransaction).toBeDefined();
    expect(typeof result.current.signAndExecuteTransaction).toBe('function');
  });
});

