/**
 * Uniswap-style Wallet Connection Modal
 * 
 * Provides a beautiful, user-friendly wallet connection experience
 * similar to Uniswap's wallet modal.
 */

import React, { useState, useEffect } from 'react';
import { useWallets, useConnectWallet, useCurrentAccount, useDisconnectWallet } from '@mysten/dapp-kit';
import './UniswapWalletModal.css';

interface UniswapWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const UniswapWalletModal: React.FC<UniswapWalletModalProps> = ({ isOpen, onClose }) => {
  const wallets = useWallets();
  const { mutate: connect, isPending } = useConnectWallet();
  const account = useCurrentAccount();
  const { mutate: disconnect } = useDisconnectWallet();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setError(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (account && isOpen) {
      // Auto-close when connected
      onClose();
    }
  }, [account, isOpen, onClose]);

  const handleConnect = async (walletName: string) => {
    try {
      setError(null);
      const wallet = wallets.find(w => w.name === walletName);
      if (!wallet) {
        throw new Error(`Wallet ${walletName} not found`);
      }
      connect(
        { wallet },
        {
          onError: (err: Error) => {
            setError(err.message || 'Failed to connect wallet');
            console.error('Connection error:', err);
          },
        }
      );
    } catch (err: any) {
      setError(err.message || 'Failed to connect wallet');
      console.error('Connection error:', err);
    }
  };

  const handleDisconnect = () => {
    disconnect();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="uniswap-modal-overlay" onClick={onClose}>
      <div className="uniswap-modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="uniswap-modal-header">
          <h2 className="uniswap-modal-title">
            {account ? 'Account' : 'Connect Wallet'}
          </h2>
          <button className="uniswap-modal-close" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {account ? (
          <div className="uniswap-account-view">
            <div className="uniswap-account-info">
              <div className="uniswap-account-address">
                {account.address.slice(0, 6)}...{account.address.slice(-4)}
              </div>
              <div className="uniswap-account-label">Connected</div>
            </div>
            <button className="uniswap-disconnect-btn" onClick={handleDisconnect}>
              Disconnect
            </button>
          </div>
        ) : (
          <>
            <div className="uniswap-modal-body">
              <p className="uniswap-modal-description">
                Connect to one of our available wallet providers or create a new one.
              </p>

              {error && (
                <div className="uniswap-error-message">
                  {error}
                </div>
              )}

              <div className="uniswap-wallet-list">
                {wallets.length === 0 ? (
                  <div className="uniswap-no-wallets">
                    <p>No wallets found.</p>
                    <p className="uniswap-install-hint">
                      Please install a Sui wallet extension to continue.
                    </p>
                    <a
                      href="https://chrome.google.com/webstore/detail/sui-wallet/opcgpfmipidbgpenhmajoajpbobppdil"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="uniswap-install-link"
                    >
                      Install Sui Wallet →
                    </a>
                  </div>
                ) : (
                  wallets.map((wallet) => (
                    <button
                      key={wallet.name}
                      className="uniswap-wallet-option"
                      onClick={() => handleConnect(wallet.name)}
                      disabled={isPending}
                    >
                      <div className="uniswap-wallet-icon">
                        {wallet.icon ? (
                          <img src={wallet.icon} alt={wallet.name} />
                        ) : (
                          <div className="uniswap-wallet-icon-placeholder">
                            {wallet.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <div className="uniswap-wallet-info">
                        <div className="uniswap-wallet-name">{wallet.name}</div>
                        {wallet.accounts && wallet.accounts.length > 0 && (
                          <div className="uniswap-wallet-badge">Connected</div>
                        )}
                      </div>
                      {isPending && (
                        <div className="uniswap-wallet-loading">
                          <div className="uniswap-spinner"></div>
                        </div>
                      )}
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="uniswap-modal-footer">
              <p className="uniswap-footer-text">
                New to Sui?{' '}
                <a
                  href="https://sui.io/learn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="uniswap-footer-link"
                >
                  Learn more about wallets
                </a>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

