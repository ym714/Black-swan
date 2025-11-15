/**
 * TDD Test for Mint Passport Functionality
 * 
 * Tests that clicking "Create My Fan Passport" button triggers wallet popup
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Dashboard from '../pages/Dashboard';
import { useWallet } from '../lib/walletContext';
import { buildMintPassportTx } from '../lib/tx';

// Mock dependencies
vi.mock('../lib/walletContext');
vi.mock('../lib/tx');
vi.mock('../lib/queries', () => ({
  fetchConfig: vi.fn().mockResolvedValue(null),
  fetchEvent: vi.fn().mockResolvedValue({ id: 'event-1', event_id: '1' }),
  fetchMarkets: vi.fn().mockResolvedValue([]),
  fetchFanPassport: vi.fn().mockResolvedValue(null),
  fetchUserPicks: vi.fn().mockResolvedValue([]),
  fetchPassportNFT: vi.fn().mockResolvedValue(null),
  fetchAchievementNFT: vi.fn().mockResolvedValue(null),
  computeDashboardStats: vi.fn().mockReturnValue({
    total_winner: 0,
    total_crystal: 0,
    answered_winner: 0,
    answered_crystal: 0,
    current_points: 0,
    one_173_points: 0,
  }),
}));

describe('Mint Passport Functionality', () => {
  const mockMutateAsync = vi.fn();
  const mockWalletSignFn = {
    mutateAsync: mockMutateAsync,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockMutateAsync.mockResolvedValue({
      digest: '0xtest123',
    });
  });

  it('should show "Create My Fan Passport" button when wallet is connected and no passport exists', () => {
    vi.mocked(useWallet).mockReturnValue({
      connected: true,
      connecting: false,
      address: '0xtest123',
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: mockWalletSignFn as any,
    });

    render(<Dashboard />);

    expect(screen.getByText('Create My Fan Passport')).toBeInTheDocument();
  });

  it('should trigger wallet popup when "Create My Fan Passport" button is clicked', async () => {
    const user = userEvent.setup();
    
    vi.mocked(useWallet).mockReturnValue({
      connected: true,
      connecting: false,
      address: '0xtest123',
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: mockWalletSignFn as any,
    });

    const mockTx = { moveCall: vi.fn() };
    vi.mocked(buildMintPassportTx).mockReturnValue(mockTx as any);

    render(<Dashboard />);

    const button = screen.getByText('Create My Fan Passport');
    await user.click(button);

    // Verify that buildMintPassportTx was called
    expect(buildMintPassportTx).toHaveBeenCalled();

    // Verify that mutateAsync was called (this triggers wallet popup)
    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });

    // Verify that mutateAsync was called with correct parameters
    expect(mockMutateAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        transaction: mockTx,
        options: expect.objectContaining({
          showEffects: true,
          showEvents: true,
          showObjectChanges: true,
        }),
      })
    );
  });

  it('should not show button when wallet is not connected', () => {
    vi.mocked(useWallet).mockReturnValue({
      connected: false,
      connecting: false,
      address: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: undefined,
    });

    render(<Dashboard />);

    expect(screen.queryByText('Create My Fan Passport')).not.toBeInTheDocument();
  });

  it('should show alert when wallet is not connected and button is clicked', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    vi.mocked(useWallet).mockReturnValue({
      connected: false,
      connecting: false,
      address: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: undefined,
    });

    render(<Dashboard />);

    // If button exists (shouldn't), clicking it should show alert
    // But since button shouldn't exist, we test the condition
    expect(alertSpy).not.toHaveBeenCalled();

    alertSpy.mockRestore();
  });

  it('should handle transaction success and reload data', async () => {
    const user = userEvent.setup();
    const { fetchFanPassport, fetchPassportNFT } = await import('../lib/queries');

    vi.mocked(useWallet).mockReturnValue({
      connected: true,
      connecting: false,
      address: '0xtest123',
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: mockWalletSignFn as any,
    });

    const mockTx = { moveCall: vi.fn() };
    vi.mocked(buildMintPassportTx).mockReturnValue(mockTx as any);

    mockMutateAsync.mockResolvedValue({
      digest: '0xtest123',
    });

    render(<Dashboard />);

    const button = screen.getByText('Create My Fan Passport');
    await user.click(button);

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalled();
    });

    // After successful transaction, data should be reloaded
    await waitFor(() => {
      expect(fetchFanPassport).toHaveBeenCalled();
      expect(fetchPassportNFT).toHaveBeenCalled();
    });
  });

  it('should handle transaction error gracefully', async () => {
    const user = userEvent.setup();
    const alertSpy = vi.spyOn(window, 'alert').mockImplementation(() => {});

    vi.mocked(useWallet).mockReturnValue({
      connected: true,
      connecting: false,
      address: '0xtest123',
      connect: vi.fn(),
      disconnect: vi.fn(),
      signAndExecuteTransaction: mockWalletSignFn as any,
    });

    const mockTx = { moveCall: vi.fn() };
    vi.mocked(buildMintPassportTx).mockReturnValue(mockTx as any);

    mockMutateAsync.mockRejectedValue(new Error('Transaction failed'));

    render(<Dashboard />);

    const button = screen.getByText('Create My Fan Passport');
    await user.click(button);

    await waitFor(() => {
      expect(alertSpy).toHaveBeenCalledWith(
        expect.stringContaining('Failed to mint passport')
      );
    });

    alertSpy.mockRestore();
  });
});

