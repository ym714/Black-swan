/**
 * Type definitions for Sui Wallet Standard API
 */

export interface SuiWallet {
  name: string;
  icon: string;
  version: string;
  accounts: readonly SuiAccount[];
  chains: readonly string[];
  features: {
    [feature: string]: unknown;
  };
  connect: () => Promise<void>;
  disconnect: () => Promise<void>;
  on: (event: string, callback: (data: unknown) => void) => void;
  off: (event: string, callback: (data: unknown) => void) => void;
}

export interface SuiAccount {
  address: string;
  chains: readonly string[];
  features: readonly string[];
  label?: string;
  icon?: string;
}

export interface SuiWalletStandard {
  getWallets: () => SuiWallet[];
  on: (event: 'register', callback: (wallet: SuiWallet) => void) => void;
  off: (event: 'register', callback: (wallet: SuiWallet) => void) => void;
}

declare global {
  interface Window {
    sui?: SuiWalletStandard;
  }
}

