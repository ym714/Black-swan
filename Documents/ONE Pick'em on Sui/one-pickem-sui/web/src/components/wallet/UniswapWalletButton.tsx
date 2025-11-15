/**
 * Uniswap-style Wallet Button
 * 
 * Beautiful wallet connection button with modal integration
 */

import React, { useState, useEffect, useRef } from 'react';
import { useCurrentAccount, useDisconnectWallet } from '@mysten/dapp-kit';
import { UniswapWalletModal } from './UniswapWalletModal';
import './UniswapWalletButton.css';

/**
 * Shortens a Sui address for display
 */
const shortenAddress = (addr: string): string => {
  if (!addr) return '';
  if (addr.length <= 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
};

export const UniswapWalletButton: React.FC = () => {
  const account = useCurrentAccount();
  const { mutate: disconnect } = useDisconnectWallet();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const address = account?.address ?? null;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        buttonRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [isDropdownOpen]);

  const handleButtonClick = () => {
    if (address) {
      // If connected, toggle dropdown
      setIsDropdownOpen(!isDropdownOpen);
    } else {
      // If not connected, open modal
      setIsModalOpen(true);
    }
  };

  const handleDisconnect = () => {
    disconnect();
    setIsDropdownOpen(false);
  };

  const handleCopyAddress = async () => {
    if (address) {
      try {
        await navigator.clipboard.writeText(address);
        setIsDropdownOpen(false);
        // Optional: Show a toast notification here
      } catch (err) {
        console.error('Failed to copy address:', err);
      }
    }
  };

  return (
    <>
      <div className="uniswap-wallet-button-wrapper" ref={dropdownRef}>
      <button
          ref={buttonRef}
        className="uniswap-wallet-button"
          onClick={handleButtonClick}
        data-testid="uniswap-wallet-button"
      >
        {address ? (
          <div className="uniswap-wallet-button-connected">
            <div className="uniswap-wallet-button-indicator"></div>
            <span className="uniswap-wallet-button-address">
              {shortenAddress(address)}
            </span>
              <svg
                className={`uniswap-wallet-button-chevron ${isDropdownOpen ? 'open' : ''}`}
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M4 6l4 4 4-4" />
              </svg>
          </div>
        ) : (
          <span className="uniswap-wallet-button-text">Connect Wallet</span>
        )}
      </button>

        {isDropdownOpen && address && (
          <div className="uniswap-wallet-dropdown">
            <div className="uniswap-wallet-dropdown-item" onClick={handleCopyAddress}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="5" y="5" width="10" height="10" rx="2" />
                <path d="M3 7V3a2 2 0 0 1 2-2h4" />
              </svg>
              <span>Copy Address</span>
            </div>
            <div className="uniswap-wallet-dropdown-divider"></div>
            <div className="uniswap-wallet-dropdown-item disconnect" onClick={handleDisconnect}>
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 12l3-3-3-3" />
                <path d="M12 9H4" />
              </svg>
              <span>Disconnect</span>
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
};

