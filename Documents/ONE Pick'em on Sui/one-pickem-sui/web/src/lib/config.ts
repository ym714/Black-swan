// Configuration constants from environment variables
export const CONFIG_ID = import.meta.env.VITE_CONFIG_ID || '';
export const PACKAGE_ID = import.meta.env.VITE_PACKAGE_ID || '';
export const GLOBAL_STATE_ID = import.meta.env.VITE_GLOBAL_STATE_ID || '';
export const NETWORK = import.meta.env.VITE_NETWORK || 'testnet';

// Sui network RPC URLs
export const RPC_URLS: Record<string, string> = {
  testnet: 'https://fullnode.testnet.sui.io:443',
  mainnet: 'https://fullnode.mainnet.sui.io:443',
  devnet: 'https://fullnode.devnet.sui.io:443',
  localnet: 'http://127.0.0.1:9000',
};

export const RPC_URL = RPC_URLS[NETWORK] || RPC_URLS.testnet;

// Module and function names
export const MODULE_NAME = 'prediction';
export const PACKAGE_NAME = 'one_pickem';
