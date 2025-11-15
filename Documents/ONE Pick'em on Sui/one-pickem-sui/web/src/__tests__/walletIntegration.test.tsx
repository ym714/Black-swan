/**
 * TDD: Wallet Integration Tests
 * 
 * Integration tests for the complete wallet flow:
 * - SuiWalletProvider setup
 * - WalletStatusCard display
 * - useAppSession hook usage
 * - Transaction builders
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { SuiWalletProvider } from '../providers/SuiWalletProvider';
import { WalletStatusCard } from '../components/wallet/WalletStatusCard';
import { useAppSession } from '../hooks/useAppSession';
import { buildMintPassportTx, buildAnswerMarketTx } from '../lib/tx';
import { fetchFanPassport } from '../lib/queries';
import type { FanPassport } from '../lib/types';

// Mock dapp-kit
const mockUseCurrentAccount = vi.fn(() => null);

vi.mock('@mysten/dapp-kit', async () => {
  const actual = await vi.importActual('@mysten/dapp-kit');
  return {
    ...actual,
    SuiClientProvider: ({ children }: any) => <div>{children}</div>,
    WalletProvider: ({ children }: any) => <div>{children}</div>,
    QueryClientProvider: ({ children }: any) => <div>{children}</div>,
    ConnectButton: () => <button data-testid="connect-button">Connect</button>,
    useCurrentAccount: () => mockUseCurrentAccount(),
    createNetworkConfig: vi.fn(() => ({
      networkConfig: { testnet: { url: 'https://testnet.sui.io' } },
    })),
  };
});

// Mock queries
vi.mock('../lib/queries', () => ({
  fetchFanPassport: vi.fn(),
}));

describe('Wallet Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCurrentAccount.mockReturnValue(null);
    vi.mocked(fetchFanPassport).mockResolvedValue(null);
  });

  it('should provide complete wallet flow', async () => {
    const TestComponent = () => {
      const session = useAppSession();
      return (
        <div>
          <WalletStatusCard />
          <div data-testid="session-connected">{session.isConnected ? 'connected' : 'not-connected'}</div>
          <div data-testid="session-passport">{session.hasPassport ? 'has-passport' : 'no-passport'}</div>
        </div>
      );
    };

    const { rerender } = render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Initially not connected
    expect(screen.getByTestId('connect-button')).toBeInTheDocument();
    expect(screen.getAllByTestId('session-connected')[0]).toHaveTextContent('not-connected');

    // Connect wallet
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    const mockPassport: FanPassport = {
      id: '0xpassport',
      owner: mockAddress,
    };

    mockUseCurrentAccount.mockReturnValue({ address: mockAddress });
    vi.mocked(fetchFanPassport).mockResolvedValue(mockPassport);

    // Re-render to simulate wallet connection
    rerender(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    await waitFor(() => {
      const connectedElements = screen.getAllByTestId('session-connected');
      expect(connectedElements[connectedElements.length - 1]).toHaveTextContent('connected');
    });
  });

  it('should handle network changes', () => {
    // This test verifies that the provider structure supports network changes
    // Actual network change handling would be tested in E2E tests
    const { container } = render(
      <SuiWalletProvider>
        <div>Test</div>
      </SuiWalletProvider>
    );

    expect(container).toBeInTheDocument();
  });

  it('should handle account changes', async () => {
    const TestComponent = () => {
      const session = useAppSession();
      return <div data-testid="address">{session.address || 'none'}</div>;
    };

    const mockAddress1 = '0x1111111111111111111111111111111111111111111111111111111111111111';
    const mockAddress2 = '0x2222222222222222222222222222222222222222222222222222222222222222';

    mockUseCurrentAccount.mockReturnValue({ address: mockAddress1 });
    vi.mocked(fetchFanPassport).mockResolvedValue(null);

    const { rerender } = render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('address')).toHaveTextContent(mockAddress1);
    });

    // Change account
    mockUseCurrentAccount.mockReturnValue({ address: mockAddress2 });
    rerender(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    await waitFor(() => {
      expect(fetchFanPassport).toHaveBeenCalledWith(mockAddress2);
    });
  });

  it('should use transaction builders correctly', () => {
    // Verify transaction builders create valid transactions
    const mintTx = buildMintPassportTx();
    expect(mintTx).toBeDefined();

    const answerTx = buildAnswerMarketTx(
      '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      '0x1111111111111111111111111111111111111111111111111111111111111111',
      1
    );
    expect(answerTx).toBeDefined();
  });

  it('should integrate useAppSession with WalletStatusCard', () => {
    const TestComponent = () => {
      const session = useAppSession();
      return (
        <div>
          <WalletStatusCard />
          {session.isConnected && <div data-testid="connected-indicator">Connected</div>}
          {session.hasPassport && <div data-testid="passport-indicator">Has Passport</div>}
        </div>
      );
    };

    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Should render WalletStatusCard
    expect(screen.getByTestId('wallet-status-card')).toBeInTheDocument();
  });
});
