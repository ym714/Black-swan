import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import { RPC_URL } from './config';

// Initialize Sui client for the configured network
export const suiClient = new SuiClient({
  url: RPC_URL,
});

// Helper to get the current user's address
// In a real app, this would come from a wallet connection
export async function getCurrentAddress(): Promise<string | null> {
  // TODO: Integrate with wallet adapter (e.g., Sui Wallet, Ethos)
  // For now, return from localStorage or null
  return localStorage.getItem('userAddress');
}

export function setCurrentAddress(address: string) {
  localStorage.setItem('userAddress', address);
}

export function clearCurrentAddress() {
  localStorage.removeItem('userAddress');
}
