/**
 * SuiWalletProvider
 * 
 * Infrastructure layer that provides Sui wallet context using @mysten/dapp-kit
 * and @tanstack/react-query for data fetching and caching.
 * 
 * This provider wraps the application and provides:
 * - SuiClientProvider: Sui network connection
 * - QueryClientProvider: React Query for data management
 * - WalletProvider: Wallet connection management
 */

import { ReactNode } from 'react';
import {
  SuiClientProvider,
  WalletProvider,
  createNetworkConfig,
} from '@mysten/dapp-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { getFullnodeUrl } from '@mysten/sui/client';

// Create network configuration for testnet
const { networkConfig } = createNetworkConfig({
  testnet: { url: getFullnodeUrl('testnet') },
});

// Create a QueryClient instance for React Query
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

import { WalletProvider as CompatWalletProvider } from '../lib/walletContext';

interface SuiWalletProviderProps {
  children: ReactNode;
}

export function SuiWalletProvider({ children }: SuiWalletProviderProps) {
  return (
    <SuiClientProvider networks={networkConfig} defaultNetwork="testnet">
      <QueryClientProvider client={queryClient}>
        <WalletProvider autoConnect>
          <CompatWalletProvider>
            {children}
          </CompatWalletProvider>
        </WalletProvider>
      </QueryClientProvider>
    </SuiClientProvider>
  );
}

