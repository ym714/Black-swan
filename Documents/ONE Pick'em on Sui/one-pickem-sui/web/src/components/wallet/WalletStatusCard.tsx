/**
 * WalletStatusCard Component
 * 
 * Displays wallet connection status and provides connect/disconnect functionality.
 * Integrates with @mysten/dapp-kit's ConnectButton for wallet management.
 */

import React from 'react';
import { useCurrentAccount } from '@mysten/dapp-kit';
import { UniswapWalletButton } from './UniswapWalletButton';

/**
 * Shortens a Sui address for display
 * Format: 0x1234...5678 (first 6 chars + ... + last 4 chars)
 */
const shortenAddress = (addr: string): string => {
  if (!addr) return '';
  if (addr.length <= 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
};

export const WalletStatusCard: React.FC = () => {
  const account = useCurrentAccount();
  const address = account?.address ?? null;

  return (
    <div className="wallet-card" data-testid="wallet-status-card">
      <div className="wallet-card__info">
        <div className="wallet-card__label">Sui Wallet</div>
        <div className="wallet-card__address" data-testid="wallet-address">
          {address ? shortenAddress(address) : 'Not connected'}
        </div>
        <div className="wallet-card__hint">
          Connect your wallet to mint a Fan Passport and make picks.
        </div>
      </div>
      <div className="wallet-card__action">
        <UniswapWalletButton />
      </div>
    </div>
  );
};

