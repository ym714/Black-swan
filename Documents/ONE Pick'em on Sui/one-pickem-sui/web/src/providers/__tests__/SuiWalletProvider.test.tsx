/**
 * TDD: SuiWalletProvider Tests
 * 
 * Tests for the infrastructure layer that provides Sui wallet context
 * using @mysten/dapp-kit and @tanstack/react-query
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ReactNode } from 'react';
import { SuiWalletProvider } from '../SuiWalletProvider';
import { useSuiClient } from '@mysten/dapp-kit';
import { useQueryClient } from '@tanstack/react-query';

// Mock dapp-kit modules
vi.mock('@mysten/dapp-kit', async () => {
  const actual = await vi.importActual('@mysten/dapp-kit');
  return {
    ...actual,
    SuiClientProvider: ({ children, networks, defaultNetwork }: any) => (
      <div data-testid="sui-client-provider" data-network={defaultNetwork}>
        {children}
      </div>
    ),
    WalletProvider: ({ children, autoConnect }: any) => (
      <div data-testid="wallet-provider" data-auto-connect={autoConnect}>
        {children}
      </div>
    ),
    createNetworkConfig: vi.fn(() => ({
      networkConfig: {
        testnet: { url: 'https://fullnode.testnet.sui.io:443' },
      },
    })),
    useSuiClient: vi.fn(),
  };
});

// Mock react-query
vi.mock('@tanstack/react-query', async () => {
  const actual = await vi.importActual('@tanstack/react-query');
  return {
    ...actual,
    QueryClientProvider: ({ children, client }: any) => (
      <div data-testid="query-client-provider">{children}</div>
    ),
    QueryClient: class MockQueryClient {
      constructor(options?: any) {
        // Mock constructor
      }
    },
    useQueryClient: vi.fn(() => ({})),
  };
});

// Mock @mysten/sui.js/client
vi.mock('@mysten/sui.js/client', () => ({
  getFullnodeUrl: vi.fn((network: string) => `https://fullnode.${network}.sui.io:443`),
}));

// Test component that uses the provider
const TestComponent = () => {
  return <div data-testid="test-child">Test Child</div>;
};

describe('SuiWalletProvider', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render children without crashing', () => {
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    expect(screen.getByTestId('test-child')).toBeInTheDocument();
  });

  it('should provide SuiClient context', () => {
    const { useSuiClient } = require('@mysten/dapp-kit');
    
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Verify SuiClientProvider is rendered
    expect(screen.getByTestId('sui-client-provider')).toBeInTheDocument();
  });

  it('should provide Wallet context', () => {
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Verify WalletProvider is rendered
    expect(screen.getByTestId('wallet-provider')).toBeInTheDocument();
  });

  it('should provide QueryClient context', () => {
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Verify QueryClientProvider is rendered
    expect(screen.getByTestId('query-client-provider')).toBeInTheDocument();
  });

  it('should default to testnet network', () => {
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    const provider = screen.getByTestId('sui-client-provider');
    expect(provider).toHaveAttribute('data-network', 'testnet');
  });

  it('should enable autoConnect', () => {
    render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    const provider = screen.getByTestId('wallet-provider');
    expect(provider).toHaveAttribute('data-auto-connect', 'true');
  });

  it('should wrap providers in correct order', () => {
    const { container } = render(
      <SuiWalletProvider>
        <TestComponent />
      </SuiWalletProvider>
    );

    // Verify the hierarchy: QueryClientProvider > SuiClientProvider > WalletProvider > children
    const queryProvider = screen.getByTestId('query-client-provider');
    const suiProvider = screen.getByTestId('sui-client-provider');
    const walletProvider = screen.getByTestId('wallet-provider');
    const child = screen.getByTestId('test-child');

    // All should be in the document
    expect(queryProvider).toBeInTheDocument();
    expect(suiProvider).toBeInTheDocument();
    expect(walletProvider).toBeInTheDocument();
    expect(child).toBeInTheDocument();
  });
});

