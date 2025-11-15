/**
 * WalletButton Component
 * 
 * Displays wallet connection status and provides connect/disconnect functionality.
 * Now uses UniswapWalletModal for connection.
 */

import React, { useState } from 'react';
import { useWallet } from '../lib/walletContext';
import { UniswapWalletModal } from './wallet/UniswapWalletModal';
import '../styles/WalletButton.css';

export default function WalletButton() {
  const { connected, connecting, address, disconnect } = useWallet();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = React.useState<string | null>(null);

  // Truncate address for display (e.g., 0x1234...5678)
  const truncateAddress = (addr: string): string => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const handleConnect = () => {
    setError(null);
    setIsModalOpen(true);
  };

  if (connecting) {
    return (
      <div className="wallet-button-wrapper">
        <button className="wallet-btn wallet-btn--connecting" disabled>
          <span className="wallet-btn__spinner"></span>
          <span>Connecting...</span>
        </button>
      </div>
    );
  }

  if (connected && address) {
    return (
      <div className="wallet-button-wrapper">
        <div className="wallet-connected">
          <div className="wallet-connected__indicator"></div>
          <div className="wallet-connected__info">
            <span className="wallet-connected__label">Connected</span>
            <span className="wallet-connected__address">{truncateAddress(address)}</span>
          </div>
          <button className="wallet-btn wallet-btn--disconnect" onClick={disconnect}>
            Disconnect
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="wallet-button-wrapper">
        <button className="wallet-btn wallet-btn--connect" onClick={handleConnect}>
          <span className="wallet-btn__icon">🔗</span>
          <span>Connect Wallet</span>
        </button>
        {error && (
          <div className="wallet-error">
            <div className="wallet-error__icon">⚠️</div>
            <div className="wallet-error__content">
              <div className="wallet-error__message">{error}</div>
              <a 
                href="https://chrome.google.com/webstore/detail/sui-wallet/opcgpfmipidbgpenhmajoajpbobppdil" 
                target="_blank" 
                rel="noopener noreferrer"
                className="wallet-error__link"
              >
                Install Sui Wallet →
              </a>
            </div>
          </div>
        )}
      </div>
      <UniswapWalletModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      />
    </>
  );
}

