/**
 * WalletButton Component Tests (TDD)
 * 
 * These tests drive the implementation of wallet connection UI
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import WalletButton from '../components/WalletButton';

// Mock wallet context
const mockWalletContext = {
  connected: false,
  connecting: false,
  address: null,
  connect: vi.fn(),
  disconnect: vi.fn(),
};

vi.mock('../lib/walletContext', () => ({
  useWallet: () => mockWalletContext,
}));

describe('WalletButton Component (TDD)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockWalletContext.connected = false;
    mockWalletContext.connecting = false;
    mockWalletContext.address = null;
  });

  describe('1. Initial Render Tests', () => {
    it('should render "Connect Wallet" button when not connected', () => {
      render(<WalletButton />);
      
      const button = screen.getByRole('button');
      expect(button).toBeDefined();
      expect(button.textContent).toContain('Connect Wallet');
    });

    it('should not show address when not connected', () => {
      render(<WalletButton />);
      
      const addressText = screen.queryByText(/0x[a-fA-F0-9]+/);
      expect(addressText).toBeNull();
    });
  });

  describe('2. Connection State Tests', () => {
    it('should show "Connecting..." when connecting', () => {
      mockWalletContext.connecting = true;
      
      render(<WalletButton />);
      
      const button = screen.getByRole('button');
      expect(button.textContent).toContain('Connecting');
    });

    it('should disable button when connecting', () => {
      mockWalletContext.connecting = true;
      
      render(<WalletButton />);
      
      const button = screen.getByRole('button');
      expect(button.hasAttribute('disabled')).toBe(true);
    });
  });

  describe('3. Connected State Tests', () => {
    beforeEach(() => {
      mockWalletContext.connected = true;
      mockWalletContext.address = '0x1234567890abcdef1234567890abcdef12345678';
    });

    it('should show truncated address when connected', () => {
      render(<WalletButton />);
      
      // Should show something like "0x1234...5678"
      const addressElement = screen.getByText(/0x[a-fA-F0-9]+\.\.\.[a-fA-F0-9]+/);
      expect(addressElement).toBeDefined();
    });

    it('should show disconnect button when connected', () => {
      render(<WalletButton />);
      
      const disconnectButton = screen.getByText(/Disconnect|disconnect/i);
      expect(disconnectButton).toBeDefined();
    });
  });

  describe('4. User Interaction Tests', () => {
    it('should call connect function when Connect button is clicked', () => {
      render(<WalletButton />);
      
      const button = screen.getByRole('button');
      fireEvent.click(button);
      
      expect(mockWalletContext.connect).toHaveBeenCalledTimes(1);
    });

    it('should call disconnect function when Disconnect is clicked', () => {
      mockWalletContext.connected = true;
      mockWalletContext.address = '0x1234567890abcdef1234567890abcdef12345678';
      
      render(<WalletButton />);
      
      const disconnectButton = screen.getByText(/Disconnect|disconnect/i);
      fireEvent.click(disconnectButton);
      
      expect(mockWalletContext.disconnect).toHaveBeenCalledTimes(1);
    });
  });

  describe('5. Styling Tests', () => {
    it('should have btn-primary class when not connected', () => {
      render(<WalletButton />);
      
      const button = screen.getByRole('button');
      // WalletButton uses Tailwind classes, check for btn-primary or equivalent styling
      expect(button.className).toMatch(/btn-primary|bg-blue-600/);
    });

    it('should have wallet-connected class when connected', () => {
      mockWalletContext.connected = true;
      mockWalletContext.address = '0x1234567890abcdef1234567890abcdef12345678';
      
      render(<WalletButton />);
      
      const container = screen.getByText(/0x[a-fA-F0-9]+/).parentElement;
      expect(container?.className).toContain('wallet-connected');
    });
  });
});

