/**
 * useAppSession Hook
 * 
 * Application-specific session hook that combines wallet connection state
 * with passport ownership state. Provides a unified interface for checking
 * user authentication and authorization status.
 * 
 * @returns Session state including connection status, passport ownership, and passport data
 */

import { useCurrentAccount } from '@mysten/dapp-kit';
import { useQuery } from '@tanstack/react-query';
import { fetchFanPassport } from '../lib/queries';
import type { FanPassport } from '../lib/types';

export interface AppSession {
  /** Current wallet address, or null if not connected */
  address: string | null;
  /** Whether wallet is connected */
  isConnected: boolean;
  /** Whether user owns a Fan Passport */
  hasPassport: boolean;
  /** Fan Passport data, or null if not owned */
  passport: FanPassport | null;
  /** Whether passport data is currently being fetched */
  passportLoading: boolean;
}

/**
 * Hook that provides application session state
 * 
 * Combines wallet connection state with passport ownership state.
 * Automatically fetches passport data when wallet is connected.
 */
export function useAppSession(): AppSession {
  const account = useCurrentAccount();
  const address = account?.address ?? null;

  // Fetch passport when address is available
  const {
    data: passport,
    isLoading: passportLoading,
    error,
  } = useQuery({
    queryKey: ['passport', address],
    queryFn: () => {
      if (!address) return null;
      return fetchFanPassport(address);
    },
    enabled: !!address,
    retry: 1,
    staleTime: 30000, // Consider data fresh for 30 seconds
  });

  // Handle errors gracefully - treat as no passport
  const passportData = error ? null : passport;

  return {
    address,
    isConnected: !!address,
    hasPassport: !!passportData,
    passport: passportData ?? null,
    passportLoading: passportLoading && !!address,
  };
}

