/**
 * TDD: useAppSession Tests
 * 
 * Tests for the application-specific session hook that combines
 * wallet connection state with passport ownership state
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { useAppSession } from '../useAppSession';
import { fetchFanPassport } from '../../lib/queries';
import type { FanPassport } from '../../lib/types';

// Mock dapp-kit
const mockUseCurrentAccount = vi.fn(() => null);

vi.mock('@mysten/dapp-kit', () => ({
  useCurrentAccount: () => mockUseCurrentAccount(),
}));

// Mock queries
vi.mock('../../lib/queries', () => ({
  fetchFanPassport: vi.fn(),
}));

// Create a wrapper with QueryClientProvider
const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

describe('useAppSession', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseCurrentAccount.mockReturnValue(null);
    vi.mocked(fetchFanPassport).mockResolvedValue(null);
  });

  it('should return isConnected=false when wallet is not connected', () => {
    mockUseCurrentAccount.mockReturnValue(null);

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isConnected).toBe(false);
    expect(result.current.address).toBeNull();
  });

  it('should return address when wallet is connected', () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    expect(result.current.isConnected).toBe(true);
    expect(result.current.address).toBe(mockAddress);
  });

  it('should fetch passport when address is available', async () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    const mockPassport: FanPassport = {
      id: '0xpassport123',
      owner: mockAddress,
    };

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    vi.mocked(fetchFanPassport).mockResolvedValue(mockPassport);

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(fetchFanPassport).toHaveBeenCalledWith(mockAddress);
    });
  });

  it('should not fetch passport when address is null', () => {
    mockUseCurrentAccount.mockReturnValue(null);

    renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    expect(fetchFanPassport).not.toHaveBeenCalled();
  });

  it('should return hasPassport=true when passport exists', async () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    const mockPassport: FanPassport = {
      id: '0xpassport123',
      owner: mockAddress,
    };

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    vi.mocked(fetchFanPassport).mockResolvedValue(mockPassport);

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.hasPassport).toBe(true);
      expect(result.current.passport).toEqual(mockPassport);
    });
  });

  it('should return hasPassport=false when passport does not exist', async () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    vi.mocked(fetchFanPassport).mockResolvedValue(null);

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.hasPassport).toBe(false);
      expect(result.current.passport).toBeNull();
    });
  });

  it('should return passportLoading=true while fetching', () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    // Don't resolve the promise immediately
    vi.mocked(fetchFanPassport).mockImplementation(
      () => new Promise(() => {}) // Never resolves
    );

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    expect(result.current.passportLoading).toBe(true);
  });

  it('should return passportLoading=false after fetch completes', async () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';
    const mockPassport: FanPassport = {
      id: '0xpassport123',
      owner: mockAddress,
    };

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    vi.mocked(fetchFanPassport).mockResolvedValue(mockPassport);

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(result.current.passportLoading).toBe(false);
    });
  });

  it('should update when wallet address changes', async () => {
    const mockAddress1 = '0x1111111111111111111111111111111111111111111111111111111111111111';
    const mockAddress2 = '0x2222222222222222222222222222222222222222222222222222222222222222';

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress1,
    });
    vi.mocked(fetchFanPassport).mockResolvedValue(null);

    const { result, rerender } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      expect(fetchFanPassport).toHaveBeenCalledWith(mockAddress1);
    });

    // Change address
    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress2,
    });
    rerender();

    await waitFor(() => {
      expect(fetchFanPassport).toHaveBeenCalledWith(mockAddress2);
    });
  });

  it('should handle fetchFanPassport errors gracefully', async () => {
    const mockAddress = '0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef';

    mockUseCurrentAccount.mockReturnValue({
      address: mockAddress,
    });
    vi.mocked(fetchFanPassport).mockRejectedValue(new Error('Network error'));

    const { result } = renderHook(() => useAppSession(), {
      wrapper: createWrapper(),
    });

    await waitFor(() => {
      // Should not crash, and should return hasPassport=false
      expect(result.current.hasPassport).toBe(false);
      expect(result.current.passport).toBeNull();
    });
  });
});

